import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { articles } from "@/lib/blog/articles";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://train-tracking-platform.vercel.app").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "ট্রেন ভ্রমণ গাইড ও রেলওয়ে তথ্য",
  description: "বাংলাদেশে ট্রেন ভ্রমণ, সময়সূচি, টিকিট, স্টেশন ও যাত্রার প্রস্তুতি নিয়ে যাচাইকৃত বাংলা গাইড পড়ুন।",
  alternates: { canonical: `${siteUrl}/blog` },
  openGraph: { type: "website", title: "TrainBondhu গাইড ও ব্লগ", description: "ট্রেনযাত্রার পরিকল্পনায় প্রয়োজনীয় বাংলা নির্দেশিকা।", url: `${siteUrl}/blog`, images: [`${siteUrl}/blog/train-journey.svg`] },
};

export default function BlogIndexPage() {
  return (
    <section className="blog-page container">
      <header className="blog-index-hero">
        <span className="section-kicker">TRAINBONDHU JOURNAL</span>
        <h1>ট্রেনযাত্রা হোক আরও <em>সহজ ও পরিকল্পিত</em></h1>
        <p>টিকিট, সময়সূচি, স্টেশন ও রেলভ্রমণের ব্যবহারিক বিষয় নিয়ে তথ্যভিত্তিক বাংলা গাইড। প্রয়োজনীয় তথ্যের সঙ্গে থাকবে সরকারি সূত্র, যাতে আপনি নিজেই তথ্য যাচাই করতে পারেন।</p>
        <div className="blog-index-art"><Image src="/blog/train-journey.svg" alt="সবুজ প্রান্তরের মধ্যে দিয়ে চলা ট্রেনের ভেক্টর চিত্র" width={1200} height={675} priority /></div>
      </header>
      <div className="blog-index-heading"><div><span className="section-kicker">LATEST GUIDES</span><h2>সাম্প্রতিক গাইড</h2></div><span>{articles.length.toLocaleString("bn-BD")}টি লেখা</span></div>
      <div className="blog-card-grid">
        {articles.map((article) => (
          <article className="blog-card" key={article.slug}>
            <Link className="blog-card-image" href={`/blog/${article.slug}`}><Image src={article.image} alt={article.imageAlt} width={720} height={405} sizes="(max-width: 700px) 100vw, 50vw" /></Link>
            <div className="blog-card-body"><span className="blog-category">{article.category}</span><h2><Link href={`/blog/${article.slug}`}>{article.title}</Link></h2><p>{article.excerpt}</p><div className="blog-card-meta"><span>{article.readingTime}</span><Link href={`/blog/${article.slug}`}>গাইডটি পড়ুন →</Link></div></div>
          </article>
        ))}
      </div>
      <section className="blog-trust-note"><strong>আমাদের সম্পাদকীয় নীতি</strong><p>যাত্রা-সংক্রান্ত পরিবর্তনশীল তথ্যের ক্ষেত্রে সরকারি উৎসকে অগ্রাধিকার দেওয়া হয়। তথ্য যাচাই করা না গেলে তা স্পষ্টভাবে উল্লেখ করা হয়; অনুমানকে নিশ্চিত তথ্য হিসেবে প্রকাশ করা হয় না।</p><a href="https://railway.gov.bd/" target="_blank" rel="noopener noreferrer">বাংলাদেশ রেলওয়ের সরকারি ওয়েবসাইট ↗</a></section>
    </section>
  );
}
