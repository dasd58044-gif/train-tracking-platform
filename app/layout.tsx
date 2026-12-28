import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "RailBondhu — বাংলাদেশ ট্রেন তথ্য",
  description:
    "বাংলাদেশের ট্রেন, স্টেশন, রুট ও যাত্রার তথ্য খুঁজে পাওয়ার সহজ প্ল্যাটফর্ম।",
  applicationName: "RailBondhu"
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
        <header className="site-header">
          <div className="container header-inner">
            <Link className="brand" href="/" aria-label="RailBondhu home">
              <span className="brand-mark">র</span>
              <span>
                <strong>RailBondhu</strong>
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
              <strong>RailBondhu</strong>
              <p>যাত্রার তথ্য সহজ হোক, নির্ভরযোগ্য হোক।</p>
            </div>
            <span>তথ্যের নির্ভুলতা ও যাত্রীর গোপনীয়তা আমাদের অগ্রাধিকার।</span>
          </div>
        </footer>
      </body>
    </html>
  );
}