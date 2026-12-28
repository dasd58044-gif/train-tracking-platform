"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type MapTrain = {
  code: string;
  nameBn: string;
  latitude: number;
  longitude: number;
  etaMinutes: number | null;
};

type MapStation = {
  nameBn: string;
  latitude: number | null;
  longitude: number | null;
} | null;

export default function LiveTrainMap({
  trains,
  station,
}: {
  trains: MapTrain[];
  station: MapStation;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const moduleRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;

    import("maplibre-gl").then((module) => {
      if (cancelled || !containerRef.current) return;
      moduleRef.current = module;
      map = new module.Map({
        container: containerRef.current,
        style: process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty",
        center: [station?.longitude ?? 89.0, station?.latitude ?? 24.0],
        zoom: 7,
        attributionControl: true,
      });
      mapRef.current = map;
      map.on("load", () => {
        if (!cancelled) setReady(true);
      });
      map.on("error", () => {
        if (!cancelled) setMapError("মানচিত্রের টাইল লোড হচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।");
      });
    }).catch(() => {
      if (!cancelled) setMapError("মানচিত্র চালু করা যায়নি।");
    });

    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map?.remove();
      mapRef.current = null;
      moduleRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const module = moduleRef.current;
    if (!ready || !map || !module) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const bounds = new module.LngLatBounds();
    let hasCoordinates = false;

    if (station?.latitude !== null && station?.latitude !== undefined &&
        station?.longitude !== null && station?.longitude !== undefined) {
      const element = document.createElement("div");
      element.style.width = "16px";
      element.style.height = "16px";
      element.style.borderRadius = "50%";
      element.style.background = "#dc2626";
      element.style.border = "3px solid white";
      element.style.boxShadow = "0 1px 8px rgba(0,0,0,.35)";
      const marker = new module.Marker({ element })
        .setLngLat([station.longitude, station.latitude])
        .setPopup(new module.Popup({ offset: 16 }).setText(`স্টেশন: ${station.nameBn}`))
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([station.longitude, station.latitude]);
      hasCoordinates = true;
    }

    for (const train of trains) {
      if (!Number.isFinite(train.latitude) || !Number.isFinite(train.longitude)) continue;
      const element = document.createElement("div");
      element.style.width = "18px";
      element.style.height = "18px";
      element.style.borderRadius = "50%";
      element.style.background = "#2563eb";
      element.style.border = "3px solid white";
      element.style.boxShadow = "0 1px 8px rgba(0,0,0,.4)";
      const eta = train.etaMinutes === null ? "ETA অনুপলব্ধ" : `প্রায় ${train.etaMinutes} মিনিট`;
      const marker = new module.Marker({ element })
        .setLngLat([train.longitude, train.latitude])
        .setPopup(new module.Popup({ offset: 16 }).setText(`${train.nameBn} · ${train.code} · ${eta}`))
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([train.longitude, train.latitude]);
      hasCoordinates = true;
    }

    if (hasCoordinates) {
      map.fitBounds(bounds, { padding: 56, maxZoom: 12, duration: 500 });
    } else if (station?.latitude !== null && station?.latitude !== undefined &&
               station?.longitude !== null && station?.longitude !== undefined) {
      map.setCenter([station.longitude, station.latitude]);
      map.setZoom(10);
    }
  }, [ready, trains, station]);

  return (
    <section style={{ display: "grid", gap: 8 }}>
      <div ref={containerRef} role="img" aria-label="নির্বাচিত স্টেশন ও যাচাইকৃত ট্রেনের মানচিত্র" style={{ width: "100%", height: 380, borderRadius: 16, overflow: "hidden", background: "#e5e7eb" }} />
      {mapError ? <p role="status">{mapError}</p> : null}
      <small>লাল চিহ্ন: নির্বাচিত স্টেশন · নীল চিহ্ন: যাচাইকৃত ট্রেনের সর্বশেষ অবস্থান</small>
    </section>
  );
}