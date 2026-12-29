"use client";

import { useEffect, useState, type FormEvent } from "react";

type StationOption = { id: string; station_code: string; name_bn: string; name_en: string };
type CommunityReport = {
  station_id: string;
  station_name_bn: string;
  station_name_en: string;
  report_type: "at_station" | "departed" | "approaching";
  distinct_report_tokens: number;
  last_reported_at: string;
};

const reportLabels = {
  at_station: "ট্রেনটি এই স্টেশনে আছে",
  departed: "ট্রেনটি এই স্টেশন ছেড়ে গেছে",
  approaching: "ট্রেনটি এই স্টেশনের দিকে আসছে",
};

export default function PassengerTrainReport({
  trainCode,
  stations,
}: {
  trainCode: string;
  stations: StationOption[];
}) {
  const [stationId, setStationId] = useState("");
  const [reportType, setReportType] = useState<CommunityReport["report_type"]>("at_station");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);

  async function refreshReports() {
    try {
      const response = await fetch(`/api/v1/tracking/reports?trainCode=${encodeURIComponent(trainCode)}`, { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setReports(payload.reports ?? []);
    } catch {
      // Keep the form usable even when the public community feed is temporarily unavailable.
    } finally {
      setLoadingReports(false);
    }
  }

  useEffect(() => {
    void refreshReports();
    const timer = window.setInterval(() => void refreshReports(), 30000);
    return () => window.clearInterval(timer);
  }, [trainCode]);

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/tracking/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          train_code: trainCode,
          station_id: stationId,
          report_type: reportType,
          confirmed_observation: confirmed,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "রিপোর্ট জমা দেওয়া যায়নি।");
      setMessage(payload.message ?? "রিপোর্ট গ্রহণ করা হয়েছে।");
      setConfirmed(false);
      await refreshReports();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "রিপোর্ট জমা দেওয়া যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="passenger-report-panel" aria-labelledby="passenger-report-title">
      <div className="passenger-report-heading">
        <div>
          <span className="train-section-kicker">COMMUNITY REPORTS</span>
          <h2 id="passenger-report-title">ট্রেনের অবস্থান জানান</h2>
          <p>আপনি নিজে সরাসরি দেখে থাকলে পর্যবেক্ষণের তথ্য জমা দিতে পারেন। জমা দেওয়া তথ্য প্রকাশের আগে দায়িত্বপ্রাপ্ত পর্যালোচকের যাচাই প্রয়োজন; এটি সরকারি GPS তথ্য নয়।</p>
        </div>
        <span className="passenger-report-icon" aria-hidden="true">⌖</span>
      </div>

      {reports.length ? (
        <div className="community-report-list">
          <strong>পর্যালোচিত যাত্রী রিপোর্ট</strong>
          {reports.map((report) => (
            <article className="community-report-item" key={report.station_id + report.report_type}>
              <div>
                <strong>{report.station_name_bn}</strong>
                <span>{reportLabels[report.report_type]}</span>
              </div>
              <div className="community-report-meta">
                <b>{report.distinct_report_tokens} জন স্বাধীন রিপোর্টার</b>
                <time dateTime={report.last_reported_at}>{new Date(report.last_reported_at).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" })}</time>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="community-report-empty">
          {loadingReports ? "কমিউনিটি আপডেট খোঁজা হচ্ছে..." : "এখনো কোনো মানবীয়ভাবে পর্যালোচিত কমিউনিটি রিপোর্ট নেই।"}
        </p>
      )}

      <form className="passenger-report-form" onSubmit={submitReport}>
        <label>
          আপনি কোন স্টেশনে ট্রেনটি দেখেছেন?
          <select required value={stationId} onChange={(event) => setStationId(event.target.value)}>
            <option value="">স্টেশন নির্বাচন করুন</option>
            {stations.map((station) => (
              <option key={station.id} value={station.id}>{station.name_bn} · {station.name_en}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>ট্রেনের অবস্থা</legend>
          {(Object.entries(reportLabels) as [CommunityReport["report_type"], string][]).map(([value, label]) => (
            <label className="passenger-report-choice" key={value}>
              <input type="radio" name="report-type" value={value} checked={reportType === value} onChange={() => setReportType(value)} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <label className="passenger-report-consent">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          <span>আমি নিজে এই অবস্থান দেখেছি এবং সঠিক তথ্য দিচ্ছি।</span>
        </label>
        {error ? <p className="passenger-report-error" role="alert">{error}</p> : null}
        {message ? <p className="passenger-report-message" role="status">{message}</p> : null}
        <button className="search-button" type="submit" disabled={busy || !stations.length || !confirmed || !stationId}>
          {busy ? "রিপোর্ট জমা হচ্ছে..." : "ট্রেনের অবস্থান রিপোর্ট করুন"}
        </button>
        <small>গোপনীয়তা: রিপোর্ট জমা দিলে সার্ভার IP address ও browser user-agent থেকে HMAC-SHA256 hash তৈরি করে পুনরাবৃত্তি ও অপব্যবহার সীমিত করতে পারে। এই রিপোর্ট টেবিলে raw IP বা user-agent রাখা হয় না; তবে hosting provider-এর server log আলাদাভাবে প্রযুক্তিগত তথ্য প্রক্রিয়া করতে পারে। hash প্রকৃত ব্যক্তির পরিচয় যাচাই করে না।</small>
      </form>
    </section>
  );
}
