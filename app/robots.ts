import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://train-tracking-platform.vercel.app").replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: ["/", "/trains", "/stations", "/tracking", "/blog"], disallow: ["/admin", "/api", "/auth", "/_next"] }],
    sitemap: `${siteUrl}/sitemap.xml`
  };
}
