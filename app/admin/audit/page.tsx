import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const access = await requirePermission("audit:read");
  if (!access.ok) {
    if (access.response.status === 401) redirect("/admin/login");
    redirect("/admin/forbidden");
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return <section className="container empty-state"><h1>Audit Logs</h1><p>Server-side secret key কনফিগার করা নেই।</p></section>;
  }

  const { data, error } = await admin.from("admin_audit_logs")
    .select("id,actor_id,action,target_table,target_id,metadata,created_at")
    .order("created_at", { ascending: false }).limit(100);

  return (
    <section className="container" style={{ paddingBlock: 48 }}>
      <span className="section-kicker">SECURITY & COMPLIANCE</span>
      <h1>Admin Audit Logs</h1>
      {error ? <p role="alert">Audit logs লোড করা যায়নি।</p> : null}
      {!error && (data ?? []).length === 0 ? <p>এখনো কোনো admin action রেকর্ড হয়নি।</p> : null}
      <div style={{ display: "grid", gap: 12 }}>
        {(data ?? []).map((event) => (
          <article className="shortcut-card" key={event.id} style={{ display: "grid", gap: 6 }}>
            <strong>{event.action}</strong>
            <small>{new Date(event.created_at).toLocaleString("bn-BD")}</small>
            <small>Actor: {event.actor_id ?? "Deleted account"}</small>
            <small>Target: {event.target_table ?? "—"} / {event.target_id ?? "—"}</small>
          </article>
        ))}
      </div>
    </section>
  );
}