export default function SiteStructuredData() {
  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  let siteUrl: string | null = null;
  try {
    if (rawSiteUrl) {
      const parsed = new URL(rawSiteUrl);
      if (parsed.protocol === "https:") siteUrl = parsed.origin;
    }
  } catch {
    siteUrl = null;
  }

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "TrainBondhu",
    description: "Train schedules, station information, routes and journey guidance. Train-position information is shown only when an authorized, current source is available.",
    inLanguage: ["bn-BD", "en"],
    ...(siteUrl ? { url: siteUrl } : {}),
    potentialAction: siteUrl ? {
      "@type": "SearchAction",
      target: `${siteUrl}/trains?query={search_term_string}`,
      "query-input": "required name=search_term_string"
    } : undefined
  };

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "TrainBondhu",
    ...(siteUrl ? { url: siteUrl } : {}),
  };

  const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(website) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(organization) }} />
    </>
  );
}
