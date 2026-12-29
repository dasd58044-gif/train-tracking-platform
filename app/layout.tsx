import type { Metadata } from "next";
import Link from "next/link";
import SiteStructuredData from "@/components/seo/site-structured-data";
import "./globals.css";

const DEFAULT_SITE_URL = "https://train-tracking-platform.vercel.app";

function getSiteBase() {
  try {
    const raw = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL;
    const url = new URL(raw);
    return url.protocol === "https:" ? url : new URL(DEFAULT_SITE_URL);
  } catch {
    return new URL(DEFAULT_SITE_URL);
  }
}

const siteBase = getSiteBase();

export const metadata: Metadata = {
  metadataBase: siteBase,
  title: { default: "TrainBondhu — Train Schedules & Tracking", template: "%s | TrainBondhu" },
  description: "বাংলাদেশের ট্রেনের সময়সূচি, স্টেশন, রুট, যাত্রা নির্দেশিকা ও রেলভ্রমণের তথ্য সহজে খুঁজুন।",
  applicationName: "TrainBondhu",
  category: "travel",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: { type: "website", siteName: "TrainBondhu", title: "TrainBondhu — বাংলাদেশের ট্রেন তথ্য", description: "ট্রেনের সময়সূচি, স্টেশন ও যাত্রা নির্দেশিকা।", locale: "bn_BD", url: siteBase.toString() },
  twitter: { card: "summary_large_image", title: "TrainBondhu — বাংলাদেশের ট্রেন তথ্য", description: "ট্রেনের সময়সূচি, স্টেশন ও যাত্রা নির্দেশিকা।" },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false, email: false, address: false }
};

const navItems = [
  { href: "/", label: "হোম" },
  { href: "/trains", label: "ট্রেন খুঁজুন" },
  { href: "/stations", label: "স্টেশন" },
  { href: "/tracking", label: "ট্র্যাকিং" },
  { href: "/blog", label: "গাইড ও ব্লগ" }
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn">
      <body>
        <SiteStructuredData />
        <header className="site-header">
          <div className="container header-inner">
            <Link className="brand" href="/" aria-label="TrainBondhu home">
              <span className="brand-mark">ট</span>
              <span><strong>TrainBondhu</strong><small>বাংলাদেশ রেল তথ্য</small></span>
            </Link>
            <nav className="main-nav" aria-label="প্রধান নেভিগেশন">
              {navItems.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
            </nav>
            <Link className="header-action" href="/trains">যাত্রা খুঁজুন <span aria-hidden="true">↗</span></Link>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <div><strong>TrainBondhu</strong><p>যাত্রার তথ্য সহজ হোক, নির্ভরযোগ্য হোক।</p><small>TrainBondhu বাংলাদেশ রেলওয়ের সরকারি ওয়েবসাইট বা অনুমোদিত প্রতিনিধি নয়।</small></div>
            <div className="footer-links"><nav aria-label="নীতিমালা ও তথ্য"><Link href="/about">আমাদের সম্পর্কে</Link> · <Link href="/terms">ব্যবহারের শর্ত</Link> · <Link href="/privacy">গোপনীয়তা</Link> · <Link href="/disclaimer">দায়-সীমা</Link> · <Link href="/editorial-policy">সম্পাদনা নীতি</Link> · <Link href="/corrections">সংশোধন</Link> · <Link href="/copyright">কপিরাইট</Link> · <Link href="/contact">যোগাযোগ</Link></nav><p><Link href="/blog">যাত্রা গাইড</Link> · তথ্যের চূড়ান্ত নিশ্চয়তার জন্য সরকারি উৎস দেখুন।</p></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
