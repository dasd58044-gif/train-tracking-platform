import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicSupabase } from "@/lib/supabase/server-public";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";
import PassengerTrainReport from "@/components/tracking/passenger-train-report";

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
  const communityReportsEnabled = process.env.COMMUNITY_REPORTS_ENABLED === "true";
  const [middleAd, ad] = await Promise.all([getPublicAdPlacement("content_middle"), getPublicAdPlacement("train_results_bottom")]);
  const { data: reportStations } = communityReportsEnabled
    ? await db.from("stations")
        .select("id,station_code,name_bn,name_en")
        .eq("is_published", true).eq("is_active", true)
        .order("name_bn").limit(250)
    : { data: [] };
  const schedules = train.train_schedules ?? [];
  const originName = train.origin_station?.[0]?.name_bn ?? "শুরুর স্টেশন";
  const destinationName = train.destination_station?.[0]?.name_bn ?? "গন্তব্য স্টেশন";
  const dayLabels = ["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"];
  return <main className="train-detail-page"><div className="container">
    <Link className="train-back-link" href="/trains">← সব ট্রেন</Link>
    <section className="train-detail-hero">
      <div className="train-detail-hero-copy">
        <span className="train-section-kicker">BANGLADESH RAILWAY · TRAIN PROFILE</span>
        <div className="train-title-line"><h1>{train.name_bn}</h1><span className="train-number-chip">{train.train_code}</span></div>
        <p>{train.name_en}</p>
        <div className="train-route-large"><span>{originName}</span><b>⟶</b><span>{destinationName}</span></div>
        <div className="train-detail-tags"><span>{train.train_type === "intercity" ? "আন্তঃনগর" : train.train_type === "commuter" ? "কমিউটার" : train.train_type === "mail" ? "মেইল" : "লোকাল"}</span><span>{train.railway_region === "east" ? "পূর্বাঞ্চল" : train.railway_region === "west" ? "পশ্চিমাঞ্চল" : "অঞ্চল যাচাইাধীন"}</span></div>
      </div>
      <div className="train-live-card"><span className="train-live-indicator"><i /> LIVE STATUS</span><strong>লাইভ অবস্থান সংযুক্ত নয়</strong><p>সরকারি GPS/TTMS feed এখনো সংযুক্ত নয়। কমিউনিটি রিপোর্ট ফিচার বর্তমানে বন্ধ; অনুমোদিত উৎস ছাড়া কোনো Live অবস্থান দেখানো হবে না।</p><small>তথ্যের উৎস: {train.source_reference ?? "যাচাইাধীন"}</small></div>
    </section>
    {communityReportsEnabled ? <PassengerTrainReport trainCode={train.train_code} stations={reportStations ?? []} /> : <p className="privacy-note">যাত্রীদের কমিউনিটি রিপোর্ট ফিচার বর্তমানে বন্ধ রাখা হয়েছে। গোপনীয়তা, সংরক্ষণকাল ও মানবীয় পর্যালোচনা ব্যবস্থা যাচাই না হওয়া পর্যন্ত রিপোর্ট গ্রহণ বা প্রকাশ করা হবে না।</p>}
    <AdSlot placement={middleAd}/>
    <section className="train-detail-content"><div className="train-detail-main">
      {schedules.length ? schedules.map((schedule: any) => {
        const stops = [...(schedule.schedule_stops ?? [])].sort((a: any,b: any) => a.stop_sequence-b.stop_sequence);
        const days = schedule.operating_days_status === "known" && schedule.operating_days !== null ? dayLabels.filter((_,i)=>(schedule.operating_days & (1<<i))!==0).join(" · ") : "চলাচলের দিন যাচাইাধীন";
        return <article className="train-schedule-card" key={schedule.id}>
          <div className="train-schedule-top"><div><span className="train-section-kicker">PUBLISHED TIMETABLE</span><h2>সময়সূচি ও স্টপেজ</h2></div><span className={schedule.operating_days_status === "known" ? "train-data-pill verified" : "train-data-pill pending"}>{schedule.operating_days_status === "known" ? "দিন যাচাইকৃত" : "তথ্য যাচাইাধীন"}</span></div>
          <div className="train-time-summary"><div><small>যাত্রা শুরু</small><strong>{fmt(schedule.departure_time)}</strong><b>{originName}</b></div><span className="train-time-arrow">→</span><div><small>গন্তব্যে পৌঁছায়</small><strong>{fmt(schedule.arrival_time)}</strong><b>{destinationName}</b></div></div>
          <div className="train-schedule-meta"><span>চলাচলের দিন</span><strong>{days}</strong><span>কার্যকর</span><strong>{schedule.effective_from}{schedule.effective_to ? " — "+schedule.effective_to : " থেকে"}</strong></div>
          <div className="train-route-heading"><h3>যাত্রাপথের স্টেশনসমূহ</h3><span>{stops.length ? `${stops.length}টি যাচাইকৃত স্টপেজ` : "পূর্ণ স্টপেজ তালিকা যোগ হয়নি"}</span></div>
          {stops.length ? <ol className="train-route-timeline">{stops.map((stop: any,index: number) => <li className="train-route-stop" key={stop.id}><span className={index===0?"route-stop-marker origin":index===stops.length-1?"route-stop-marker destination":"route-stop-marker"}/><div className="route-stop-info"><strong>{stop.station?.name_bn ?? stop.station?.[0]?.name_bn ?? stop.station?.name_en ?? stop.station?.[0]?.name_en ?? "স্টেশন"}</strong><small>স্টপেজ {stop.stop_sequence}{stop.day_offset ? " · পরের দিন" : ""}</small></div><div className="route-stop-times"><span>আগমন <b>{fmt(stop.arrival_time)}</b></span><span>প্রস্থান <b>{fmt(stop.departure_time)}</b></span></div></li>)}</ol> : <div className="train-route-incomplete"><strong>মধ্যবর্তী স্টেশনগুলোর যাচাইকৃত তালিকা এখনো যোগ হয়নি।</strong><p>এখানে অনুমান করে স্টেশনের নাম বা সময় দেখানো হচ্ছে না। সরকারি স্টপেজ তালিকা যাচাই হলে সম্পূর্ণ রুট এই অংশে দেখা যাবে।</p><div className="route-endpoints"><span>শুরু: <b>{originName}</b></span><span>গন্তব্য: <b>{destinationName}</b></span></div></div>}
        </article>;
      }) : <div className="train-route-incomplete"><strong>প্রকাশযোগ্য সময়সূচি এখনো যাচাই করা হয়নি।</strong><p>ট্রেনের পরিচিতি পাওয়া গেছে, কিন্তু পূর্ণ সময়সূচি নিশ্চিত না হওয়া পর্যন্ত ভুল তথ্য দেখানো হবে না।</p></div>}
      <AdSlot placement={ad}/>
    </div><aside className="train-detail-side"><article className="train-side-card"><span className="train-section-kicker">JOURNEY GUIDE</span><h2>যাত্রার আগে জেনে নিন</h2><ul><li>ট্রেনের নম্বর ও দিক মিলিয়ে নিন।</li><li>সাপ্তাহিক বন্ধের দিন যাচাই করুন।</li><li>স্টেশনে যাওয়ার আগে সর্বশেষ ঘোষণা নিশ্চিত করুন।</li></ul></article><article className="train-side-card train-source-card"><strong>তথ্যের স্বচ্ছতা</strong><p>প্রকাশিত ও যাচাইকৃত সময়সূচিই দেখানো হয়। লাইভ অবস্থান সংযুক্ত না থাকলে সেটি স্পষ্টভাবে জানানো হবে।</p></article></aside></section>
  </div></main>;
}
