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
          {article.sections.map((section) => (
            <section className="blog-content-section" id={section.id} key={section.id}>
              <h2>{section.heading}</h2>
              {section.illustration ? <figure className="blog-inline-figure"><Image src={section.illustration.src} alt={section.illustration.alt} width={1200} height={675} loading="lazy" /><figcaption>{section.illustration.caption}</figcaption></figure> : null}
              {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              {section.comparison ? <div className="blog-comparison-wrap"><table className="blog-comparison"><thead><tr>{section.comparison.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{section.comparison.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div> : null}
              {section.bullets ? <ul>{section.bullets.map((item) => <li key={item}>{item}</li>)}</ul> : null}
              {section.callout ? <div className="blog-callout"><strong>{section.calloutTitle ?? "গুরুত্বপূর্ণ তথ্য"}</strong><p>{section.callout}</p>{section.calloutLink ? <a href={section.calloutLink.url} target="_blank" rel="noopener noreferrer">{section.calloutLink.label} ↗</a> : null}</div> : null}
            </section>
          ))}
          <section className="blog-faq" id="faq">
            <h2>সাধারণ জিজ্ঞাসা</h2>
            {article.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
          </section>
          <section className="blog-sources" aria-labelledby="sources-title">
            <h2 id="sources-title">তথ্যসূত্র ও আরও পড়ুন</h2>
            <p>এই লেখায় ব্যবহৃত তথ্য ও উৎস পাঠককে বিষয়টি বুঝতে সহায়তা করার জন্য দেওয়া হয়েছে। কোনো নিয়ম, সময়সূচি, ভাড়া, সেবা বা প্রাপ্যতা পরিবর্তিত হতে পারে। প্রকাশিত উৎসকে চূড়ান্ত ধরে না নিয়ে সংশ্লিষ্ট মূল সরকারি বা সেবাদাতার ওয়েবসাইটে সর্বশেষ তথ্য ও কার্যকর তারিখ যাচাই করুন।</p>
            <ol>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a><small>{source.note}</small></li>)}</ol>
          </section>
          <section className="blog-disclaimer" aria-labelledby="blog-disclaimer-title">
            <h2 id="blog-disclaimer-title">গুরুত্বপূর্ণ ঘোষণা ও তথ্য ব্যবহারের শর্ত</h2>
            <p><strong>TrainBondhu একটি স্বতন্ত্র তথ্যভিত্তিক প্ল্যাটফর্ম।</strong> এটি বাংলাদেশ রেলওয়ের সরকারি ওয়েবসাইট, অনুমোদিত প্রতিনিধি, টিকিট বিক্রয়কারী প্রতিষ্ঠান, আইনি পরামর্শদাতা বা ভ্রমণ-পরামর্শদাতা নয়। TrainBondhu নিজে সরকারি টিকিট বিক্রয় বা রেলওয়ের সেবা পরিচালনা করে না।</p>
            <p>এই ওয়েবসাইটের লেখা সাধারণ তথ্য, গবেষণা, বিষয় বোঝা এবং প্রাথমিক পরিকল্পনায় সহায়তার উদ্দেশ্যে প্রকাশিত। এগুলো কোনো চূড়ান্ত নির্দেশনা, ব্যক্তিগত/পেশাগত পরামর্শ, নিশ্চয়তা বা সিদ্ধান্ত গ্রহণের বিকল্প নয়। TrainBondhu কোনো সিদ্ধান্ত গ্রহণকারী কর্তৃপক্ষও নয়।</p>
            <h3>চূড়ান্ত সিদ্ধান্তের আগে পাঠকের করণীয়</h3>
            <ul>
              <li>সংশ্লিষ্ট সরকারি বা মূল সেবাদাতার ওয়েবসাইটে সর্বশেষ তথ্য যাচাই করুন।</li>
              <li>কার্যকর তারিখসহ সরকারি নোটিশ, টিকিটের শর্ত, ভাড়া, সময়সূচি ও প্রযোজ্য নিয়ম নিজে পড়ে নিন।</li>
              <li>প্রয়োজনে বাংলাদেশ রেলওয়ের স্টেশন কর্তৃপক্ষ বা দায়িত্বপ্রাপ্ত কর্মকর্তার কাছ থেকে সরাসরি নিশ্চিত হোন।</li>
              <li>তথ্য পুরোনো, অসম্পূর্ণ, পরস্পরবিরোধী বা যাচাই করা যাচ্ছে না—এমন হলে সেটির ভিত্তিতে চূড়ান্ত পদক্ষেপ নেবেন না।</li>
            </ul>
            <p>TrainBondhu-এর তথ্যের ভিত্তিতে বুকিং, ভ্রমণ, আর্থিক, প্রশাসনিক বা অন্য কোনো সিদ্ধান্ত নেওয়ার আগে নিজস্ব যাচাই করা পাঠকের দায়িত্ব। প্রকাশিত তথ্য সবসময় সম্পূর্ণ, নির্ভুল বা হালনাগাদ থাকবে—এমন নিশ্চয়তা TrainBondhu দেয় না। তথ্য ব্যবহারের ফলে পাঠকের নেওয়া সিদ্ধান্ত বা পদক্ষেপের ফলাফলের দায়িত্ব TrainBondhu গ্রহণ করে না; তবে প্রযোজ্য আইনে যে দায় বা দায়িত্ব বাদ দেওয়া যায় না, তা এই ঘোষণার মাধ্যমে বাদ দেওয়া হচ্ছে না।</p>
            <p>আমরা তথ্যের নির্ভুলতা, উৎস যাচাই, সময়মতো হালনাগাদ এবং ভুল সংশোধনের যথাসাধ্য চেষ্টা করি। কোনো ভুল বা পুরোনো তথ্য চোখে পড়লে আমাদের জানান।</p>
          </section>
          <div className="blog-related">
            <h2>TrainBondhu-তে প্রয়োজনীয় তথ্য খুঁজুন</h2>
            <div><Link href="/trains">ট্রেন অনুসন্ধান <span>→</span></Link><Link href="/stations">স্টেশন ডিরেক্টরি <span>→</span></Link><Link href="/tracking">ট্র্যাকিং তথ্য <span>→</span></Link></div>
          </div>
        </div>
      </div>
    </article>
  );
}
