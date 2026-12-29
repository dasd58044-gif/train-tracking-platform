import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Railway Stations",
  description: "Search Bangladesh Railway stations.",
  robots: { index: false, follow: true },
};

import Link from "next/link";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";
import { getPublicSupabase } from "@/lib/supabase/server-public";

export const dynamic = "force-dynamic";
type SearchParams = Promise<{ q?: string }>;

type StationRecord = {
  id: string;
  station_code: string;
  name_en: string;
  name_bn: string;
  city: string | null;
  division: string | null;
  district: string | null;
  station_type: string;
};

function normalizeStationName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export default async function StationsPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "" } = await searchParams;
  const query = q.replace(/[^\p{L}\p{M}\p{N}\s-]/gu, "").trim().slice(0, 80);
  const supabase = getPublicSupabase();
  const [middleAd, ad] = await Promise.all([getPublicAdPlacement("content_middle"), getPublicAdPlacement("station_details_bottom")]);
  let stations: StationRecord[] = [];
  let status: "connected" | "not-configured" | "query-error" = "not-configured";

  if (supabase) {
    let request = supabase.from("stations")
      .select("id,station_code,name_en,name_bn,city,division,district,station_type")
      .eq("is_published", true).eq("is_active", true).order("name_en").limit(300);
    if (query) request = request.or(`station_code.ilike.%${query}%,name_en.ilike.%${query}%,name_bn.ilike.%${query}%,city.ilike.%${query}%`);
    const result = await request;
    if (result.error) status = "query-error";
    else { stations = (result.data ?? []) as StationRecord[]; status = "connected"; }
  }

  // Group exact bilingual name matches for a clearer directory, but keep every
  // station code independently addressable. Similar names are not auto-merged.
  const grouped = new Map<string, StationRecord[]>();
  for (const station of stations) {
    const key = `${normalizeStationName(station.name_en)}|${normalizeStationName(station.name_bn)}`;
    const existing = grouped.get(key) ?? [];
    existing.push(station);
    grouped.set(key, existing);
  }
  const stationGroups = Array.from(grouped.values());

  return (
    <section className="directory-page container">
      <div className="directory-heading">
        <div><span className="section-kicker">STATION DIRECTORY</span><h1>স্টেশন ডিরেক্টরি</h1>
          <p className="inner-lead">স্টেশনের নাম, কোড বা শহর দিয়ে খুঁজুন।</p></div>
        <div className="directory-count"><strong>{stations.length.toLocaleString("bn-BD")}</strong><span>প্রকাশিত রেকর্ড</span></div>
      </div>
      <form action="/stations" method="get" className="directory-search">
        <label htmlFor="station-query">স্টেশনের নাম, কোড বা শহর</label>
        <div className="directory-search-row">
          <input id="station-query" name="q" defaultValue={query} placeholder="যেমন: ঢাকা, Rajshahi বা station code" />
          <button className="button button-primary" type="submit">অনুসন্ধান</button>
          {query ? <Link className="button button-quiet" href="/stations">মুছুন</Link> : null}
        </div>
      </form>
      <AdSlot placement={middleAd} />
      {status === "not-configured" ? <div className="empty-state"><h2>ডেটাবেজ সংযোগ পাওয়া যায়নি</h2><p>Supabase project configuration যাচাই করুন।</p></div> : null}
      {status === "query-error" ? <div className="empty-state"><h2>স্টেশনের তথ্য লোড করা যায়নি</h2><p>Database read policy যাচাই প্রয়োজন।</p></div> : null}
      {status === "connected" && stations.length === 0 ? <div className="empty-state"><h2>কোনো স্টেশন পাওয়া যায়নি</h2><p>অন্য বানান বা নাম দিয়ে চেষ্টা করুন।</p></div> : null}
      {stationGroups.length > 0 ? <div className="directory-grid">{stationGroups.map((group) => {
        const station = group[0];
        const places = Array.from(new Set(group.map((item) => item.district ?? item.city).filter((value): value is string => Boolean(value))));
        return (
          <article className="directory-card" key={group.map((item) => item.id).join("-")}>
            <div className="directory-card-top"><span className="directory-card-note">স্টেশন কোড</span><span className="demo-tag">{group.length > 1 ? `${group.length}টি রেকর্ড` : "WTT 54"}</span></div>
            <h2>{station.name_bn}</h2>
            <p>{station.name_en}{places.length ? ` · ${places.join(" / ")}` : ""}</p>
            <div className="directory-search-row" aria-label="স্টেশনের কোড অনুযায়ী বিস্তারিত">
              {group.map((item) => <Link className="button button-quiet" key={item.id} href={`/stations/${encodeURIComponent(item.station_code)}`}>{item.station_code}</Link>)}
            </div>
            {group.length > 1 ? <p className="directory-card-note">একই নামের একাধিক আলাদা কোডের রেকর্ড। এগুলোকে একই স্টেশনের alias হিসেবে এখনো নিশ্চিত করা হয়নি। বিস্তারিত দেখতে নির্দিষ্ট কোড নির্বাচন করুন।</p> : null}
          </article>
        );
      })}</div> : null}
      <AdSlot placement={ad} />
      <p className="privacy-note">এই তালিকা বর্তমান আমদানিকৃত ও যাচাইকৃত স্টেশন রেকর্ড দেখায়; এটি বাংলাদেশের সম্পূর্ণ স্টেশন তালিকা নয়। একই নামের রেকর্ডগুলো কোড অনুযায়ী আলাদা রাখা হয়েছে, যাচাই ছাড়া একীভূত করা হয়নি।</p>
    </section>
  );
}
