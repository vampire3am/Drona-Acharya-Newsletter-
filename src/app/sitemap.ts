import type { MetadataRoute } from "next";
import {
  ALL_NAV_MODULES,
  OFFICIAL_STATE_PROGRAMS,
  OFFICIAL_VISA_CATALOG,
} from "@/lib/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const now = new Date();

  const staticRoutes = [
    "",
    "/breaking",
    "/discover",
    "/migration",
    "/permanent-residency",
    "/visas",
    "/states",
    "/occupations",
    "/legislation",
    "/international",
    "/sources",
    "/reports",
    "/assistant",
    "/search",
  ].map((p) => ({
    url: `${baseUrl}${p}`,
    lastModified: now,
    changeFrequency: "hourly" as const,
    priority: p === "" || p === "/migration" ? 1.0 : 0.8,
  }));

  const categoryRoutes = ALL_NAV_MODULES.filter((m) => m.href.startsWith("/category/")).map(
    (m) => ({
      url: `${baseUrl}${m.href}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.7,
    })
  );

  const visaRoutes = OFFICIAL_VISA_CATALOG.map((v) => ({
    url: `${baseUrl}/visas/${encodeURIComponent(v.subclass)}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const stateRoutes = OFFICIAL_STATE_PROGRAMS.map((s) => ({
    url: `${baseUrl}/states/${s.stateCode.toLowerCase()}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.85,
  }));

  return [...staticRoutes, ...categoryRoutes, ...visaRoutes, ...stateRoutes];
}
