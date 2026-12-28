export const dynamic = "force-dynamic";

export default function TrackingPage() {
  return (
    <section className="directory-page container">
      <div className="directory-heading">
        <div><span className="section-kicker">LIVE TRAIN TRACKING</span><h1>ট্রেনের লাইভ অবস্থান</h1>
          <p className="inner-lead">যাচাইকৃত লোকেশন ফিড যুক্ত হলে ট্রেনের অবস্থান, সর্বশেষ আপডেট এবং তথ্যের উৎস এখানে দেখা যাবে।</p></div>
        <span className="tracking-status"><i /> LIVE FEED NOT CONNECTED</span>
      </div>
      <div className="tracking-feature">
        <div className="tracking-map-placeholder" aria-hidden="true"><div className="map-grid" /><div className="map-route-line" />
          <span className="map-pin map-pin-one">ঢাকা</span><span className="map-pin map-pin-two">গন্তব্য</span><span className="map-center-label">MAP PREVIEW</span>
        </div>
        <div className="tracking-feature-copy"><span className="section-kicker">DATA INTEGRITY FIRST</span>
          <h2>অনুমান নয়, যাচাইকৃত অবস্থান</h2>
          <p>বর্তমানে কোনো অনুমোদিত লাইভ ট্র্যাকিং ফিড সংযুক্ত নেই। তাই মানচিত্রে কোনো কাল্পনিক ট্রেন বা অবস্থান দেখানো হচ্ছে না।</p>
          <ul><li>প্রতিটি অবস্থানের সঙ্গে উৎস ও আপডেটের সময়</li><li>পুরোনো তথ্য হলে স্পষ্ট stale status</li><li>যাত্রীর ব্যক্তিগত অবস্থান গোপন রাখা</li></ul>
        </div>
      </div>
      <div className="data-disclaimer"><strong>পরবর্তী ধাপ</strong><span>রেলওয়ের অনুমোদিত GPS/API বা যাচাইকৃত tracking source পাওয়া গেলে ingestion ও live update চালু করা হবে।</span></div>
    </section>
  );
}
