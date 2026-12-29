import Link from "next/link";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";

const shortcuts = [
  { icon: "🚆", title: "ট্রেন খুঁজুন", detail: "নাম বা নম্বর দিয়ে", href: "/trains" },
  { icon: "📍", title: "স্টেশন খুঁজুন", detail: "স্টেশন ও বোর্ড", href: "/stations" },
  { icon: "🗺️", title: "লাইভ ট্র্যাকিং", detail: "অবস্থান ও আপডেট", href: "/tracking" }
];

const popularRoutes = [
  ["ঢাকা", "চট্টগ্রাম"],
  ["ঢাকা", "রাজশাহী"],
  ["ঢাকা", "সিলেট"],
  ["ঢাকা", "খুলনা"]
];

export default async function HomePage() {
  const homeAd = await getPublicAdPlacement("home_below_routes");
  return (
    <div className="home-shell">
      <section className="home-hero">
        <div className="container home-layout">
          <div className="welcome-copy">
            <span className="eyebrow"><span className="live-dot" /> বাংলাদেশ রেলযাত্রার সহকারী</span>
            <h1>ট্রেন খুঁজুন,<br /><em>নিশ্চিন্তে যাত্রা করুন।</em></h1>
            <p>ট্রেনের সময়সূচি, রুট ও স্টেশনের তথ্য—সবকিছু এক জায়গায়, সহজ বাংলায়।</p>
            <div className="welcome-points">
              <span>✓ সহজ অনুসন্ধান</span>
              <span>✓ মোবাইল-ফ্রেন্ডলি</span>
              <span>✓ তথ্যের স্বচ্ছতা</span>
            </div>
          </div>

          <div className="journey-box">
            <div className="journey-heading">
              <div>
                <span className="mini-label">আপনার যাত্রা পরিকল্পনা</span>
                <h2>কোথায় যাবেন?</h2>
              </div>
              <span className="journey-emoji" aria-hidden="true">🚆</span>
            </div>
            <form action="/trains" method="get" className="journey-form">
              <div className="station-fields">
                <label className="station-field">
                  <span className="field-icon origin-icon" />
                  <span className="field-content">
                    <small>যাত্রা শুরু</small>
                    <input name="from" placeholder="কোন স্টেশন থেকে?" autoComplete="off" />
                  </span>
                </label>
                <div className="station-connector"><span /></div>
                <label className="station-field">
                  <span className="field-icon destination-icon" />
                  <span className="field-content">
                    <small>গন্তব্য</small>
                    <input name="to" placeholder="কোথায় যাবেন?" autoComplete="off" />
                  </span>
                </label>
              </div>
              <label className="date-field">
                <span>যাত্রার তারিখ</span>
                <input name="date" type="date" />
              </label>
              <button className="search-button" type="submit"><span>ট্রেন খুঁজুন</span><b>→</b></button>
            </form>
            <p className="search-hint">শুরু ও গন্তব্য লিখে অনুসন্ধান করুন।</p>
          </div>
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

      <AdSlot placement={homeAd} />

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
