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
      <p className="inner-lead">শুধু প্রকাশিত ও যাচাইকৃত স্টপেজের সঙ্গে মিলে যাওয়া রিপোর্ট পর্যালোচনা করা যাবে। একাধিক পৃথক রিপোর্ট-পরিচয় বাস্তবিক অর্থে আলাদা ব্যক্তি প্রমাণ করে না; তাই কোনো রিপোর্টকে স্বয়ংক্রিয়ভাবে সত্য বা লাইভ হিসেবে অনুমোদন করা হবে না। দায়িত্বপ্রাপ্ত পর্যালোচককে প্রমাণ ও প্রাসঙ্গিকতা যাচাই করতে হবে।</p>
      <div style={{ marginTop: 24 }}>
        <TrackingReportReviewClient />
      </div>
    </section>
  );
}
