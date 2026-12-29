import type { Metadata } from "next";
import Link from "next/link";
import SiteStructuredData from "@/components/seo/site-structured-data";
import "./globals.css";

function getSiteBase() {
  try {
    const raw = process.env.NEXT_PUBLIC_SITE_URL;
    if (!raw) return undefined;
    const url = new URL(raw);
    return url.protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

const siteBase = getSiteBase();

export const metadata: Metadata = {
  metadataBase: siteBase,
  title: {
    default: "TrainBondhu — Train Schedules & Tracking",
    template: "%s | TrainBondhu"
  },
  description:
    "Find train schedules, railway stations, routes and verified live train information. সহজে ট্রেন ও স্টেশনের তথ্য খুঁজুন।",
  applicationName: "TrainBondhu",
  category: "travel",
  alternates: siteBase ? { canonical: "/" } : undefined,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  },
  openGraph: {
    type: "website",
    siteName: "TrainBondhu",
    title: "TrainBondhu — Train Schedules & Tracking",
    description: "Train schedules, stations, routes and verified train tracking.",
    locale: "bn_BD",
    url: siteBase?.toString()
  },
  twitter: {
    card: "summary_large_image",
    title: "TrainBondhu — Train Schedules & Tracking",
    description: "Train schedules, stations, routes and verified train tracking."
  },
  manifest: "/manifest.webmanifest",
  formatDetection: {
    telephone: false,
    email: false,
    address: false
  }
};

const navItems = [
  { href: "/", label: "হোম" },
  { href: "/trains", label: "ট্রেন খুঁজুন" },
  { href: "/stations", label: "স্টেশন" },
  { href: "/tracking", label: "লাইভ ট্র্যাকিং" }
];

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn">
      <body>
        <SiteStructuredData />
        <header className="site-header">
          <div className="container header-inner">
            <Link className="brand" href="/" aria-label="TrainBondhu home">
              <span className="brand-mark">ট</span>
              <span>
                <strong>TrainBondhu</strong>
                <small>বাংলাদেশ রেল তথ্য</small>
              </span>
            </Link>
            <nav className="main-nav" aria-label="প্রধান নেভিগেশন">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link className="header-action" href="/trains">
              যাত্রা খুঁজুন <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <div>
              <strong>TrainBondhu</strong>
              <p>যাত্রার তথ্য সহজ হোক, নির্ভরযোগ্য হোক।</p>
            </div>
            <span>তথ্যের নির্ভুলতা ও যাত্রীর গোপনীয়তা আমাদের অগ্রাধিকার। <Link href="/privacy">Privacy Policy</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
