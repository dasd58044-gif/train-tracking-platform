"use client";

import { useEffect, useState } from "react";

type PendingReport = {
  id: string;
  service_date: string;
  report_type: "at_station" | "departed" | "approaching";
  reported_at: string;
  route_match_status: boolean;
  created_at: string;
  trains: { train_code: string; name_bn: string; name_en: string };
  stations: { station_code: string; name_bn: string; name_en: string };
};

const labels = {
  at_station: "স্টেশনে আছে",
  departed: "স্টেশন ছেড়েছে",
  approaching: "স্টেশনের দিকে আসছে",
};

export default function TrackingReportReviewClient() {
  const [reports, setReports] = useState<PendingReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    setError("");
    try {
      const response = await fetch("/api/v1/admin/tracking-reports", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error("রিপোর্ট কিউ লোড করা যায়নি।");
      setReports(payload.reports ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "রিপোর্ট কিউ লোড করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  async function review(reportId: string, status: "verified" | "rejected") {
    setBusyId(reportId);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/tracking-reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ report_id: reportId, status }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? (status === "verified"
        ? "যাচাই করা যায়নি। প্রকাশিত স্টপেজের সঙ্গে মিল থাকতে হবে।"
        : "রিপোর্ট প্রত্যাখ্যান করা যায়নি।"));
      setMessage(status === "verified" ? "রিপোর্ট যাচাই করা হয়েছে।" : "রিপোর্ট প্রত্যাখ্যান করা হয়েছে।");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "রিভিউ সম্পন্ন হয়নি।");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <strong>Pending reports: {reports.length}</strong>
        <button className="button button-quiet" type="button" onClick={() => void refresh()} disabled={loading}>রিফ্রেশ</button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {loading ? <p>রিপোর্ট লোড হচ্ছে...</p> : null}
      {!loading && reports.length === 0 ? <div className="empty-state"><h2>এখন কোনো pending রিপোর্ট নেই</h2><p>নতুন যাত্রী রিপোর্ট এলে এখানে দেখা যাবে।</p></div> : null}
      {reports.map((report) => (
        <article className="shortcut-card report-review-card" key={report.id}>
          <div className="report-review-top">
            <div>
              <strong>{report.trains.name_bn} · {report.trains.train_code}</strong>
              <small>{report.trains.name_en}</small>
            </div>
            <span className={report.route_match_status ? "train-data-pill verified" : "train-data-pill pending"}>
              {report.route_match_status ? "রুট মিলে গেছে" : "স্টপেজ যাচাই বাকি"}
            </span>
          </div>
          <p><strong>{report.stations.name_bn}</strong> · {report.stations.name_en} ({report.stations.station_code})</p>
          <p>{labels[report.report_type]} · সার্ভিস ডেট: {report.service_date}</p>
          <small>রিপোর্ট এসেছে: {new Date(report.created_at).toLocaleString("bn-BD")}</small>
          <div className="report-review-actions">
            <button className="button button-primary" type="button" disabled={busyId === report.id || !report.route_match_status} onClick={() => void review(report.id, "verified")}>
              যাচাই করে অনুমোদন
            </button>
            <button className="button button-quiet" type="button" disabled={busyId === report.id} onClick={() => void review(report.id, "rejected")}>
              প্রত্যাখ্যান
            </button>
          </div>
          {!report.route_match_status ? <small>যাচাইকৃত train stop data না থাকায় এই রিপোর্ট Live-এ অনুমোদন করা যাবে না।</small> : null}
        </article>
      ))}
    </div>
  );
}
