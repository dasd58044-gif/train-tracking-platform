import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live Train Tracking",
  description: "View verified live train positions and station-specific arrival estimates.",
  robots: { index: false, follow: true },
};

import TrackingClient from "@/components/tracking/tracking-client";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";

export const dynamic = "force-dynamic";

export default async function TrackingPage() {
  const ad = await getPublicAdPlacement("tracking_below_map");
  return (
    <section className="inner-page container">
      <span className="section-kicker">LIVE TRAIN TRACKING</span>
      <h1>স্টেশন অনুযায়ী ট্রেনের অবস্থান</h1>
      <p className="inner-lead">
        সান্তাহার বা নাটোরের মতো স্টেশন নির্বাচন করে কোন ট্রেন আসছে, সর্বশেষ অবস্থান এবং সম্ভব হলে আনুমানিক পৌঁছানোর সময় দেখুন।
      </p>
      <div style={{ marginTop: 28 }}>
        <TrackingClient />
      </div>
      <AdSlot placement={ad} />
      <p className="privacy-note">
        বর্তমানে কোনো অনুমোদিত GPS/TTMS feed সংযুক্ত না থাকলে এখানে লাইভ ট্রেন দেখাবে না। বাস্তব অবস্থান ও ETA প্রকাশের আগে উৎস যাচাই এবং রেলপথে map-matched distance প্রয়োজন।
      </p>
    </section>
  );
}