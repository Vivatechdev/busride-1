import { NextRequest, NextResponse } from "next/server";
import { appEnv } from "@busride/api-client";
import {
  advanceSimulator,
  getLiveBusPositions,
  getMockDbSync,
  handleMockDelete,
  handleMockGet,
  handleMockPatch,
  handleMockPost,
} from "@busride/mocks";

export const dynamic = "force-dynamic";

function mocksDisabledResponse() {
  return NextResponse.json(
    { error: { code: "MOCKS_DISABLED", message: "Server mock fallback is disabled." } },
    { status: 404 },
  );
}

export async function GET(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();

  const segments = context.params.path ?? [];
  const routePath = segments.join("/");
  const url = new URL(request.url);

  if (routePath === "trips/live/stream" || (segments[0] === "trips" && segments[2] === "stream")) {
    const singleTripId = segments[0] === "trips" && segments[2] === "stream" ? segments[1] : null;
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const pushFrame = () => {
          advanceSimulator(true);
          if (singleTripId) {
            const bus = getLiveBusPositions().find((b) => b.tripId === singleTripId);
            if (bus) controller.enqueue(encoder.encode(`data: ${JSON.stringify(bus)}\n\n`));
          } else {
            const payload = JSON.stringify({
              buses: getLiveBusPositions(),
              emittedAt: new Date().toISOString(),
            });
            controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          }
        };
        pushFrame();
        timer = setInterval(pushFrame, 5000);
        request.signal.addEventListener("abort", () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            // Already closed
          }
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }

  const res = await handleMockGet(getMockDbSync(), segments, url);
  return NextResponse.json(res.body, { status: res.status });
}

export async function POST(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const res = await handleMockPost(getMockDbSync(), context.params.path ?? [], body);
  return NextResponse.json(res.body, { status: res.status });
}

export async function PATCH(
  request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const res = await handleMockPatch(getMockDbSync(), context.params.path ?? [], body);
  return NextResponse.json(res.body, { status: res.status });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: { path: string[] } },
) {
  if (!appEnv.useMocks) return mocksDisabledResponse();
  const res = await handleMockDelete(getMockDbSync(), context.params.path ?? []);
  return NextResponse.json(res.body, { status: res.status });
}
