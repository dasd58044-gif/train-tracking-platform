"use client";

import { useEffect, useState, type ChangeEvent } from "react";

type ImportRow = {
  train_code: string;
  station_code: string;
  station_name_en: string;
  station_name_bn: string;
  stop_sequence: number;
  arrival_time: string | null;
  departure_time: string | null;
  day_offset: number;
  halt_minutes: number | null;
  distance_from_origin_km: number | null;
};

type DraftStop = {
  id: string;
  station_code: string;
  station_name_bn: string;
  station_name_en: string;
  stop_sequence: number;
  arrival_time: string | null;
  departure_time: string | null;
  day_offset: number;
  halt_minutes: number | null;
};

type StagedImport = {
  id: string;
  row_count: number;
  rows: ImportRow[];
  status: "pending_review" | "approved" | "rejected" | "superseded";
  source_reference: string;
  created_at: string;
  review_note: string | null;
  schedule_versions: { version_code: string; status: string; is_current: boolean; effective_from: string; effective_to: string | null };
  data_sources: { source_key: string; source_name: string };
};

type DraftVersion = {
  id: string;
  version_code: string;
  scope_key: string;
  effective_from: string;
  data_sources: { source_key: string; source_name: string };
};

type DraftSchedule = {
  schedule_id: string;
  train_code: string;
  train_name_bn: string;
  train_name_en: string;
  stops: DraftStop[];
};

function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(value.trim());
      value = "";
    } else if (char === "\n") {
      row.push(value.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      value = "";
    } else if (char !== "\r") {
      value += char;
    }
  }

  row.push(value.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  if (quoted) throw new Error("CSV-তে একটি quotation mark বন্ধ হয়নি।");
  return rows;
}

function numberOrNull(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const number = Number(value.trim());
  if (!Number.isFinite(number)) throw new Error(`ভুল সংখ্যা: ${value}`);
  return number;
}

const csvTemplate = "train_code,station_code,station_name_en,station_name_bn,stop_sequence,arrival_time,departure_time,day_offset,halt_minutes,distance_from_origin_km";

