import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Train Search",
  description: "Search Bangladesh Railway train services and published timetable information.",
  robots: { index: false, follow: true },
};

import Link from "next/link";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";
import { getPublicSupabase } from "@/lib/supabase/server-public";

export const dynamic = "force-dynamic";
type SearchParams = Promise<{ q?: string; from?: string; to?: string; date?: string }>;

const dayNames = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
function offDays(mask: number | null) {
  if (mask === null) return "সাপ্তাহিক বন্ধের তথ্য অজানা";
  const off = dayNames.filter((_, index) => (mask & (1 << index)) === 0);
  return off.length ? "বন্ধ: " + off.join(", ") : "প্রতিদিন";
}
function time(value?: string | null) {
  return value ? value.slice(0, 5) : "—";
}

export default async function TrainsPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", from = "", to = "", date = "" } = await searchParams;
  const sanitize = (value: string) => value.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 80);
  const query = sanitize(q);
  const routeFrom = sanitize(from);
  const routeTo = sanitize(to);
  const supabase = getPublicSupabase();
  const ad = await getPublicAdPlacement("train_results_bottom");
  let trains: any[] = [];
  let status: "connected" | "not-configured" | "query-error" = "not-configured";
  let routeMessage = "";

  if (supabase) {
    const result = await supabase.from("trains")
      .select("id,train_code,name_en,name_bn,train_type,railway_region,origin_station:stations!trains_origin_station_id_fkey(name_en,name_bn),destination_station:stations!trains_destination_station_id_fkey(name_en,name_bn),train_schedules(departure_time,arrival_time,operating_days,operating_days_status,effective_from)")
      .eq("is_published", true).eq("is_active", true).order("train_code").limit(300);
    if (result.error) status = "query-error";
    else {
      trains = result.data ?? [];
      status = "connected";
      if (query) {
        const needle = query.toLocaleLowerCase();
        trains = trains.filter((t: any) => [t.train_code,t.name_en,t.name_bn,t.origin_station?.name_en,t.origin_station?.name_bn,t.destination_station?.name_en,t.destination_station?.name_bn].some(v => String(v ?? "").toLocaleLowerCase().includes(needle)));
      }
      if (routeFrom || routeTo) {
        const fromNeedle = routeFrom.toLocaleLowerCase();
        const toNeedle = routeTo.toLocaleLowerCase();
        trains = trains.filter((t: any) =>
          (!fromNeedle || [t.origin_station?.name_en,t.origin_station?.name_bn].some(v => String(v ?? "").toLocaleLowerCase().includes(fromNeedle))) &&
          (!toNeedle || [t.destination_station?.name_en,t.destination_station?.name_bn].some(v => String(v ?? "").toLocaleLowerCase().includes(toNeedle)))
        );
        routeMessage = "এখনকার অনুসন্ধান শুরু ও শেষ স্টেশন মিলিয়ে দেখায়। মধ্যবর্তী স্টপেজ ও তারিখভিত্তিক চলাচল প্রকাশিত হবে কেবল সম্পূর্ণ সরকারি স্টপেজ ডেটা যাচাইয়ের পর।";
      }
    }
  }

  return (
    <section className="directory-page container">
      <div className="directory-heading">
        <div><span className="section-kicker">BANGLADESH RAILWAY</span><h1>ট্রেন অনুসন্ধান</h1>
          <p className="inner-lead">ট্রেনের নাম, নম্বর অথবা যাত্রার শুরু ও শেষ স্টেশন দিয়ে খুঁজুন।</p></div>
        <div className="directory-count"><strong>{trains.length.toLocaleString("bn-BD")}</strong><span>যাচাইকৃত ট্রেন রেকর্ড</span></div>
      </div>
      <form action="/trains" method="get" className="directory-search">
        <label htmlFor="train-query">ট্রেনের নাম বা নম্বর</label>
        <div className="directory-search-row">
          <input id="train-query" name="q" defaultValue={query} placeholder="যেমন: তিস্তা বা ৭০৭" />
          <input name="from" defaultValue={routeFrom} placeholder="শুরুর স্টেশন" aria-label="শুরুর স্টেশন" />
          <input name="to" defaultValue={routeTo} placeholder="গন্তব্য স্টেশন" aria-label="গন্তব্য স্টেশন" />
          <input name="date" type="date" defaultValue={date} aria-label="যাত্রার তারিখ" />
          <button className="button button-primary" type="submit">অনুসন্ধান</button>
          {(query || routeFrom || routeTo || date) ? <Link className="button button-quiet" href="/trains">মুছুন</Link> : null}
        </div>
      </form>
      {status === "not-configured" ? <div className="empty-state"><h2>ডেটাবেজ সংযোগ পাওয়া যায়নি</h2><p>Supabase public environment configuration যাচাই করুন।</p></div> : null}
      {status === "query-error" ? <div className="empty-state"><h2>ট্রেনের তথ্য লোড করা যায়নি</h2><p>ডেটাবেজের public read policy ও migration যাচাই প্রয়োজন।</p></div> : null}
      {routeMessage ? <p className="data-disclaimer"><strong>রুট অনুসন্ধান</strong><span>{routeMessage}</span></p> : null}
      {status === "connected" && trains.length === 0 ? <div className="empty-state"><h2>কোনো মিল পাওয়া যায়নি</h2><p>অন্য নাম, নম্বর বা স্টেশন দিয়ে চেষ্টা করুন।</p></div> : null}
      {trains.length > 0 ? <div className="directory-grid">{trains.map((train: any) => {
        const schedule = (train.train_schedules ?? []).find((item: any) => item.operating_days_status === "known" && item.is_published);
        return <article className="directory-card" key={train.id}>
          <div className="directory-card-top"><span className="directory-code">{train.train_code}</span><span className="demo-tag">WTT 54 · 2025</span></div>
          <h2><Link href={`/trains/${encodeURIComponent(train.train_code)}`}>{train.name_bn}</Link></h2><p>{train.name_en}</p>
          <p>{train.origin_station?.name_bn ?? "—"} → {train.destination_station?.name_bn ?? "—"}</p>
          {schedule ? <><div className="directory-card-note">ছাড়ে {time(schedule.departure_time)} · পৌঁছে {time(schedule.arrival_time)}</div><div className="directory-card-note">{offDays(schedule.operating_days ?? null)}</div></> : <div className="directory-card-note">সময়সূচি ও সাপ্তাহিক চলাচল যাচাইাধীন · বিস্তারিত দেখুন</div>}
          <Link className="button button-quiet" href={`/trains/${encodeURIComponent(train.train_code)}`}>ট্রেনের বিস্তারিত</Link>
        </article>;
      })}</div> : null}
      <AdSlot placement={ad} />
      <p className="privacy-note">ট্রেনের পরিচিতি ও প্রাথমিক রুট রেকর্ড দেখানো হচ্ছে। আগের ব্যাচের সময় ও সাপ্তাহিক চলাচলের তথ্য যাচাই না হওয়া পর্যন্ত সেগুলো প্রকাশ করা হচ্ছে না। এটি লাইভ ট্রেন অবস্থান নয়।</p>
    </section>
  );
}
