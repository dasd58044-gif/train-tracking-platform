import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicSupabase } from "@/lib/supabase/server-public";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";

export const metadata: Metadata = { title: "Station Details", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ code: string }> };

export default async function StationDetailsPage({ params }: Props) {
  const { code } = await params;
  const safeCode = code.replace(/[^0-9A-Za-z_-]/g, "").slice(0, 30);
  const db = getPublicSupabase();
  if (!db || !safeCode) notFound();
  const { data: station, error } = await db.from("stations")
    .select("id,station_code,name_en,name_bn,city,district,division,station_type,source_reference")
    .eq("station_code", safeCode).eq("is_published", true).eq("is_active", true).maybeSingle();
  if (error || !station) notFound();

  const [{ data: stops }, { data: terminalTrains }] = await Promise.all([
    db.from("schedule_stops")
      .select("id,stop_sequence,arrival_time,departure_time,train_schedule:train_schedules!inner(id,train:trains!inner(train_code,name_en,name_bn,train_type,is_published))")
      .eq("station_id", station.id).eq("is_published", true).eq("train_schedule.train.is_published", true).order("stop_sequence"),
    db.from("trains")
      .select("id,train_code,name_en,name_bn,train_type,origin_station_id,destination_station_id")
      .eq("is_published", true).eq("is_active", true)
      .or(`origin_station_id.eq.${station.id},destination_station_id.eq.${station.id}`)
      .order("train_code")
  ]);
  const [middleAd, ad] = await Promise.all([getPublicAdPlacement("content_middle"), getPublicAdPlacement("station_details_bottom")]);

  return <section className="directory-page container">
    <p className="privacy-note"><Link href="/stations">← স্টেশন তালিকায় ফিরুন</Link></p>
    <div className="directory-heading">
      <div><span className="section-kicker">STATION DETAILS</span><h1>{station.name_bn}</h1><p className="inner-lead">{station.name_en} · {station.station_code}</p></div>
      <div className="directory-count"><strong>{station.station_type}</strong><span>{station.district ?? station.city ?? "অবস্থান যাচাইাধীন"}</span></div>
    </div>
    <article className="directory-card">
      <h2>স্টেশন পরিচিতি</h2>
      <p>{station.district ?? station.city ?? "জেলা তথ্য যাচাইাধীন"} {station.division ? "· " + station.division : ""}</p>
      <p className="directory-card-note">{station.source_reference ?? "সরকারি স্টেশন কোড ও অবস্থানের যাচাই চলমান।"}</p>
    </article>
    <AdSlot placement={middleAd}/>
    <h2 className="section-title-row">এই স্টেশন থেকে যাত্রা শুরু বা শেষ হয় এমন ট্রেন</h2>
    {terminalTrains?.length ? <div className="directory-grid">{terminalTrains.map((train: any) =>
      <article className="directory-card" key={train.id}>
        <span className="directory-code">{train.train_code}</span>
        <h2><Link href={`/trains/${encodeURIComponent(train.train_code)}`}>{train.name_bn}</Link></h2>
        <p>{train.name_en}</p>
        <p className="directory-card-note">{train.train_type === "intercity" ? "আন্তঃনগর" : train.train_type === "commuter" ? "কমিউটার" : train.train_type === "mail" ? "মেইল" : "লোকাল"}</p>
      </article>
    )}</div> : <div className="empty-state"><h2>এই স্টেশনের টার্মিনাল ট্রেনের তথ্য নেই</h2><p>প্রকাশিত ডেটাবেজে এই স্টেশনকে শুরু বা শেষ স্টেশন হিসেবে পাওয়া যায়নি।</p></div>}
    <h2 className="section-title-row">এই স্টেশনে থামে এমন যাচাইকৃত ট্রেন</h2>
    {stops?.length ? <div className="directory-grid">{stops.map((row: any) =>
      <article className="directory-card" key={row.id}>
        <span className="directory-code">{row.train_schedule?.train?.train_code}</span>
        <h2>{row.train_schedule?.train?.name_bn}</h2>
        <p>{row.train_schedule?.train?.name_en}</p>
        <p className="directory-card-note">আগমন {row.arrival_time?.slice(0,5) ?? "—"} · ছাড়ে {row.departure_time?.slice(0,5) ?? "—"}</p>
      </article>
    )}</div> : <div className="empty-state"><h2>মধ্যবর্তী স্টপেজের তথ্য যাচাইাধীন</h2><p>শুরু/শেষ স্টেশন হিসেবে যুক্ত ট্রেনগুলো উপরে আছে। মধ্যবর্তী স্টপেজের পূর্ণ তালিকা সরকারি রুট ডেটা যাচাইয়ের পর প্রকাশ হবে।</p></div>}
    <AdSlot placement={ad}/>
  </section>;
}
