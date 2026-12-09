import type { BusLiveStatus, LiveBusPosition, SimulatorTriggerAction } from "@busride/api-client";
import { getMockDbSync } from "./db";

interface SimulatedBusState {
  tripId: string;
  progress: number; // 0..1 along polyline
  statusOverride: BusLiveStatus | null;
  staleOffsetMs: number;
  endedEarly: boolean;
}

const simStates = new Map<string, SimulatedBusState>();
let lastTickAt = 0;

function ensureSimInitialized() {
  const db = getMockDbSync();
  const activeTrips = db.trips.slice(0, 8);
  for (let i = 0; i < activeTrips.length; i++) {
    const trip = activeTrips[i]!;
    if (!simStates.has(trip.id)) {
      simStates.set(trip.id, {
        tripId: trip.id,
        progress: ((i * 0.13) % 0.75) + 0.08,
        statusOverride: trip.status === "delayed" ? "delayed" : null,
        staleOffsetMs: 0,
        endedEarly: false,
      });
    }
  }
}

export function resetSimulatorState() {
  simStates.clear();
  lastTickAt = 0;
  ensureSimInitialized();
}

export function advanceSimulator(forceStep = false) {
  ensureSimInitialized();
  const now = Date.now();
  if (!forceStep && now - lastTickAt < 4500) {
    return;
  }
  lastTickAt = now;

  for (const state of simStates.values()) {
    if (state.endedEarly || state.statusOverride === "silent" || state.statusOverride === "stale") {
      continue;
    }
    const speedFactor = state.statusOverride === "delayed" ? 0.015 : 0.035;
    state.progress += speedFactor;
    if (state.progress >= 1) {
      state.progress = 0.05;
    }
  }
}

function interpolateAlongStops(
  points: Array<[number, number]>,
  progress: number,
): { lat: number; lng: number; heading: number } {
  if (points.length === 0) return { lat: 6.4474, lng: 3.4723, heading: 0 };
  if (points.length === 1) return { lat: points[0]![0], lng: points[0]![1], heading: 0 };

  const scaled = Math.max(0, Math.min(0.9999, progress)) * (points.length - 1);
  const segIndex = Math.floor(scaled);
  const frac = scaled - segIndex;
  const start = points[segIndex]!;
  const end = points[Math.min(segIndex + 1, points.length - 1)]!;

  const lat = start[0] + (end[0] - start[0]) * frac;
  const lng = start[1] + (end[1] - start[1]) * frac;
  const dLng = end[1] - start[1];
  const dLat = end[0] - start[0];
  const heading = ((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360;

  return { lat, lng, heading: Math.round(heading) };
}

export function getLiveBusPositions(): LiveBusPosition[] {
  advanceSimulator(false);
  const db = getMockDbSync();
  const activeTrips = db.trips.slice(0, 8);
  const busesById = new Map(db.buses.map((b) => [b.id, b]));
  const routesById = new Map(db.routes.map((r) => [r.id, r]));
  const schoolsById = new Map(db.schools.map((s) => [s.id, s]));
  const now = Date.now();

  return activeTrips.map((trip) => {
    const state = simStates.get(trip.id)!;
    const bus = busesById.get(trip.busId) ?? db.buses[0]!;
    const route = routesById.get(trip.routeId) ?? db.routes[0]!;
    const school = schoolsById.get(trip.schoolId) ?? db.schools[0]!;

    const polyline: Array<[number, number]> = route.stops.map((s) => [s.lat, s.lng]);
    const pos = interpolateAlongStops(polyline, state.progress);
    const nextStopIdx = Math.min(
      route.stops.length - 1,
      Math.max(1, Math.ceil(state.progress * (route.stops.length - 1))),
    );
    const nextStop = route.stops[nextStopIdx] ?? route.stops[0]!;

    const status: BusLiveStatus = state.endedEarly
      ? "completed"
      : state.statusOverride ?? "on_time";

    const lastPingAt = new Date(
      now - (status === "stale" || status === "silent" ? state.staleOffsetMs || 180_000 : 3_000),
    ).toISOString();

    return {
      tripId: trip.id,
      busId: bus.id,
      busLabel: bus.label,
      plateNumber: bus.plateNumber,
      schoolId: school.id,
      schoolName: school.name,
      routeId: route.id,
      routeName: route.name,
      driverName: trip.driverName,
      status,
      lat: pos.lat,
      lng: pos.lng,
      heading: pos.heading,
      speedKmh:
        status === "silent" || status === "stale" || status === "completed"
          ? 0
          : status === "delayed"
            ? 12
            : 34,
      etaMinutes:
        status === "completed"
          ? 0
          : Math.max(1, Math.round((1 - state.progress) * 18) + (status === "delayed" ? 8 : 0)),
      nextStopName: nextStop.name,
      lastPingAt,
      polyline,
      stops: route.stops,
    };
  });
}

export function triggerSimulatorEdgeCase(
  action: SimulatorTriggerAction,
  tripId?: string,
): LiveBusPosition[] {
  ensureSimInitialized();
  const keys = Array.from(simStates.keys());
  const targetId = tripId && simStates.has(tripId) ? tripId : keys[0];

  if (action === "recover") {
    for (const s of simStates.values()) {
      s.statusOverride = null;
      s.staleOffsetMs = 0;
      s.endedEarly = false;
    }
    advanceSimulator(true);
    return getLiveBusPositions();
  }

  if (targetId) {
    const target = simStates.get(targetId)!;
    if (action === "delay") {
      target.statusOverride = "delayed";
      target.endedEarly = false;
      target.staleOffsetMs = 0;
    } else if (action === "silent") {
      target.statusOverride = "silent";
      target.staleOffsetMs = 240_000;
      target.endedEarly = false;
    } else if (action === "stale") {
      target.statusOverride = "stale";
      target.staleOffsetMs = 155_000; // >2 minutes stale
      target.endedEarly = false;
    } else if (action === "early_end") {
      target.endedEarly = true;
      target.statusOverride = "completed";
    }
  }

  return getLiveBusPositions();
}
