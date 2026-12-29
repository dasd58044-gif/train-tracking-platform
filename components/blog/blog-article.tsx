import Image from "next/image";
import Link from "next/link";
import type { BlogArticle } from "@/lib/blog/articles";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date(value + "T00:00:00+06:00"));
}

export default function BlogArticleView({ article }: { article: BlogArticle }) {
  return (
    <article className="blog-article">
      <nav className="blog-breadcrumb" aria-label="ব্রেডক্রাম্ব">
        <Link href="/">হোম</Link><span aria-hidden="true">/</span><Link href="/blog">গাইড ও ব্লগ</Link><span aria-hidden="true">/</span><span>{article.category}</span>
      </nav>
      <header className="blog-article-header">
        <span className="blog-category">{article.category}</span>
        <h1>{article.title}</h1>
        <p className="blog-article-deck">{article.excerpt}</p>
        <div className="blog-byline">
          <span className="blog-author-mark" aria-hidden="true">ট</span>
          <span><strong>{article.author}</strong><small>প্রকাশ: {formatDate(article.publishedAt)} · হালনাগাদ: {formatDate(article.updatedAt)}</small></span>
          <span className="blog-reading-time">{article.readingTime} পড়তে</span>
        </div>
      </header>
      <figure className="blog-cover">
        <Image src={article.image} alt={article.imageAlt} width={1200} height={675} priority sizes="(max-width: 900px) 100vw, 1100px" />
        <figcaption>চিত্র: TrainBondhu-এর নিজস্ব সম্পাদিত ভিজ্যুয়াল। এটি কোনো নির্দিষ্ট ট্রেন বা স্টেশনের বাস্তব ছবি নয়।</figcaption>
      </figure>
      <div className="blog-article-layout">
        <aside className="blog-toc" aria-label="এই লেখায় যা থাকছে">
          <strong>এই লেখায় যা থাকছে</strong>
          <ol>{article.sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.heading}</a></li>)}</ol>
          <a className="blog-toc-top" href="#article-top">উপরে ফিরে যান ↑</a>
        </aside>
        <div className="blog-prose" id="article-top">
          <p className="blog-intro">{article.description}</p>
          <p>ট্রেনে ভ্রমণ পরিকল্পনা সহজ মনে হলেও সঠিক স্টেশন, সময়সূচি, টিকিট এবং যাত্রার দিনের প্রস্তুতি—প্রতিটি বিষয় গুরুত্বপূর্ণ। নিচের নির্দেশিকায় সরকারি উৎসের তথ্য ও ব্যবহারিক পরামর্শ আলাদা করে তুলে ধরা হয়েছে, যাতে প্রয়োজনের সময় দ্রুত সিদ্ধান্ত নিতে পারেন।</p>
          {article.sections.map((section) => (
            <section className="blog-content-section" id={section.id} key={section.id}>
              <h2>{section.heading}</h2>
              {section.illustration ? <figure className="blog-inline-figure"><Image src={section.illustration.src} alt={section.illustration.alt} width={1200} height={675} loading="lazy" /><figcaption>{section.illustration.caption}</figcaption></figure> : null}
              {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              {section.comparison ? <div className="blog-comparison-wrap"><table className="blog-comparison"><thead><tr>{section.comparison.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{section.comparison.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div> : null}
              {section.id === "ticket" ? <figure className="blog-inline-figure"><Image src="/blog/train-ticket-guide.svg" alt="সরকারি পোর্টালে টিকিট কেনার আগে যাত্রার তথ্য যাচাই করার চিত্র" width={1200} height={675} loading="lazy" /><figcaption>টিকিট কেনার আগে যাত্রার তারিখ, স্টেশন ও ট্রেনের তথ্য মিলিয়ে নিন।</figcaption></figure> : null}
              {section.bullets ? <ul>{section.bullets.map((item) => <li key={item}>{item}</li>)}</ul> : null}
              {section.callout ? <div className="blog-callout"><strong>গুরুত্বপূর্ণ সরকারি আপডেট</strong><p>{section.callout}</p><a href="https://railway.gov.bd/pages/notices/6b2cdbf1a3811bf3614dd9d1" target="_blank" rel="noopener noreferrer">বাংলাদেশ রেলওয়ের বিজ্ঞপ্তি দেখুন ↗</a></div> : null}
            </section>
          ))}
          <section className="blog-faq" id="faq">
            <h2>সাধারণ জিজ্ঞাসা</h2>
            {article.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
          </section>
          <section className="blog-sources" aria-labelledby="sources-title">
            <h2 id="sources-title">তথ্যসূত্র ও আরও পড়ুন</h2>
            <p>সময়-সংবেদনশীল তথ্য প্রকাশের আগে সরকারি উৎস যাচাই করা হয়েছে। নিয়ম পরিবর্তিত হতে পারে, তাই যাত্রার আগে মূল নোটিশ খুলে দেখুন।</p>
            <ol>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a><small>{source.note}</small></li>)}</ol>
          </section>
          <div className="blog-disclaimer"><strong>সম্পাদকীয় নোট:</strong> TrainBondhu বাংলাদেশ রেলওয়ের সরকারি ওয়েবসাইট নয় এবং টিকিট বিক্রি করে না। এই লেখা সাধারণ তথ্য ও পরিকল্পনায় সহায়তার জন্য; চূড়ান্ত সিদ্ধান্তে বাংলাদেশ রেলওয়ের সর্বশেষ নির্দেশনা অনুসরণ করুন। কোনো তথ্য ভুল বা পুরোনো মনে হলে আমাদের জানাতে পারেন।</div>
          <div className="blog-related">
            <h2>TrainBondhu-তে প্রয়োজনীয় তথ্য খুঁজুন</h2>
            <div><Link href="/trains">ট্রেন অনুসন্ধান <span>→</span></Link><Link href="/stations">স্টেশন ডিরেক্টরি <span>→</span></Link><Link href="/tracking">ট্র্যাকিং তথ্য <span>→</span></Link></div>
          </div>
        </div>
      </div>
    </article>
  );
}
