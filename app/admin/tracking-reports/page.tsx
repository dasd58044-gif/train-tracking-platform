import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/require-permission";
import TrackingReportReviewClient from "@/components/admin/tracking-report-review-client";

export const dynamic = "force-dynamic";

export default async function AdminTrackingReportsPage() {
  const access = await requirePermission("tracking:verify");
  if (!access.ok) {
    if (access.response.status === 401) redirect("/admin/login");
    redirect("/admin/forbidden");
  }

  return (
    <section className="container" style={{ paddingBlock: 48 }}>
      <span className="section-kicker">COMMUNITY DATA QUALITY</span>
      <h1>যাত্রীদের ট্রেন রিপোর্ট যাচাই</h1>
      <p className="inner-lead">রুট ও প্রকাশিত স্টপেজের সঙ্গে মিলে যাওয়া রিপোর্টই অনুমোদন করা যাবে। দুইজন স্বাধীন রিপোর্টারের সাম্প্রতিক মিল ছাড়া কোনো রিপোর্ট পাবলিক কমিউনিটি আপডেট হবে না।</p>
      <div style={{ marginTop: 24 }}>
        <TrackingReportReviewClient />
      </div>
    </section>
  );
}
