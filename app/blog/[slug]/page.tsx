import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogArticleView from "@/components/blog/blog-article";
import { articles, getArticle } from "@/lib/blog/articles";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://train-tracking-platform.vercel.app").replace(/\/$/, "");

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return { title: "লেখাটি পাওয়া যায়নি" };
  const canonical = `${siteUrl}/blog/${article.slug}`;
  return {
    title: article.title,
    description: article.description,
    keywords: article.keywords,
    authors: [{ name: article.author }],
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      siteName: "TrainBondhu",
      title: article.title,
      description: article.description,
      url: canonical,
      publishedTime: new Date(article.publishedAt).toISOString(),
      modifiedTime: new Date(article.updatedAt).toISOString(),
      authors: [article.author],
      images: [{ url: article.image, width: 1200, height: 675, alt: article.imageAlt }],
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.description, images: [article.image] },
  };
}

function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const url = `${siteUrl}/blog/${article.slug}`;
  const body = article.sections.map((section) => [section.heading, ...section.paragraphs, ...(section.bullets ?? [])].join("\n")).join("\n\n");
  const graph = [
    { "@context": "https://schema.org", "@type": "BlogPosting", headline: article.title, description: article.description, image: [`${siteUrl}${article.image}`], datePublished: article.publishedAt, dateModified: article.updatedAt, inLanguage: "bn-BD", author: { "@type": "Organization", name: article.author }, publisher: { "@type": "Organization", name: "TrainBondhu", url: siteUrl }, mainEntityOfPage: { "@type": "WebPage", "@id": url }, articleSection: article.category, keywords: article.keywords.join(", "), articleBody: body },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "হোম", item: siteUrl }, { "@type": "ListItem", position: 2, name: "গাইড ও ব্লগ", item: `${siteUrl}/blog` }, { "@type": "ListItem", position: 3, name: article.title, item: url }] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: article.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) }
  ];

  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graph) }} /><section className="blog-page container"><BlogArticleView article={article} /></section></>;
}
