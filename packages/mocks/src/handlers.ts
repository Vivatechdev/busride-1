import { http, HttpResponse } from "msw";
import { ensureMockDb } from "./db";
import { handleMockDelete, handleMockGet, handleMockPatch, handleMockPost } from "./mock-router";
import { advanceSimulator, getLiveBusPositions } from "./simulator";

function getV1Segments(url: URL): string[] {
  const idx = url.pathname.indexOf("/v1/");
  const rel = idx >= 0 ? url.pathname.slice(idx + 4) : url.pathname.replace(/^\/+/, "");
  return rel.split("/").filter(Boolean);
}

export const handlers = [
  // SSE streams
  http.get("*/v1/trips/live/stream", async ({ request }) => {
    await ensureMockDb();
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const pushFrame = () => {
          advanceSimulator(true);
          const payload = JSON.stringify({
            buses: getLiveBusPositions(),
            emittedAt: new Date().toISOString(),
          });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        };
        pushFrame();
        timer = setInterval(pushFrame, 5000);
        request.signal.addEventListener("abort", () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            // Stream closed
          }
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new HttpResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }),

  http.get("*/v1/trips/:id/stream", async ({ params, request }) => {
    await ensureMockDb();
    const tripId = String(params.id);
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const pushFrame = () => {
          advanceSimulator(true);
          const bus = getLiveBusPositions().find((b) => b.tripId === tripId);
          if (bus) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(bus)}\n\n`));
          }
        };
        pushFrame();
        timer = setInterval(pushFrame, 5000);
        request.signal.addEventListener("abort", () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            // Stream closed
          }
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new HttpResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }),

  // Unified REST catch-all delegating to shared mock-router
  http.get("*/v1/*", async ({ request }) => {
    const db = await ensureMockDb();
    const url = new URL(request.url);
    const res = await handleMockGet(db, getV1Segments(url), url);
    return HttpResponse.json(res.body as Record<string, unknown>, { status: res.status });
  }),

  http.post("*/v1/*", async ({ request }) => {
    const db = await ensureMockDb();
    const url = new URL(request.url);
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }
    const res = await handleMockPost(db, getV1Segments(url), body);
    return HttpResponse.json(res.body as Record<string, unknown>, { status: res.status });
  }),

  http.patch("*/v1/*", async ({ request }) => {
    const db = await ensureMockDb();
    const url = new URL(request.url);
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }
    const res = await handleMockPatch(db, getV1Segments(url), body);
    return HttpResponse.json(res.body as Record<string, unknown>, { status: res.status });
  }),

  http.delete("*/v1/*", async ({ request }) => {
    const db = await ensureMockDb();
    const url = new URL(request.url);
    const res = await handleMockDelete(db, getV1Segments(url));
    return HttpResponse.json(res.body as Record<string, unknown>, { status: res.status });
  }),
];
