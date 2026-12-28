export default function TrackingPage() {
  return (
    <section className="inner-page container">
      <span className="section-kicker">লাইভ ট্র্যাকিং</span>
      <h1>ট্রেনের অবস্থান জানুন</h1>
      <p className="inner-lead">নির্ভরযোগ্য উৎস থেকে অবস্থানের তথ্য পাওয়া গেলে উৎস ও সর্বশেষ আপডেটের সময়সহ দেখানো হবে।</p>
      <div className="tracking-panel">
        <div className="tracking-pulse" />
        <div>
          <span className="tracking-label">ট্র্যাকিং সিস্টেম</span>
          <h2>ডেটা উৎস সংযুক্তির অপেক্ষায়</h2>
          <p>এই মুহূর্তে কোনো যাচাইকৃত লাইভ ট্রেন লোকেশন ফিড সংযুক্ত নেই। তাই অনুমানভিত্তিক অবস্থান দেখানো হচ্ছে না।</p>
        </div>
        <span className="status-pill">এখনো চালু হয়নি</span>
      </div>
      <p className="privacy-note">যাত্রীর ব্যক্তিগত অবস্থান বা পরিচয় অনুমতি ছাড়া প্রকাশ করা হবে না।</p>
    </section>
  );
}