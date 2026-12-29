import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/require-permission";
import TimetableStopImportClient from "@/components/admin/timetable-stop-import-client";

export const dynamic = "force-dynamic";

export default async function AdminTimetableStopsPage() {
  const access = await requirePermission("timetable:write");
  if (!access.ok) {
    if (access.response.status === 401) redirect("/admin/login");
    redirect("/admin/forbidden");
  }
  const publishAccess = await requirePermission("timetable:publish");

  return (
    <section className="container" style={{ paddingBlock: 48 }}>
      <span className="section-kicker">VERIFIED RAILWAY DATA</span>
      <h1>Train Timetable Stop Manager</h1>
      <p className="inner-lead">সরকারি সময়সূচি থেকে stop list CSV import, যাচাই এবং ধাপে ধাপে প্রকাশের workspace। Draft data কখনো public train page-এ দেখানো হয় না।</p>
      <div style={{ marginTop: 24 }}>
        <TimetableStopImportClient canPublish={publishAccess.ok} />
      </div>
    </section>
  );
}
