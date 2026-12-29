import Link from "next/link";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";
import { getPublicSupabase } from "@/lib/supabase/server-public";
import TrainQuickSearch from "@/components/trains/train-quick-search";

const shortcuts = [
  { icon: "🚆", title: "ট্রেন খুঁজুন", detail: "নাম বা নম্বর দিয়ে", href: "/trains" },
  { icon: "📍", title: "স্টেশন খুঁজুন", detail: "স্টেশন ও বোর্ড", href: "/stations" },
  { icon: "🗺️", title: "ট্রেনের অবস্থান", detail: "অনুমোদিত উৎসের আপডেট", href: "/tracking" }
];

const popularRoutes = [
  ["ঢাকা", "চট্টগ্রাম"],
  ["ঢাকা", "রাজশাহী"],
  ["ঢাকা", "সিলেট"],
  ["ঢাকা", "খুলনা"]
];

export default async function HomePage() {
  const [middleAd, bottomAd] = await Promise.all([getPublicAdPlacement("content_middle"), getPublicAdPlacement("home_below_routes")]);
  const db = getPublicSupabase();
  const { data: trainRows, error: trainError } = db ? await db.from("trains").select(`train_code,name_bn,name_en,origin_station:stations!trains_origin_station_id_fkey(name_bn),destination_station:stations!trains_destination_station_id_fkey(name_bn)`).eq("is_published", true).eq("is_active", true).order("name_bn").limit(500) : { data: [], error: null };
  if (trainError) console.error("homepage_train_lookup_failed", { code: trainError.code ?? null, message: trainError.message?.slice(0, 200) ?? null });
  const trainOptions = (trainRows ?? []).map((train) => ({ train_code: train.train_code, name_bn: train.name_bn, name_en: train.name_en, origin_name: train.origin_station?.[0]?.name_bn ?? "", destination_name: train.destination_station?.[0]?.name_bn ?? "" }));
  return (
    <div className="home-shell">
      <section className="home-hero home-hero-compact">
        <div className="container home-layout home-layout-compact">
          <div className="welcome-copy welcome-copy-compact">
            <span className="eyebrow"><span className="live-dot" /> বাংলাদেশ রেলযাত্রার সহকারী</span>
            <h1>ট্রেন খুঁজুন,<br /><em>পরিকল্পনা করে যাত্রা করুন।</em></h1>
            <p>শুধু ট্রেনের নাম বা নম্বর লিখুন। ট্রেনের রুট, স্টপেজ ও সময়সূচির বিস্তারিত এক জায়গায় দেখুন।</p>
            <div className="welcome-points">
              <span>✓ সহজ অনুসন্ধান</span>
              <span>✓ মোবাইল-ফ্রেন্ডলি</span>
              <span>✓ তথ্যের স্বচ্ছতা</span>
            </div>
          </div>

          <div className="journey-box journey-box-quick"><div className="journey-heading"><div><span className="mini-label">INSTANT TRAIN LOOKUP</span><h2>আপনার ট্রেনটি খুঁজুন</h2></div><span className="journey-emoji" aria-hidden="true">🚆</span></div><TrainQuickSearch trains={trainOptions} /><div className="quick-search-secondary"><Link href="/trains">অ্যাডভান্স সার্চ: স্টেশন ও তারিখ দিয়ে খুঁজুন →</Link></div></div>
        </div>
      </section>

      <section className="container quick-section">
        <div className="section-title-row">
          <div>
            <span className="mini-label">দ্রুত প্রবেশ</span>
            <h2>আপনি কী খুঁজছেন?</h2>
          </div>
          <span className="section-note">এক ট্যাপেই প্রয়োজনীয় পেজ</span>
        </div>
        <div className="shortcut-grid">
          {shortcuts.map((item) => (
            <Link className="shortcut-card" href={item.href} key={item.href}>
              <span className="shortcut-icon">{item.icon}</span>
              <span className="shortcut-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
              <span className="shortcut-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <AdSlot placement={middleAd} />

      <section className="container routes-section">
        <div className="section-title-row">
          <div>
            <span className="mini-label">জনপ্রিয় রুট</span>
            <h2>কোথায় যেতে চান?</h2>
          </div>
        </div>
        <div className="route-chips">
          {popularRoutes.map(([from, to]) => (
            <Link href={`/trains?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`} key={from + to}>
              <span>{from}</span><b>→</b><span>{to}</span>
            </Link>
          ))}
        </div>
      </section>

      <AdSlot placement={bottomAd} />

      <section className="container data-note">
        <span className="note-icon">i</span>
        <div>
          <strong>নির্ভরযোগ্য তথ্য, স্বচ্ছভাবে</strong>
          <p>বাংলাদেশ রেলওয়ের প্রকাশিত WTT No. 54 (১০ মার্চ ২০২৫) থেকে প্রাথমিক ট্রেন ও স্টেশন তথ্য যুক্ত করা হয়েছে। সব ট্রেন, মধ্যবর্তী স্টপেজ এবং পরবর্তী সংশোধনী ধাপে ধাপে যাচাই করে যুক্ত করা হচ্ছে। লাইভ লোকেশন ফিড এখনো সংযুক্ত হয়নি।</p>
        </div>
        <span className="note-tag">প্রাথমিক তথ্য যুক্ত হয়েছে</span>
      </section>
    </div>
  );
}
