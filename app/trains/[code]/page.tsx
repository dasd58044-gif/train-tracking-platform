import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicSupabase } from "@/lib/supabase/server-public";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";

export const metadata: Metadata = { title: "Train Details", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };
const fmt = (v: string | null) => v ? v.slice(0,5) : "—";

export default async function TrainDetailsPage({ params }: Props) {
  const { code } = await params;
  const safeCode = code.replace(/[^0-9A-Za-z-]/g, "").slice(0, 20);
  const db = getPublicSupabase();
  if (!db || !safeCode) notFound();
  const { data: train, error } = await db.from("trains")
    .select("id,train_code,name_en,name_bn,train_type,railway_region,source_reference,origin_station:stations!trains_origin_station_id_fkey(name_en,name_bn),destination_station:stations!trains_destination_station_id_fkey(name_en,name_bn),train_schedules(id,departure_time,arrival_time,operating_days,operating_days_status,effective_from,effective_to,schedule_stops(id,stop_sequence,arrival_time,departure_time,day_offset,stop_type,station:stations!schedule_stops_station_id_fkey(station_code,name_en,name_bn)))")
    .eq("train_code", safeCode).eq("is_published", true).eq("is_active", true).maybeSingle();
  if (error || !train) notFound();
  const ad = await getPublicAdPlacement("train_results_bottom");
  const schedules = (train.train_schedules ?? []).filter((s: any) => s.schedule_stops?.length);
  return <section className="directory-page container">
    <p className="privacy-note"><Link href="/trains">← ট্রেন অনুসন্ধানে ফিরুন</Link></p>
    <div className="directory-heading"><div><span className="section-kicker">TRAIN DETAILS</span><h1>{train.name_bn}</h1><p className="inner-lead">{train.name_en} · ট্রেন নম্বর {train.train_code}</p></div><div className="directory-count"><strong>{train.train_type}</strong><span>{train.railway_region === "east" ? "পূর্বাঞ্চল" : train.railway_region === "west" ? "পশ্চিমাঞ্চল" : "অঞ্চল যাচাইাধীন"}</span></div></div>
    <article className="directory-card">
      <h2>যাত্রাপথ</h2><p>{train.origin_station?.name_bn ?? "—"} → {train.destination_station?.name_bn ?? "—"}</p>
      <p className="directory-card-note">উৎস: {train.source_reference ?? "উৎসের বিস্তারিত যাচাইাধীন"}</p>
    </article>
    <h2 className="section-title-row">স্টপেজ ও সময়সূচি</h2>
    {schedules.length ? schedules.map((schedule: any) => <article className="directory-card" key={schedule.id}>
      <p>ছাড়ার সময় {fmt(schedule.departure_time)} · পৌঁছানোর সময় {fmt(schedule.arrival_time)}</p>
      <ol>{[...schedule.schedule_stops].sort((a,b)=>a.stop_sequence-b.stop_sequence).map((stop:any)=><li key={stop.id}>{stop.station?.name_bn ?? stop.station?.name_en ?? "স্টেশন"} · আগমন {fmt(stop.arrival_time)} · ছাড়ে {fmt(stop.departure_time)}{stop.day_offset ? " (পরের দিন)" : ""}</li>)}</ol>
    </article>) : <div className="empty-state"><h2>সম্পূর্ণ স্টপেজের তথ্য এখনো যাচাইাধীন</h2><p>ট্রেনটির পরিচয় ও যাত্রাপথের প্রাথমিক তথ্য আছে; সরকারি WTT থেকে প্রতিটি স্টেশনের ক্রম ও সময় যাচাই না হওয়া পর্যন্ত স্টপেজ প্রকাশ করা হচ্ছে না।</p></div>}
    <AdSlot placement={ad}/>
  </section>;
}
