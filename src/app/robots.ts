import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/breaking",
          "/discover",
          "/migration",
          "/permanent-residency",
          "/visas",
          "/states",
          "/occupations",
          "/legislation",
          "/international",
          "/category/",
          "/sources",
        ],
        disallow: [
          "/admin",
          "/research",
          "/saved",
          "/notifications",
          "/settings",
          "/api/",
          "/auth/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
