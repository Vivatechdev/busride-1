import { getApiToken, resolveApiUrl } from "./client";
import type { LiveBusPosition } from "./types";

export interface StreamSubscriptionOptions<T> {
  onData: (payload: T) => void;
  onError?: (err: Error) => void;
}

/**
 * Reads an SSE stream using fetch + ReadableStream so both MSW v2 mock streams
 * and production backend SSE endpoints share one identical transport seam.
 */
function subscribeSse<T>(path: string, options: StreamSubscriptionOptions<T>): () => void {
  const controller = new AbortController();
  let stopped = false;

  const run = async () => {
    try {
      const headers: Record<string, string> = {
        Accept: "text/event-stream",
      };
      const token = getApiToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(resolveApiUrl(path), {
        headers,
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`SSE stream failed with status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const dataLine = frame
            .split("\n")
            .find((line) => line.startsWith("data:"));
          if (!dataLine) continue;
          const jsonRaw = dataLine.slice(5).trim();
          if (!jsonRaw) continue;
          try {
            const parsed = JSON.parse(jsonRaw) as T;
            options.onData(parsed);
          } catch {
            // Ignore malformed keepalive frames
          }
        }
      }
    } catch (err) {
      if (!stopped && err instanceof Error && err.name !== "AbortError") {
        options.onError?.(err);
      }
    }
  };

  void run();

  return () => {
    stopped = true;
    controller.abort();
  };
}

export function subscribeTripStream(
  tripId: string,
  options: StreamSubscriptionOptions<LiveBusPosition>,
): () => void {
  return subscribeSse<LiveBusPosition>(`/v1/trips/${tripId}/stream`, options);
}

export function subscribeLiveFleetStream(
  options: StreamSubscriptionOptions<{ buses: LiveBusPosition[]; emittedAt: string }>,
): () => void {
  return subscribeSse<{ buses: LiveBusPosition[]; emittedAt: string }>(
    "/v1/trips/live/stream",
    options,
  );
}
