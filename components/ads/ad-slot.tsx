"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import type { PublicAdPlacement } from "@/lib/ads/public";

type TcfData = {
  gdprApplies?: boolean;
  eventStatus?: string;
  vendor?: { consents?: Record<number, boolean> };
  purpose?: { consents?: Record<number, boolean> };
};

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
    __tcfapi?: (
      command: "addEventListener" | "removeEventListener",
      version: 2,
      callback: (data: TcfData & { listenerId?: number }, success: boolean) => void,
      listenerId?: number
    ) => void;
  }
}

export default function AdSlot({ placement }: { placement: PublicAdPlacement | null }) {
  const [adsConsent, setAdsConsent] = useState(false);

  useEffect(() => {
    if (!placement || placement.provider !== "adsense") return;
    if (typeof window.__tcfapi !== "function") {
      setAdsConsent(false);
      return;
    }

    let listenerId: number | undefined;
    const callback = (data: TcfData & { listenerId?: number }, success: boolean) => {
      if (!success || !data) {
        setAdsConsent(false);
        return;
      }
      listenerId = data.listenerId;
      if (data.gdprApplies === false) {
        setAdsConsent(true);
        return;
      }
      const purposes = data.purpose?.consents ?? {};
      const vendorConsent = data.vendor?.consents?.[755] === true;
      const requiredPurposes = [1, 2, 3, 4, 7, 9, 10];
      setAdsConsent(
        data.gdprApplies === true &&
        vendorConsent &&
        requiredPurposes.every((purpose) => purposes[purpose] === true)
      );
    };

    window.__tcfapi("addEventListener", 2, callback);
    return () => {
      if (listenerId !== undefined && typeof window.__tcfapi === "function") {
        window.__tcfapi("removeEventListener", 2, () => undefined, listenerId);
      }
    };
  }, [placement]);

  if (!placement) return null;

  if (placement.provider === "adsense") {
    if (!adsConsent || !placement.adsense_client || !placement.adsense_slot) return null;
    return (
      <aside className="ad-slot" aria-label="বিজ্ঞাপন">
        <span className="ad-label">বিজ্ঞাপন</span>
        <Script
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(placement.adsense_client)}`}
          onReady={() => {
            try {
              window.adsbygoogle = window.adsbygoogle || [];
              window.adsbygoogle.push({});
            } catch {
              // Ad blockers and empty inventory should not break the page.
            }
          }}
        />
        <ins
          className="adsbygoogle"
          style={{ display: "block", minHeight: 90 }}
          data-ad-client={placement.adsense_client}
          data-ad-slot={placement.adsense_slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  if (!placement.custom_image_url || !placement.custom_target_url || !placement.custom_alt_text) return null;
  return (
    <aside className="ad-slot" aria-label="স্পনসরকৃত বিজ্ঞাপন">
      <span className="ad-label">বিজ্ঞাপন · {placement.label}</span>
      <a
        className="custom-ad"
        href={placement.custom_target_url}
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
      >
        <img src={placement.custom_image_url} alt={placement.custom_alt_text} loading="lazy" />
        <span className="custom-ad-copy">
          {placement.custom_title ? <strong>{placement.custom_title}</strong> : null}
          {placement.custom_description ? <small>{placement.custom_description}</small> : null}
        </span>
      </a>
    </aside>
  );
}
