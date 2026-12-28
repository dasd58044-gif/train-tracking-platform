import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Train Search",
  description: "Search published train services and verified schedules.",
  robots: { index: false, follow: true },
};

import Link from "next/link";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";
import { getPublicSupabase } from "@/lib/supabase/server-public";

export const dynamic = "force-dynamic";
type SearchParams = Promise<{ q?: string; from?: string; to?: string; date?: string }>;

export default async function TrainsPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", from = "", to = "", date = "" } = await searchParams;
  // Restrict user input before building PostgREST filters.
  const sanitize = (value: string) => value.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 80);
  const query = sanitize(q);
  const routeFrom = sanitize(from);
  const routeTo = sanitize(to);
  const routeSearchRequested = Boolean(routeFrom || routeTo || date);
  const supabase = getPublicSupabase();
  let trains: { id: string; train_code: string; name_en: string; name_bn: string }[] = [];
  let status: "connected" | "not-configured" | "query-error" = "not-configured";

  // Route/date search is intentionally not simulated until verified timetable data exists.
  if (supabase && !routeSearchRequested) {
    const request = supabase.from("trains").select("id, train_code, name_en, name_bn")
      .eq("is_demo", true).order("train_code").limit(50);
    const result = query
      ? await request.or(`train_code.ilike.%${query}%,name_en.ilike.%${query}%,name_bn.ilike.%${query}%`)
      : await request;
    if (result.error) status = "query-error";
    else { trains = result.data ?? []; status = "connected"; }
  }

  return (
    <section className="directory-page container">
      <div className="directory-heading">
        <div><span className="section-kicker">TRAIN DIRECTORY</span><h1>ট্রেন অনুসন্ধান</h1>
          <p className="inner-lead">নাম বা ট্রেন নম্বর দিয়ে অনুসন্ধান করুন। যাচাইকৃত তথ্য যুক্ত হলে পূর্ণ ট্রেন ডিরেক্টরি প্রকাশ করা হবে।</p></div>
        <div className="directory-count"><strong>{trains.length.toLocaleString("bn-BD")}</strong><span>ডেমো রেকর্ড</span></div>
      </div>
      {routeSearchRequested ? (
        <div className="empty-state">
          <h2>রুটভিত্তিক অনুসন্ধান এখনো চালু হয়নি</h2>
          <p>{routeFrom || "শুরুর স্টেশন"} → {routeTo || "গন্তব্য স্টেশন"}{date ? ` · ${date}` : ""}</p>
          <p>যাচাইকৃত রেলওয়ে সময়সূচি যুক্ত না হওয়া পর্যন্ত এই রুটের ট্রেন বা সময় অনুমান করে দেখানো হবে না।</p>
          <Link href="/trains">ট্রেন ডিরেক্টরিতে যান</Link>
        </div>
      ) : (
        <>
          <form action="/trains" method="get" className="directory-search">
            <label htmlFor="train-query">ট্রেনের নাম বা নম্বর</label>
            <div className="directory-search-row">
              <input id="train-query" name="q" defaultValue={query} placeholder="ট্রেনের নাম বা নম্বর লিখুন" />
              <button className="button button-primary" type="submit">অনুসন্ধান</button>
              {query ? <Link className="button button-quiet" href="/trains">মুছুন</Link> : null}
            </div>
          </form>
          <div className="data-disclaimer"><strong>ডেমো ডেটা</strong><span>নিচের রেকর্ডগুলো শুধু Database connectivity test-এর জন্য তৈরি। এগুলো বাস্তব বাংলাদেশ রেলওয়ের ট্রেন নয়।</span></div>
          {status === "not-configured" ? <div className="empty-state"><h2>Database configuration প্রয়োজন</h2><p>Vercel environment variables পাওয়া যায়নি। Supabase project settings যাচাই করুন।</p></div> : null}
          {status === "query-error" ? <div className="empty-state"><h2>Database query সম্পন্ন হয়নি</h2><p>Migration চালানো হয়েছে কি না এবং public demo read policy সক্রিয় কি না যাচাই করুন।</p></div> : null}
          {status === "connected" && trains.length === 0 ? <div className="empty-state"><h2>কোনো মিল পাওয়া যায়নি</h2><p>অন্য নাম বা নম্বর দিয়ে চেষ্টা করুন।</p></div> : null}
          {trains.length > 0 ? <div className="directory-grid">{trains.map((train) => (
            <article className="directory-card" key={train.id}>
              <div className="directory-card-top"><span className="directory-code">{train.train_code}</span><span className="demo-tag">DEMO</span></div>
              <h2>{train.name_bn}</h2><p>{train.name_en}</p>
              <span className="directory-card-note">পরীক্ষামূলক রেকর্ড · সময়সূচি সংযুক্ত নয়</span>
            </article>
          ))}</div> : null}
        </>
      )}
    </section>
  );
}
