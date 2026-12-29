"use client";

import { useEffect, useMemo, useState } from "react";
import LiveTrainMap from "@/components/tracking/live-train-map";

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

type CommunityReport = {
  train_code: string;
  train_name_bn: string;
  station_name_bn: string;
  report_type: "at_station" | "departed" | "approaching";
  distinct_report_tokens: number;
  last_reported_at: string;
};

type TrackingTrain = {
  train: { id: string; code: string; nameEn: string; nameBn: string; runStatus: string; serviceDate: string };
  position: { latitude: number; longitude: number; observedAt: string; ageMinutes: number; confidence: number | null };
  nextStop: { nameEn: string; nameBn: string; arrivalTime: string | null; departureTime: string | null; dayOffset: number } | null;
  targetStation: { nameEn: string; nameBn: string; latitude: number | null; longitude: number | null; scheduledArrival: string | null; dayOffset: number; remainingRailKm: number | null };
  etaMinutes: number | null;
  estimatedArrivalAt: string | null;
  etaStatus: "estimated" | "unavailable";
};

export default function TrackingClient() {
  const [stations, setStations] = useState<Station[]>([]);
  const [stationId, setStationId] = useState("");
  const [stationQuery, setStationQuery] = useState("");
  const [trains, setTrains] = useState<TrackingTrain[]>([]);
  const [communityReports, setCommunityReports] = useState<CommunityReport[]>([]);
  const [stationLoading, setStationLoading] = useState(true);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [message, setMessage] = useState("প্রথমে একটি প্রকাশিত স্টেশন নির্বাচন করুন।");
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
            setMessage("প্রকাশিত স্টেশন তালিকা এখনো পাওয়া যায়নি।");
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

  async function searchStations() {
    setStationLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/stations?q=${encodeURIComponent(stationQuery)}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "স্টেশন অনুসন্ধান করা যায়নি।");
      setStations(payload.stations ?? []);
      if (!payload.stations?.length) setMessage("এই নামে কোনো প্রকাশিত স্টেশন পাওয়া যায়নি।");
      if (stationId && !(payload.stations ?? []).some((item: Station) => item.id === stationId)) {
        setStationId("");
        setTrains([]);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "স্টেশন অনুসন্ধান করা যায়নি।");
    } finally {
      setStationLoading(false);
    }
  }

  async function loadTracking(id = stationId) {
    if (!id) return;
    setTrackingLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/tracking/trains?stationId=${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "ট্র্যাকিং তথ্য পাওয়া যায়নি।");
      setTrains(payload.trains ?? []);
      setCommunityReports(payload.communityReports ?? []);
      setMessage(payload.message ?? "ট্র্যাকিং তথ্য আপডেট হয়েছে।");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ট্র্যাকিং তথ্য পাওয়া যায়নি।");
    } finally {
      setTrackingLoading(false);
    }
  }

  useEffect(() => {
    if (!stationId) {
      setTrains([]);
      setCommunityReports([]);
      return;
    }
    void loadTracking(stationId);
    const timer = window.setInterval(() => void loadTracking(stationId), 15000);
    return () => window.clearInterval(timer);
  }, [stationId]);

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <section className="journey-box">
        <h2>কোন স্টেশনের জন্য ট্রেন দেখতে চান?</h2>
        <p>যেমন: সান্তাহার বা নাটোর। এখানে কেবল সক্রিয় ও প্রকাশিত স্টেশন দেখানো হবে।</p>
        <div style={{ display: "grid", gap: 12 }}>
          <label>
            স্টেশনের নাম বা কোড
            <input value={stationQuery} onChange={(event) => setStationQuery(event.target.value)} placeholder="যেমন: নাটোর / Natore / Santahar" />
          </label>
          <button className="button button-quiet" type="button" onClick={() => void searchStations()} disabled={stationLoading}>
            {stationLoading ? "খোঁজা হচ্ছে..." : "স্টেশন খুঁজুন"}
          </button>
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
          <p className="privacy-note">স্টেশন নির্বাচন করলে প্রতি ১৫ সেকেন্ডে অবস্থান-তথ্য রিফ্রেশ হবে। অনুমোদিত উৎস থেকে হালনাগাদ তথ্য না থাকলে কোনো লাইভ অবস্থান দেখানো হবে না।</p>
          <button className="search-button" type="button" onClick={() => void loadTracking()} disabled={!stationId || trackingLoading}>
            {trackingLoading ? "অবস্থানের তথ্য খোঁজা হচ্ছে..." : "এখনই আপডেট করুন"}
          </button>
        </div>
      </section>

      {error ? <p role="alert">{error}</p> : null}
      {message ? <p role="status">{message}</p> : null}

      {communityReports.length > 0 ? (
        <section className="community-report-list" aria-label="পর্যালোচিত যাত্রী রিপোর্ট">
          <strong>যাত্রীদের পর্যালোচিত রিপোর্ট · {selectedStation?.name_bn}</strong>
          {communityReports.map((report) => (
            <article className="community-report-item" key={report.train_code + report.report_type}>
              <div>
                <strong>{report.train_name_bn} · {report.train_code}</strong>
                <span>{report.report_type === "at_station" ? "ট্রেনটি এই স্টেশনে আছে" : report.report_type === "departed" ? "ট্রেনটি এই স্টেশন ছেড়ে গেছে" : "ট্রেনটি এই স্টেশনের দিকে আসছে"}</span>
              </div>
              <div className="community-report-meta">
                <b>{report.distinct_report_tokens}টি পৃথক রিপোর্ট-পরিচয়</b>
                <time dateTime={report.last_reported_at}>{new Date(report.last_reported_at).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" })}</time>
              </div>
            </article>
          ))}
          <small>এগুলো যাত্রীদের রিপোর্ট; রিপোর্ট-পরিচয় আলাদা হলেই আলাদা বাস্তব ব্যক্তি প্রমাণিত হয় না। এগুলো বাংলাদেশ রেলওয়ের সরকারি GPS তথ্য নয়।</small>
        </section>
      ) : null}

      {selectedStation && ((selectedStation.latitude !== null && selectedStation.longitude !== null) || trains.length > 0) ? (
        <LiveTrainMap
          station={{ nameBn: selectedStation.name_bn, latitude: selectedStation.latitude, longitude: selectedStation.longitude }}
          trains={trains.map((item) => ({
            code: item.train.code,
            nameBn: item.train.nameBn,
            latitude: item.position.latitude,
            longitude: item.position.longitude,
            etaMinutes: item.etaMinutes,
          }))}
        />
      ) : selectedStation ? (
        <div className="empty-state">
          <h2>এই স্টেশনের মানচিত্রের স্থানাঙ্ক যাচাই বাকি</h2>
          <p>কমিউনিটি রিপোর্ট দেখা যাবে, কিন্তু নির্ভুল স্থানাঙ্ক না পাওয়া পর্যন্ত মানচিত্রে কোনো কৃত্রিম পিন দেখানো হবে না।</p>
        </div>
      ) : null}

      {trains.map((item) => (
        <article className="shortcut-card" key={item.train.id} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <strong>{item.train.nameBn} · {item.train.code}</strong>
            <span className="status-pill">অনুমোদিত উৎসের অবস্থান</span>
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
        ETA কেবল অনুমোদিত উৎসের হালনাগাদ অবস্থান, যাচাইকৃত রেল-দূরত্ব ও নির্ভরযোগ্য গতির তথ্য থাকলে দেখানো হয়। এটি আনুমানিক হিসাব, নিশ্চিত আগমনের সময় নয়। ১০ মিনিটের বেশি পুরোনো অবস্থান, অননুমোদিত উৎস বা সরলরেখার দূরত্ব ব্যবহার করে ETA দেখানো হয় না।
      </p>
    </div>
  );
}