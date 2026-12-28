import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return [];

  let base: URL;
  try {
    base = new URL(raw);
    if (base.protocol !== "https:") return [];
  } catch {
    return [];
  }

  const now = new Date();
  return [
    { url: new URL("/", base).toString(), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: new URL("/trains", base).toString(), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: new URL("/stations", base).toString(), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: new URL("/tracking", base).toString(), lastModified: now, changeFrequency: "always", priority: 0.9 },
  ];
}
