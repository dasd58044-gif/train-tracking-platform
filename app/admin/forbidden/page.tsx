import Link from "next/link";

export default function AdminForbiddenPage() {
  return (
    <section className="container empty-state" style={{ marginBlock: 64 }}>
      <h1>অনুমতি নেই</h1>
      <p>আপনার অ্যাকাউন্টে এই Admin প্যানেল ব্যবহারের প্রয়োজনীয় Role নেই।</p>
      <Link href="/">হোমপেজে ফিরুন</Link>
    </section>
  );
}