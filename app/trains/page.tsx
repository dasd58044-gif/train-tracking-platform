import Link from "next/link";

export default function TrainsPage() {
  return (
    <section className="inner-page container">
      <span className="section-kicker">ট্রেন অনুসন্ধান</span>
      <h1>আপনার ট্রেন খুঁজুন</h1>
      <p className="inner-lead">ট্রেনের নাম, নম্বর অথবা যাত্রার রুট দিয়ে অনুসন্ধানের সুবিধা তৈরি হচ্ছে।</p>
      <form action="/trains" method="get" className="inner-search-form">
        <label>
          <span>ট্রেনের নাম বা নম্বর</span>
          <input name="query" placeholder="যেমন: ট্রেনের নাম বা নম্বর" />
        </label>
        <button className="button button-primary" type="submit">খুঁজুন →</button>
      </form>
      <div className="empty-state">
        <div className="empty-icon">⌕</div>
        <h2>ট্রেনের তথ্য এখনো যুক্ত করা হয়নি</h2>
        <p>যাচাইকৃত ট্রেন তালিকা ও সময়সূচি Supabase database-এ যুক্ত হলে এখানে অনুসন্ধানের ফলাফল দেখা যাবে।</p>
        <Link href="/">হোমপেজে ফিরে যান</Link>
      </div>
    </section>
  );
}