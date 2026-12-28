import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Railway Stations",
  description: "Explore published railway stations and station information.",
  robots: { index: false, follow: true },
};

import Link from "next/link";
import { getPublicSupabase } from "@/lib/supabase/server-public";

export const dynamic = "force-dynamic";
type SearchParams = Promise<{ q?: string }>;

export default async function StationsPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "" } = await searchParams;
  // Restrict search input to letters, numbers, spaces and hyphens before building PostgREST filters.
  const query = q.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 80);
  const supabase = getPublicSupabase();
  let stations: { id: string; station_code: string; name_en: string; name_bn: string; city: string | null }[] = [];
  let status: "connected" | "not-configured" | "query-error" = "not-configured";

  if (supabase) {
    const request = supabase.from("stations").select("id, station_code, name_en, name_bn, city")
      .eq("is_demo", true).order("name_en").limit(100);
    const result = query
      ? await request.or(`station_code.ilike.%${query}%,name_en.ilike.%${query}%,name_bn.ilike.%${query}%,city.ilike.%${query}%`)
      : await request;
    if (result.error) status = "query-error";
    else { stations = result.data ?? []; status = "connected"; }
  }

  return (
    <section className="directory-page container">
      <div className="directory-heading">
        <div><span className="section-kicker">STATION DIRECTORY</span><h1>স্টেশন ডিরেক্টরি</h1>
          <p className="inner-lead">স্টেশনের নাম, কোড বা শহর দিয়ে খুঁজুন। অবস্থান ও অন্যান্য তথ্য যাচাই না হওয়া পর্যন্ত প্রকাশ করা হবে না।</p></div>
        <div className="directory-count"><strong>{stations.length.toLocaleString("bn-BD")}</strong><span>ডেমো রেকর্ড</span></div>
      </div>
      <form action="/stations" method="get" className="directory-search">
        <label htmlFor="station-query">স্টেশনের নাম, কোড বা শহর</label>
        <div className="directory-search-row">
          <input id="station-query" name="q" defaultValue={query} placeholder="যেমন: ঢাকা, Rajshahi বা station code" />
          <button className="button button-primary" type="submit">অনুসন্ধান</button>
          {query ? <Link className="button button-quiet" href="/stations">মুছুন</Link> : null}
        </div>
      </form>
      <div className="data-disclaimer"><strong>ডেমো ডেটা</strong><span>এগুলো কেবল সংযোগ পরীক্ষার নমুনা; বাস্তব স্টেশন তালিকা বা অবস্থানের নিশ্চয়তা নয়।</span></div>
      {status === "not-configured" ? <div className="empty-state"><h2>Database configuration প্রয়োজন</h2><p>Vercel environment variables পাওয়া যায়নি। Supabase project settings যাচাই করুন।</p></div> : null}
      {status === "query-error" ? <div className="empty-state"><h2>Database query সম্পন্ন হয়নি</h2><p>Migration চালানো হয়েছে কি না এবং public demo read policy সক্রিয় কি না যাচাই করুন।</p></div> : null}
      {status === "connected" && stations.length === 0 ? <div className="empty-state"><h2>কোনো মিল পাওয়া যায়নি</h2><p>অন্য নাম বা কোড দিয়ে চেষ্টা করুন।</p></div> : null}
      {stations.length > 0 ? <div className="directory-grid">{stations.map((station) => (
        <article className="directory-card" key={station.id}>
          <div className="directory-card-top"><span className="directory-code">{station.station_code}</span><span className="demo-tag">DEMO</span></div>
          <h2>{station.name_bn}</h2><p>{station.name_en}{station.city ? ` · ${station.city}` : ""}</p>
          <span className="directory-card-note">পরীক্ষামূলক রেকর্ড · verified location নেই</span>
        </article>
      ))}</div> : null}
    </section>
  );
}
