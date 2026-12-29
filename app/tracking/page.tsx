import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ট্রেনের অবস্থান ও আপডেট",
  description: "অনুমোদিত ও হালনাগাদ উৎস পাওয়া গেলে ট্রেনের অবস্থান ও আনুমানিক আগমনের তথ্য দেখুন।",
  robots: { index: false, follow: true },
};

import TrackingClient from "@/components/tracking/tracking-client";
import AdSlot from "@/components/ads/ad-slot";
import { getPublicAdPlacement } from "@/lib/ads/public";

export const dynamic = "force-dynamic";

export default async function TrackingPage() {
  const [middleAd, ad] = await Promise.all([getPublicAdPlacement("content_middle"), getPublicAdPlacement("tracking_below_map")]);
  return (
    <section className="inner-page container">
      <span className="section-kicker">TRAIN POSITION STATUS</span>
      <h1>স্টেশন অনুযায়ী ট্রেনের অবস্থান</h1>
      <p className="inner-lead">
        স্টেশন নির্বাচন করে অনুমোদিত GPS/TTMS উৎসের হালনাগাদ তথ্য পাওয়া গেলে ট্রেনের অবস্থান দেখুন। কোনো অনুমোদিত feed সংযুক্ত না থাকলে লাইভ অবস্থান দেখানো হবে না। কমিউনিটি রিপোর্ট ফিচার বর্তমানে বন্ধ। পর্যাপ্ত যাচাইকৃত তথ্য ছাড়া ETA দেখানো হবে না।
      </p>
      <div style={{ marginTop: 28 }}>
        <TrackingClient />
      </div>
      <AdSlot placement={middleAd} />
      <AdSlot placement={ad} />
      <p className="privacy-note">
        GPS/TTMS feed না থাকলে শুধু দুই বা ততোধিক স্বাধীন রিপোর্টের সঙ্গে যাচাইকৃত রুটে মিলে যাওয়া কমিউনিটি আপডেট দেখানো হবে। ETA-এর জন্য অতিরিক্ত যাচাইকৃত রেল-দূরত্ব ও গতি প্রয়োজন।
      </p>
    </section>
  );
}