import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentAdminAccess } from "@/lib/auth/require-permission";
import { signOutAdmin } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const result = await getCurrentAdminAccess();

  if (!result.authenticated) redirect("/admin/login");
  if (!result.access.permissions.includes("dashboard:read")) redirect("/admin/forbidden");

  return (
    <section className="container" style={{ paddingBlock: 48 }}>
      <div className="directory-heading">
        <div>
          <span className="section-kicker">SECURE ADMINISTRATION</span>
          <h1>অ্যাডমিন ড্যাশবোর্ড</h1>
          <p className="inner-lead">প্রতিটি ব্যবস্থাপনা কাজ সার্ভার-সাইড Role ও Permission দিয়ে নিয়ন্ত্রিত।</p>
        </div>
        <form action={signOutAdmin}>
          <button className="button button-quiet" type="submit">সাইন-আউট</button>
        </form>
      </div>
      <div className="data-disclaimer">
        <strong>সাইন-ইন: {result.access.email ?? "ইমেইল অনুপলব্ধ"}</strong>
        <span>Role: {result.access.roles.join(", ") || "কোনো Admin Role নেই"}</span>
      </div>
      <div className="shortcut-grid">
        {result.access.permissions.includes("roles:manage") ? (
          <article className="shortcut-card"><strong>Role Management</strong><small>অনুমোদিত কর্মীদের Role নিয়ন্ত্রণ</small></article>
        ) : null}
        {result.access.permissions.includes("timetable:write") ? (
          <article className="shortcut-card"><strong>Timetable Workspace</strong><small>সময়তালিকা যাচাই ও সম্পাদনা</small></article>
        ) : null}
        {result.access.permissions.includes("tracking:verify") ? (
          <article className="shortcut-card"><strong>Tracking Review</strong><small>লোকেশন পর্যবেক্ষণ যাচাই</small></article>
        ) : null}
        {result.access.permissions.includes("audit:read") ? (
          <article className="shortcut-card"><strong>Audit Logs</strong><small>সংবেদনশীল পরিবর্তনের রেকর্ড</small></article>
        ) : null}
      </div>
      <nav aria-label="Admin tools" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBlock: 24 }}>
        {result.access.permissions.includes("roles:manage") ? <Link className="button button-primary" href="/admin/roles">Role Management</Link> : null}
        {result.access.permissions.includes("timetable:write") ? <Link className="button button-quiet" href="/admin/timetable/stops">Train Stop Import</Link> : null}
        {result.access.permissions.includes("tracking:verify") ? <Link className="button button-quiet" href="/admin/tracking-reports">যাত্রী রিপোর্ট যাচাই</Link> : null}\n        {result.access.permissions.includes("audit:read") ? <Link className="button button-quiet" href="/admin/audit">Audit Logs</Link> : null}
        {result.access.permissions.includes("ads:manage") ? <Link className="button button-quiet" href="/admin/ads">বিজ্ঞাপন ব্যবস্থাপনা</Link> : null}
      </nav>
      <p className="inner-lead">এটি প্রথম নিরাপদ Admin shell। বাস্তব রেলওয়ে ডেটা প্রকাশ/সম্পাদনার মডিউল যাচাইকৃত ডেটা ও পৃথক API যুক্ত হওয়ার পর সক্রিয় হবে।</p>
    </section>
  );
}