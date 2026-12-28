import Link from "next/link";

const features = [
  {
    number: "01",
    title: "ট্রেন খুঁজুন",
    description: "ট্রেনের নাম বা নম্বর দিয়ে প্রয়োজনীয় তথ্য খুঁজে পাওয়ার পরিকল্পনা।",
    href: "/trains",
    link: "ট্রেন অনুসন্ধান"
  },
  {
    number: "02",
    title: "স্টেশন তথ্য",
    description: "স্টেশন, অবস্থান এবং সংশ্লিষ্ট যাত্রার তথ্য এক জায়গায়।",
    href: "/stations",
    link: "স্টেশন দেখুন"
  },
  {
    number: "03",
    title: "লাইভ ট্র্যাকিং",
    description: "যাচাইকৃত উৎস পাওয়া গেলে ট্রেনের অবস্থান ও তথ্য দেখানো হবে।",
    href: "/tracking",
    link: "ট্র্যাকিং সম্পর্কে"
  }
];

export default function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> বাংলাদেশ রেলযাত্রার ডিজিটাল সহকারী</div>
            <h1>আপনার পরবর্তী<br /><span>রেলযাত্রা</span> হোক সহজ।</h1>
            <p className="hero-description">
              ট্রেন, স্টেশন, রুট এবং যাত্রার প্রয়োজনীয় তথ্য খুঁজে পাওয়ার
              জন্য তৈরি হচ্ছে একটি সহজ ও নির্ভরযোগ্য প্ল্যাটফর্ম।
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/trains">ট্রেন খুঁজুন <span>→</span></Link>
              <Link className="button button-quiet" href="/stations">স্টেশন দেখুন</Link>
            </div>
            <div className="trust-note"><span>✓</span> যাচাই করা তথ্যকেই অগ্রাধিকার</div>
          </div>

          <div className="search-card">
            <div className="search-card-top">
              <div>
                <span className="card-kicker">আপনার যাত্রা</span>
                <h2>ট্রেন অনুসন্ধান</h2>
              </div>
              <span className="search-icon" aria-hidden="true">⌕</span>
            </div>
            <form action="/trains" method="get" className="journey-form">
              <label>
                <span>কোথা থেকে</span>
                <input name="from" placeholder="যাত্রা শুরুর স্টেশন" />
              </label>
              <div className="route-divider"><span>⇅</span></div>
              <label>
                <span>কোথায় যাবেন</span>
                <input name="to" placeholder="গন্তব্য স্টেশন" />
              </label>
              <label>
                <span>যাত্রার তারিখ</span>
                <input name="date" type="date" />
              </label>
              <button className="button button-primary search-submit" type="submit">অনুসন্ধান করুন <span>→</span></button>
            </form>
            <p className="form-footnote">অনুসন্ধান ফলাফল দেখাতে যাচাইকৃত রেল তথ্য সংযুক্ত করা হবে।</p>
          </div>
        </div>
        <div className="container hero-bottom">
          <span>পরিকল্পিত সেবা</span>
          <div className="hero-bottom-line" />
          <span>ওয়েব প্রথম · মোবাইল অ্যাপ পরে</span>
        </div>
      </section>

      <section className="container feature-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">এক জায়গায় প্রয়োজনীয় তথ্য</span>
            <h2>যাত্রার পরিকল্পনা হোক আরও গোছানো</h2>
          </div>
          <p>প্রথমে প্রয়োজনীয় ওয়েব অভিজ্ঞতা, এরপর ধাপে ধাপে আরও সেবা।</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <span className="feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <Link href={feature.href}>{feature.link} <span>↗</span></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="notice-section">
        <div className="container notice-inner">
          <div className="notice-symbol">i</div>
          <div>
            <strong>তথ্যের স্বচ্ছতা আমাদের অঙ্গীকার</strong>
            <p>এখনো কোনো অফিসিয়াল সময়সূচি বা লাইভ লোকেশন ফিড সংযুক্ত হয়নি। তথ্য যাচাই না হওয়া পর্যন্ত এখানে বাস্তব ট্রেনের অবস্থান বা সময় দেখানো হবে না।</p>
          </div>
          <span className="notice-status">প্রাথমিক নির্মাণপর্ব</span>
        </div>
      </section>
    </>
  );
}