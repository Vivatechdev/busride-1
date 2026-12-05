"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bus as BusIcon, MapPin, Navigation, Radio } from "lucide-react";
import { appEnv, type BusLiveStatus, type LiveBusPosition } from "@busride/api-client";
import { formatMinutesAgo, formatRelativePing, useTranslation } from "@busride/i18n";
import { cn } from "../lib/utils";
import { StatusPill } from "./primitives";

const STATUS_HEX: Record<BusLiveStatus, string> = {
  on_time: "#16A34A",
  delayed: "#D97706",
  silent: "#DC2626",
  stale: "#64748B",
  completed: "#0284C7",
};

export function LiveMap({
  buses,
  selectedTripId,
  onSelectBus,
  heightClass = "h-[420px]",
  showRouteLines = true,
  className,
}: {
  buses: LiveBusPosition[];
  selectedTripId?: string | null;
  onSelectBus?: (bus: LiveBusPosition) => void;
  heightClass?: string;
  showRouteLines?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const markersRef = useRef<Map<string, import("maplibre-gl").Marker>>(new Map());
  const [mapError, setMapError] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const { t } = useTranslation();

  const selectedBus = useMemo(
    () => buses.find((b) => b.tripId === selectedTripId) ?? buses[0] ?? null,
    [buses, selectedTripId],
  );

  const center = useMemo<[number, number]>(() => {
    if (selectedBus) return [selectedBus.lng, selectedBus.lat];
    return [3.4723, 6.4474]; // Lagos default
  }, [selectedBus]);

  const useClustering = buses.length > 30;

  useEffect(() => {
    let cancelled = false;
    let mapInstance: import("maplibre-gl").Map | null = null;

    const init = async () => {
      if (!containerRef.current) return;
      try {
        const maplibregl = (await import("maplibre-gl")).default;
        if (cancelled || !containerRef.current) return;

        mapInstance = new maplibregl.Map({
          container: containerRef.current,
          center,
          zoom: 12,
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: [appEnv.mapTileUrl],
                tileSize: 256,
                attribution: "© OpenStreetMap contributors",
              },
            },
            layers: [
              {
                id: "osm-tiles",
                type: "raster",
                source: "osm",
              },
            ],
          },
        });

        mapInstance.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");

        mapInstance.on("load", () => {
          if (cancelled) return;
          mapRef.current = mapInstance;
          setMapReady(true);
        });
      } catch {
        if (!cancelled) setMapError(true);
      }
    };

    void init();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();
      mapInstance?.remove();
      mapRef.current = null;
    };
  }, []); // Initialize once

  // Sync routes, clusters, and rotated bus markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    let cancelled = false;
    const syncLayers = async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled) return;

      // Route polyline + stop GeoJSON for selected or all active routes
      if (showRouteLines) {
        const routeFeatures = buses.slice(0, 8).map((b) => ({
          type: "Feature" as const,
          properties: { tripId: b.tripId },
          geometry: {
            type: "LineString" as const,
            coordinates: b.polyline.map(([lat, lng]) => [lng, lat]),
          },
        }));

        const stopFeatures = buses.slice(0, 8).flatMap((b) =>
          b.stops.map((s) => ({
            type: "Feature" as const,
            properties: { name: s.name },
            geometry: {
              type: "Point" as const,
              coordinates: [s.lng, s.lat],
            },
          })),
        );

        const routeSource = map.getSource("busride-routes") as
          | import("maplibre-gl").GeoJSONSource
          | undefined;

        const routeData = {
          type: "FeatureCollection" as const,
          features: routeFeatures,
        };

        if (routeSource) {
          routeSource.setData(routeData);
        } else {
          map.addSource("busride-routes", { type: "geojson", data: routeData });
          map.addLayer({
            id: "busride-routes-line",
            type: "line",
            source: "busride-routes",
            paint: {
              "line-color": "#F97316",
              "line-width": 3,
              "line-opacity": 0.65,
            },
          });
        }

        const stopsSource = map.getSource("busride-stops") as
          | import("maplibre-gl").GeoJSONSource
          | undefined;
        const stopsData = {
          type: "FeatureCollection" as const,
          features: stopFeatures,
        };

        if (stopsSource) {
          stopsSource.setData(stopsData);
        } else {
          map.addSource("busride-stops", { type: "geojson", data: stopsData });
          map.addLayer({
            id: "busride-stops-dots",
            type: "circle",
            source: "busride-stops",
            paint: {
              "circle-radius": 4,
              "circle-color": "#FFFFFF",
              "circle-stroke-color": "#EA580C",
              "circle-stroke-width": 2,
            },
          });
        }
      }

      // Marker clustering above 30 buses using GeoJSON cluster source
      if (useClustering) {
        markersRef.current.forEach((m) => m.remove());
        markersRef.current.clear();

        const clusterData = {
          type: "FeatureCollection" as const,
          features: buses.map((b) => ({
            type: "Feature" as const,
            properties: { tripId: b.tripId, label: b.busLabel, status: b.status },
            geometry: { type: "Point" as const, coordinates: [b.lng, b.lat] },
          })),
        };

        const existingCluster = map.getSource("busride-clusters") as
          | import("maplibre-gl").GeoJSONSource
          | undefined;
        if (existingCluster) {
          existingCluster.setData(clusterData);
        } else {
          map.addSource("busride-clusters", {
            type: "geojson",
            data: clusterData,
            cluster: true,
            clusterMaxZoom: 14,
            clusterRadius: 48,
          });
          map.addLayer({
            id: "busride-cluster-circles",
            type: "circle",
            source: "busride-clusters",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#F97316",
              "circle-radius": 18,
              "circle-stroke-width": 2,
              "circle-stroke-color": "#FFFFFF",
            },
          });
          map.addLayer({
            id: "busride-cluster-count",
            type: "symbol",
            source: "busride-clusters",
            filter: ["has", "point_count"],
            layout: {
              "text-field": "{point_count_abbreviated}",
              "text-size": 12,
            },
            paint: {
              "text-color": "#FFFFFF",
            },
          });
        }
        return;
      }

      // Individual rotated bus markers
      if (selectedBus) {
        map.easeTo({
          center: [selectedBus.lng, selectedBus.lat],
          duration: 450,
        });
      }

      const activeIds = new Set(buses.map((b) => b.tripId));
      markersRef.current.forEach((marker, id) => {
        if (!activeIds.has(id)) {
          marker.remove();
          markersRef.current.delete(id);
        }
      });

      buses.forEach((bus) => {
        const ping = formatMinutesAgo(bus.lastPingAt);
        const effectiveStatus: BusLiveStatus =
          ping.isStale && bus.status === "on_time" ? "stale" : bus.status;
        const color = STATUS_HEX[effectiveStatus];

        const existing = markersRef.current.get(bus.tripId);
        if (existing) {
          existing.setLngLat([bus.lng, bus.lat]);
          const el = existing.getElement();
          el.setAttribute("aria-label", `${bus.busLabel} (${effectiveStatus})`);
          const arrow = el.querySelector<HTMLElement>("[data-bus-arrow]");
          if (arrow) {
            arrow.style.transform = `rotate(${bus.heading}deg)`;
            arrow.style.backgroundColor = color;
          }
          return;
        }

        const el = document.createElement("button");
        el.type = "button";
        el.className = "group relative flex items-center justify-center focus:outline-none";
        el.setAttribute("aria-label", `${bus.busLabel} (${bus.status})`);
        el.innerHTML = `
          <div data-bus-arrow style="transform: rotate(${bus.heading}deg); background-color: ${color};"
            class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-white shadow-lg transition-transform duration-300 group-hover:scale-110">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polygon points="12 2 19 21 12 17 5 21 12 2"></polygon>
            </svg>
          </div>
          <span class="absolute -bottom-5 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow">
            ${bus.busLabel}
          </span>
        `;
        el.addEventListener("click", () => onSelectBus?.(bus));

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([bus.lng, bus.lat])
          .addTo(map);
        markersRef.current.set(bus.tripId, marker);
      });
    };

    void syncLayers();
    return () => {
      cancelled = true;
    };
  }, [buses, mapReady, onSelectBus, showRouteLines, useClustering]);

  const selectedFreshness = selectedBus ? formatRelativePing(selectedBus.lastPingAt, t) : null;
  const selectedEffectiveStatus: BusLiveStatus | null = selectedBus
    ? selectedFreshness?.isStale && selectedBus.status === "on_time"
      ? "stale"
      : selectedBus.status
    : null;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border bg-surface-subtle shadow-soft",
        heightClass,
        className,
      )}
      style={{
        backgroundImage:
          "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      {mapError ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 bg-surface-subtle p-6 text-center">
          <MapPin className="h-8 w-8 text-primary" />
          <p className="text-sm font-semibold text-foreground">
            {t("map.unavailableTitle")}
          </p>
          <p className="max-w-sm text-xs text-muted-foreground">
            {t("map.unavailableBody", { count: buses.length })}
          </p>
        </div>
      ) : (
        <div ref={containerRef} className="h-full w-full" />
      )}

      {/* Top-left live telemetry pill */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-soft backdrop-blur">
          <Radio className="h-3.5 w-3.5 animate-pulse text-primary" />
          <span>{t("map.liveBuses", { count: buses.length })}</span>
          {useClustering && (
            <span className="rounded bg-primary-soft px-1.5 py-0.5 text-[10px] text-accent-foreground">
              {t("map.clustered")}
            </span>
          )}
        </div>
      </div>

      {/* Bottom-left selected bus card */}
      {selectedBus && selectedEffectiveStatus && selectedFreshness && (
        <div className="absolute bottom-3 left-3 right-3 max-w-sm rounded-xl border border-border bg-surface/95 p-3.5 shadow-elevated backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <BusIcon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">
                  {selectedBus.busLabel} · {selectedBus.plateNumber}
                </p>
                <p className="text-xs text-muted-foreground">{selectedBus.routeName}</p>
              </div>
            </div>
            <StatusPill status={selectedEffectiveStatus} />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-xs [&>*]:min-w-0">
            <div>
              <span className="text-muted-foreground">{t("map.nextStop")}</span>
              <p className="truncate font-semibold text-foreground">{selectedBus.nextStopName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">{t("map.eta")}</span>
              <p className="font-mono font-semibold text-foreground">
                {selectedBus.etaMinutes} min
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">{t("map.lastSeen")}</span>
              <p
                className={cn(
                  "flex items-center gap-1 font-semibold",
                  selectedFreshness.isStale ? "text-status-silent" : "text-foreground",
                )}
              >
                <Navigation className="h-3 w-3" />
                {selectedFreshness.label}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
