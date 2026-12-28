export default function StationsPage() {
  return (
    <section className="inner-page container">
      <span className="section-kicker">স্টেশন ডিরেক্টরি</span>
      <h1>স্টেশন খুঁজুন</h1>
      <p className="inner-lead">স্টেশনের নাম ও অবস্থান দিয়ে অনুসন্ধানের সুবিধা এখানে যুক্ত হবে।</p>
      <div className="empty-state">
        <div className="empty-icon">⌖</div>
        <h2>স্টেশন তালিকা প্রস্তুত হচ্ছে</h2>
        <p>যাচাইকৃত স্টেশন ডেটা database-এ যুক্ত হওয়ার পর তালিকা ও বিস্তারিত তথ্য প্রকাশ করা হবে।</p>
      </div>
    </section>
  );
}