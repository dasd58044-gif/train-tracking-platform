"use client";

import { useEffect, useMemo, useState } from "react";

type Station = {
  id: string;
  station_code: string;
  name_en: string;
  name_bn: string;
  city: string | null;
  division: string | null;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
};

type TrackingTrain = {
  train: { id: string; code: string; nameEn: string; nameBn: string; runStatus: string; serviceDate: string };
  position: { latitude: number; longitude: number; observedAt: string; ageMinutes: number; confidence: number | null };
  nextStop: { nameEn: string; nameBn: string; arrivalTime: string | null; departureTime: string | null; dayOffset: number } | null;
  targetStation: { nameEn: string; nameBn: string; scheduledArrival: string | null; dayOffset: number; remainingRailKm: number | null };
  etaMinutes: number | null;
  estimatedArrivalAt: string | null;
  etaStatus: "estimated" | "unavailable";
};

export default function TrackingClient() {
  const [stations, setStations] = useState<Station[]>([]);
  const [stationId, setStationId] = useState("");
  const [trains, setTrains] = useState<TrackingTrain[]>([]);
  const [stationLoading, setStationLoading] = useState(true);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [message, setMessage] = useState("প্রথমে একটি যাচাইকৃত স্টেশন নির্বাচন করুন।");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/stations", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "স্টেশন তালিকা লোড হয়নি।");
        if (active) {
          setStations(payload.stations ?? []);
          if ((payload.stations ?? []).length === 0) {
            setMessage("যাচাইকৃত স্টেশন তালিকা এখনো প্রকাশ করা হয়নি।");
          }
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "স্টেশন তালিকা লোড হয়নি।");
      })
      .finally(() => {
        if (active) setStationLoading(false);
      });
    return () => { active = false; };
  }, []);

  const selectedStation = useMemo(
    () => stations.find((station) => station.id === stationId) ?? null,
    [stations, stationId],
  );

  async function loadTracking() {
    if (!stationId) return;
    setTrackingLoading(true);
    setError("");
    setTrains([]);
    try {
      const response = await fetch(`/api/v1/tracking/trains?stationId=${encodeURIComponent(stationId)}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "ট্র্যাকিং তথ্য পাওয়া যায়নি।");
      setTrains(payload.trains ?? []);
      setMessage(payload.message ?? "ট্র্যাকিং তথ্য আপডেট হয়েছে।");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ট্র্যাকিং তথ্য পাওয়া যায়নি।");
    } finally {
      setTrackingLoading(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <section className="journey-box">
        <h2>কোন স্টেশনের জন্য ট্রেন দেখতে চান?</h2>
        <p>যেমন: সান্তাহার বা নাটোর। এখানে কেবল যাচাইকৃত ও প্রকাশিত স্টেশন দেখানো হবে।</p>
        <div style={{ display: "grid", gap: 12 }}>
          <label>
            স্টেশন নির্বাচন
            <select value={stationId} onChange={(event) => setStationId(event.target.value)} disabled={stationLoading || stations.length === 0}>
              <option value="">{stationLoading ? "স্টেশন লোড হচ্ছে..." : "স্টেশন নির্বাচন করুন"}</option>
              {stations.map((station) => (
                <option value={station.id} key={station.id}>
                  {station.name_bn} · {station.name_en}
                </option>
              ))}
            </select>
          </label>
          {selectedStation ? (
            <small>{[selectedStation.district, selectedStation.division].filter(Boolean).join(", ")}</small>
          ) : null}
          <button className="search-button" type="button" onClick={() => void loadTracking()} disabled={!stationId || trackingLoading}>
            {trackingLoading ? "লাইভ তথ্য খোঁজা হচ্ছে..." : "এই স্টেশনের ট্রেন দেখুন"}
          </button>
        </div>
      </section>

      {error ? <p role="alert">{error}</p> : null}
      {message ? <p role="status">{message}</p> : null}

      {trains.map((item) => (
        <article className="shortcut-card" key={item.train.id} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <strong>{item.train.nameBn} · {item.train.code}</strong>
            <span className="status-pill">যাচাইকৃত লাইভ অবস্থান</span>
          </div>
          <p>বর্তমান অবস্থান: {item.position.latitude.toFixed(5)}, {item.position.longitude.toFixed(5)}</p>
          <p>সর্বশেষ আপডেট: {new Date(item.position.observedAt).toLocaleString("bn-BD")} · {item.position.ageMinutes} মিনিট আগে</p>
          <p>পরবর্তী স্টপ: {item.nextStop?.nameBn ?? "তথ্য পাওয়া যায়নি"}</p>
          <p>গন্তব্য স্টেশন: {item.targetStation.nameBn}</p>
          {item.etaMinutes !== null ? (
            <strong>আনুমানিক পৌঁছাতে বাকি: প্রায় {item.etaMinutes} মিনিট</strong>
          ) : (
            <span>ETA পাওয়া যাচ্ছে না—যাচাইকৃত রেল-দূরত্ব বা গতির তথ্য অনুপস্থিত।</span>
          )}
          <a
            href={`https://www.openstreetmap.org/?mlat=${item.position.latitude}&mlon=${item.position.longitude}#map=13/${item.position.latitude}/${item.position.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            মানচিত্রে অবস্থান দেখুন
          </a>
        </article>
      ))}

      <p className="privacy-note">
        ETA হলো আনুমানিক হিসাব, নিশ্চিত আগমনের সময় নয়। ১০ মিনিটের বেশি পুরোনো অবস্থান, অননুমোদিত উৎস বা সরলরেখার দূরত্ব ব্যবহার করে ETA দেখানো হয় না।
      </p>
    </div>
  );
}