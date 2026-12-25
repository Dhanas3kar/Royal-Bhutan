import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const now = new Date();

  return [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: `${baseUrl}/history`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/charts`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
  ];
}
