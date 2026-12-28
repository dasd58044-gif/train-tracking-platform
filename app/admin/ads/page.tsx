import { redirect } from "next/navigation";
import Link from "next/link";
import AdManagementClient from "@/components/admin/ad-management-client";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function AdminAdsPage() {
  const auth = await requirePermission("ads:manage");
  if (!auth.ok) {
    if (auth.response.status === 401) redirect("/admin/login");
    redirect("/admin/forbidden");
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return <section className="container inner-page"><h1>বিজ্ঞাপন ব্যবস্থাপনা</h1><p>Server configuration is incomplete.</p></section>;
  }

  return (
    <section className="container inner-page">
      <div className="directory-heading">
        <div>
          <span className="section-kicker">MONETIZATION CONTROL</span>
          <h1>বিজ্ঞাপন ব্যবস্থাপনা</h1>
          <p className="inner-lead">কোন পেজে বিজ্ঞাপন থাকবে, কোন provider ব্যবহার হবে এবং কখন বিজ্ঞাপন চালু থাকবে—সব নিয়ন্ত্রণ করুন।</p>
        </div>
        <Link className="button button-quiet" href="/admin">ড্যাশবোর্ড</Link>
      </div>
      <AdManagementClient />
    </section>
  );
}
