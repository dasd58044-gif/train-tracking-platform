"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type RoleRow = {
  id: string;
  user_id: string;
  role: string;
  granted_by: string | null;
  created_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
  reason: string | null;
};

const roleOptions = [
  ["admin", "Admin"],
  ["timetable_editor", "Timetable Editor"],
  ["tracking_operator", "Tracking Operator"],
  ["data_reviewer", "Data Reviewer"],
  ["support_agent", "Support Agent"],
  ["super_admin", "Super Admin"],
] as const;

export default function RoleManagementClient() {
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<string>("timetable_editor");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadRoles = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/v1/admin/roles", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.message ?? payload.error ?? "Role তালিকা লোড করা যায়নি।");
      setLoading(false);
      return;
    }
    setRows(payload.roles ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  async function grantRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId.trim(), role, reason }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage(payload.error ?? "Role দেওয়া যায়নি।");
        return;
      }
      setMessage("Role সফলভাবে দেওয়া হয়েছে।");
      setUserId("");
      setReason("");
      await loadRoles();
    } catch {
      setMessage("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  async function revokeRole(id: string) {
    if (!window.confirm("এই Role বাতিল করতে চান?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/roles?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage(payload.error ?? "Role বাতিল করা যায়নি।");
        return;
      }
      setMessage("Role বাতিল করা হয়েছে।");
      await loadRoles();
    } catch {
      setMessage("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section className="journey-box">
        <h2>নতুন Role দিন</h2>
        <p>ব্যবহারকারীর Supabase Auth UUID দিয়ে Role বরাদ্দ করুন। নিজেকে Role দেওয়া যাবে না।</p>
        <form onSubmit={grantRole} style={{ display: "grid", gap: 12 }}>
          <label>
            User UUID
            <input required value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
          </label>
          <label>
            Role
            <select value={role} onChange={(event) => setRole(event.target.value)}>
              {roleOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            কারণ (ঐচ্ছিক)
            <input value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
          </label>
          <button className="search-button" disabled={busy} type="submit">{busy ? "অপেক্ষা করুন..." : "Role বরাদ্দ করুন"}</button>
        </form>
      </section>

      <section>
        <h2>Role Assignment History</h2>
        {message ? <p role="status">{message}</p> : null}
        {loading ? <p>লোড হচ্ছে...</p> : null}
        {!loading && rows.length === 0 ? <p>কোনো Role assignment পাওয়া যায়নি।</p> : null}
        <div style={{ display: "grid", gap: 12 }}>
          {rows.map((row) => (
            <article className="shortcut-card" key={row.id} style={{ display: "grid", gap: 8 }}>
              <strong>{row.role} · {row.revoked_at ? "Revoked" : "Active"}</strong>
              <small>User: {row.user_id}</small>
              <small>Granted: {new Date(row.created_at).toLocaleString("bn-BD")}</small>
              {row.reason ? <small>কারণ: {row.reason}</small> : null}
              {!row.revoked_at ? (
                <button className="button button-quiet" disabled={busy} onClick={() => void revokeRole(row.id)} type="button">Role বাতিল</button>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}