export default function TimetableStopImportClient({ canPublish }: { canPublish: boolean }) {
  const [sourceKey, setSourceKey] = useState("br_wtt54_west");
  const [sourceReference, setSourceReference] = useState("Bangladesh Railway WTT-54 West Zone, effective 10 March 2025");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [drafts, setDrafts] = useState<DraftSchedule[]>([]);
  const [draftVersions, setDraftVersions] = useState<DraftVersion[]>([]);
  const [scheduleVersionCode, setScheduleVersionCode] = useState("");
  const [stagedImports, setStagedImports] = useState<StagedImport[]>([]);
  const [reviewingId, setReviewingId] = useState("");
  const [loadingDrafts, setLoadingDrafts] = useState(true);
  const [busy, setBusy] = useState(false);
  const [publishingId, setPublishingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function refreshDrafts() {
    setError("");
    try {
      const response = await fetch("/api/v1/admin/timetable/stops", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error("ড্রাফট স্টপেজ তালিকা লোড করা যায়নি।");
      setDrafts(payload.schedules ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ড্রাফট স্টপেজ লোড হয়নি।");
    } finally {
      setLoadingDrafts(false);
    }
  }

  async function refreshStaging() {
    try {
      const response = await fetch("/api/v1/admin/timetable/stop-stage", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error("Private staging তালিকা লোড করা যায়নি।");
      const versions = payload.draft_versions ?? [];
      setDraftVersions(versions);
      setStagedImports(payload.staging_records ?? []);
      const selected = versions.find((version: DraftVersion) => version.version_code === scheduleVersionCode) ?? versions[0];
      setScheduleVersionCode(selected?.version_code ?? "");
      if (selected) {
        setSourceKey(selected.data_sources.source_key);
        setSourceReference(selected.data_sources.source_name + " · effective " + selected.effective_from);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Staging তালিকা লোড হয়নি।");
    }
  }

  useEffect(() => { void refreshDrafts(); void refreshStaging(); }, []);

  function onSourceChange(value: string) {
    setSourceKey(value);
    setSourceReference(value === "br_wtt54_east"
      ? "Bangladesh Railway WTT-54 East Zone, effective 10 March 2025"
      : "Bangladesh Railway WTT-54 West Zone, effective 10 March 2025");
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setError("");
    setMessage("");
    setRows([]);
    setFileName("");
    if (!file) return;
    if (file.size > 1_500_000) {
      setError("CSV ফাইল ১.৫ MB-এর বেশি হতে পারবে না।");
      return;
    }

    try {
      const parsed = parseCsv((await file.text()).replace(/^\uFEFF/, ""));
      if (parsed.length < 3) throw new Error("কমপক্ষে ২টি স্টপেজ row থাকতে হবে।");
      const headers = parsed[0].map((header) => header.trim().toLowerCase());
      const required = ["train_code", "station_code", "stop_sequence", "arrival_time", "departure_time"];
      const missing = required.filter((header) => !headers.includes(header));
      if (missing.length) throw new Error(`CSV header নেই: ${missing.join(", ")}`);

      const index = (name: string) => headers.indexOf(name);
      const mapped = parsed.slice(1).map((cells, rowIndex) => {
        const get = (name: string) => {
          const position = index(name);
          return position < 0 ? "" : (cells[position] ?? "").trim();
        };
        const sequence = numberOrNull(get("stop_sequence"));
        const dayOffset = numberOrNull(get("day_offset")) ?? 0;
        const haltMinutes = numberOrNull(get("halt_minutes"));
        if (!get("train_code") || !get("station_code") || sequence === null || !Number.isInteger(sequence) || sequence < 1) {
          throw new Error(`CSV row ${rowIndex + 2}: train_code, station_code ও পূর্ণসংখ্যা stop_sequence প্রয়োজন।`);
        }
        if (!Number.isInteger(dayOffset) || (haltMinutes !== null && !Number.isInteger(haltMinutes))) {
          throw new Error(`CSV row ${rowIndex + 2}: day_offset ও halt_minutes পূর্ণসংখ্যা হতে হবে।`);
        }
        return {
          train_code: get("train_code"),
          station_code: get("station_code").toUpperCase(),
          station_name_en: get("station_name_en"),
          station_name_bn: get("station_name_bn"),
          stop_sequence: sequence,
          arrival_time: get("arrival_time") || null,
          departure_time: get("departure_time") || null,
          day_offset: dayOffset,
          halt_minutes: haltMinutes,
          distance_from_origin_km: numberOrNull(get("distance_from_origin_km")),
        };
      });

      if (mapped.length > 2000) throw new Error("একবারে সর্বোচ্চ ২,০০০টি stop row import করা যাবে।");
      const uniqueKeys = new Set<string>();
      for (const row of mapped) {
        const key = `${row.train_code.toUpperCase()}:${row.stop_sequence}`;
        if (uniqueKeys.has(key)) throw new Error(`একই ট্রেনের একই stop_sequence একাধিকবার আছে: ${key}`);
        uniqueKeys.add(key);
      }
      setRows(mapped);
      setFileName(file.name);
      setMessage(`${mapped.length}টি row preview-এর জন্য প্রস্তুত। এখনো কোনো ডেটা import হয়নি।`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "CSV পড়া যায়নি।");
    }
  }

  async function importDrafts() {
    if (rows.length < 2 || !sourceReference.trim()) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/timetable/stop-stage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ schedule_version_code: scheduleVersionCode, source_key: sourceKey, source_reference: sourceReference.trim(), rows }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Stop data import করা যায়নি।");
      setMessage(`${payload.result?.rows_staged ?? rows.length}টি stop row private staging-এ জমা হয়েছে। এখনো public নয়।`);
      setRows([]);
      setFileName("");
      await refreshStaging();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Import ব্যর্থ হয়েছে।");
    } finally {
      setBusy(false);
    }
  }


  async function reviewStaging(stagingId: string, decision: "approved" | "rejected") {
    setReviewingId(stagingId);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/timetable/stop-stage/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          staging_id: stagingId,
          decision,
          review_note: decision === "approved" ? "Admin reviewed staged source rows." : "Rejected during admin review.",
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Review decision সংরক্ষণ করা যায়নি।");
      setMessage(decision === "approved"
        ? "Staging review approved হয়েছে। এটি এখনো public হয়নি; timetable version প্রকাশ ও পরবর্তী guarded import প্রয়োজন।"
        : "Staging record rejected হয়েছে। এটি public হয়নি।");
      await refreshStaging();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Review ব্যর্থ হয়েছে।");
    } finally {
      setReviewingId("");
    }
  }


  async function promoteStaging(stagingId: string) {
    setReviewingId(stagingId);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/timetable/stop-stage/promote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ staging_id: stagingId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Approved staging promote করা যায়নি।");
      setMessage(
        `${payload.result?.rows_promoted ?? 0}টি stop unpublished draft হিসেবে যুক্ত হয়েছে। ${payload.result?.new_station_drafts ?? 0}টি নতুন station draft হয়েছে। Station approval ও stop publication এখনো বাকি।`,
      );
      await refreshStaging();
      await refreshDrafts();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Promotion ব্যর্থ হয়েছে।");
    } finally {
      setReviewingId("");
    }
  }

  async function publish(scheduleId: string) {
    setPublishingId(scheduleId);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/timetable/publish-stops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ schedule_id: scheduleId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "স্টপেজ প্রকাশ করা যায়নি।");
      setMessage(`${payload.result?.stop_count ?? 0}টি যাচাইকৃত stop প্রকাশ হয়েছে। Route distance: ${payload.result?.route_station_count ?? 0}টি।`);
      await refreshDrafts();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Publish ব্যর্থ হয়েছে।");
    } finally {
      setPublishingId("");
    }
  }

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <section className="journey-box">
        <span className="mini-label">OFFICIAL TIMETABLE DATA</span>
        <h2>Train Stop CSV Import</h2>
        <p>প্রথমে সরকারি উৎসের CSV draft হিসেবে import হবে। এরপর প্রতিটি ট্রেনের শুরু, শেষ, স্টেশন ও সময় যাচাই করে Admin প্রকাশ করতে পারবেন। Import করলেই কিছু public হবে না।</p>
        <div className="timetable-import-form">
          <label>
            সরকারি উৎস
            <select value={sourceKey} disabled>
              <option value="br_wtt54_west">Bangladesh Railway WTT-54 · West Zone</option>
              <option value="br_wtt54_east">Bangladesh Railway WTT-54 · East Zone</option>
            </select>
          </label>
          <label>
            Draft timetable version
            <select value={scheduleVersionCode} onChange={(event) => {
              const selected = draftVersions.find((version) => version.version_code === event.target.value);
              setScheduleVersionCode(event.target.value);
              if (selected) {
                setSourceKey(selected.data_sources.source_key);
                setSourceReference(selected.data_sources.source_name + " · effective " + selected.effective_from);
              }
            }} disabled={!draftVersions.length}>
              {draftVersions.map((version) => (
                <option key={version.id} value={version.version_code}>
                  {version.version_code} · {version.data_sources.source_name} · {version.effective_from}
                </option>
              ))}
            </select>
          </label>
          {!draftVersions.length ? <small>কোনো Draft timetable version পাওয়া যায়নি। আগে একটি Draft version তৈরি করতে হবে।</small> : null}
          <label>
            Source reference / কার্যকর তারিখ
            <input value={sourceReference} onChange={(event) => setSourceReference(event.target.value)} maxLength={500} />
          </label>
          <label>
            CSV ফাইল
            <input type="file" accept=".csv,text/csv" onChange={(event) => void readFile(event)} />
          </label>
          {fileName ? <small>নির্বাচিত ফাইল: {fileName}</small> : null}
          <details>
            <summary>CSV format ও প্রয়োজনীয় header</summary>
            <p>প্রতিটি stop-এর জন্য train_code, station_code, stop_sequence, arrival_time ও departure_time দিতে হবে। নতুন station হলে station_name_en এবং station_name_bn দুটোই দিতে হবে। ETA-এর জন্য distance_from_origin_km দিন; না থাকলে ETA অনুপলব্ধ থাকবে।</p>
            <code>{csvTemplate}</code>
          </details>
          {rows.length ? (
            <div className="timetable-import-preview">
              <strong>Preview: {rows.length}টি stop row</strong>
              <div className="timetable-preview-table">
                {rows.slice(0, 8).map((row, index) => (
                  <div key={row.train_code + row.stop_sequence + index}>
                    <b>{row.train_code}</b>
                    <span>{row.station_code}</span>
                    <span>#{row.stop_sequence}</span>
                    <span>{row.arrival_time ?? "—"} / {row.departure_time ?? "—"}</span>
                  </div>
                ))}
              </div>
              {rows.length > 8 ? <small>আরও {rows.length - 8}টি row import-এর সময় যাচাই হবে।</small> : null}
              <button className="search-button" type="button" onClick={() => void importDrafts()} disabled={busy || !sourceReference.trim() || !scheduleVersionCode}>
                {busy ? "Draft import হচ্ছে..." : "Draft হিসেবে Import করুন"}
              </button>
            </div>
          ) : null}
        </div>
        {error ? <p role="alert" className="passenger-report-error">{error}</p> : null}
        {message ? <p role="status" className="passenger-report-message">{message}</p> : null}
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <div className="directory-heading">
          <div>
            <span className="section-kicker">PRIVATE REVIEW QUEUE</span>
            <h2>Staged Stop Imports</h2>
            <p className="inner-lead">CSV rows এখানে private থাকবে। Review approve করলেও এগুলো public train page-এ যাবে না।</p>
          </div>
          <button className="button button-quiet" type="button" onClick={() => void refreshStaging()}>রিফ্রেশ</button>
        </div>
        {!stagedImports.length ? <div className="empty-state"><h2>কোনো staged import নেই</h2><p>উপরের form থেকে সরকারি উৎসের CSV staging করুন।</p></div> : null}
        {stagedImports.map((item) => (
          <article className="shortcut-card timetable-draft-card" key={item.id}>
            <div className="report-review-top">
              <div>
                <strong>{item.schedule_versions.version_code}</strong>
                <small>{item.data_sources.source_name} · {item.row_count} rows · {new Date(item.created_at).toLocaleString()}</small>
              </div>
              <span className="train-data-pill pending">{item.status}</span>
            </div>
            <small>Source reference: {item.source_reference}</small>
            <div className="timetable-preview-table">
              {item.rows.slice(0, 10).map((row, index) => (
                <div key={row.train_code + row.stop_sequence + index}>
                  <b>{row.train_code}</b><span>{row.station_code}</span>
                  <span>#{row.stop_sequence}</span>
                  <span>{row.arrival_time ?? "—"} / {row.departure_time ?? "—"}</span>
                </div>
              ))}
            </div>
            {item.rows.length > 10 ? <small>আরও {item.rows.length - 10}টি row private staging-এ আছে।</small> : null}
            {item.review_note ? <small>Review note: {item.review_note}</small> : null}
            {canPublish && item.status === "pending_review" ? (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="button button-primary" type="button" disabled={reviewingId === item.id} onClick={() => void reviewStaging(item.id, "approved")}>
                  Approve review (public নয়)
                </button>
                <button className="button button-quiet" type="button" disabled={reviewingId === item.id} onClick={() => void reviewStaging(item.id, "rejected")}>
                  Reject
                </button>
              </div>
            ) : null}
            {canPublish && item.status === "approved" && item.schedule_versions.status === "published" && item.schedule_versions.is_current ? (
              <button className="button button-primary" type="button" disabled={reviewingId === item.id} onClick={() => void promoteStaging(item.id)}>
                {reviewingId === item.id ? "Draft import হচ্ছে..." : "Approved rows → private stop drafts"}
              </button>
            ) : null}
            {item.status === "approved" && item.schedule_versions.status !== "published" ? (
              <small>Timetable version এখনো Draft। Version আনুষ্ঠানিকভাবে publish/current না হওয়া পর্যন্ত stop rows promote করা যাবে না।</small>
            ) : null}
            {item.status === "promoted" ? (
              <small>Stop rows draft হিসেবে import হয়েছে। Station review এবং তারপর stop publication প্রয়োজন।</small>
            ) : null}
          </article>
        ))}
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <div className="directory-heading">
          <div>
            <span className="section-kicker">REVIEW BEFORE PUBLICATION</span>
            <h2>Pending Train Stop Lists</h2>
            <p className="inner-lead">প্রতিটি ট্রেনের সম্পূর্ণ স্টপেজ draft এখানে দেখা যাবে। শুধু প্রথম ও শেষ স্টেশন ট্রেনের প্রকাশিত origin/destination-এর সঙ্গে মিললে publish করা যাবে।</p>
          </div>
          <button className="button button-quiet" type="button" onClick={() => void refreshDrafts()} disabled={loadingDrafts}>রিফ্রেশ</button>
        </div>
        {loadingDrafts ? <p>Draft stop list লোড হচ্ছে...</p> : null}
        {!loadingDrafts && drafts.length === 0 ? <div className="empty-state"><h2>কোনো pending stop list নেই</h2><p>সরকারি উৎসের CSV import করলে এখানে দেখা যাবে।</p></div> : null}
        {drafts.map((draft) => (
          <article className="shortcut-card timetable-draft-card" key={draft.schedule_id}>
            <div className="report-review-top">
              <div>
                <strong>{draft.train_name_bn} · {draft.train_code}</strong>
                <small>{draft.train_name_en}</small>
              </div>
              <span className="train-data-pill pending">{draft.stops.length}টি draft stop</span>
            </div>
            <ol className="timetable-draft-list">
              {draft.stops.map((stop) => (
                <li key={stop.id}>
                  <span>{stop.stop_sequence}. {stop.station_name_bn} ({stop.station_code})</span>
                  <small>{stop.arrival_time ?? "—"} / {stop.departure_time ?? "—"}{stop.day_offset ? " · +" + stop.day_offset + " দিন" : ""}</small>
                </li>
              ))}
            </ol>
            {canPublish ? (
              <button className="button button-primary" type="button" disabled={publishingId === draft.schedule_id} onClick={() => void publish(draft.schedule_id)}>
                {publishingId === draft.schedule_id ? "যাচাই ও প্রকাশ হচ্ছে..." : "স্টপেজ যাচাই করে প্রকাশ করুন"}
              </button>
            ) : (
              <small>প্রকাশের জন্য Admin-এর timetable:publish permission প্রয়োজন।</small>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
