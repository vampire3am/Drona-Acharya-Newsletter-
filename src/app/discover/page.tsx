import React from "react";
import type { Metadata } from "next";
import { getRecentArticles } from "@/lib/store";
import { ArticleCard } from "@/components/ArticleCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Discover & Full Coverage",
  description:
    "Multi-source Australian story clusters separating official government announcements from media reporting.",
};

export default async function DiscoverPage() {
  const articles = await getRecentArticles(120);
  const official = articles.filter((a) => a.isOfficialAnnouncement);
  const media = articles.filter((a) => !a.isOfficialAnnouncement);

  const clusterMap = new Map<string, typeof articles>();
  for (const a of articles) {
    const key = a.clusterKey || a.id;
    const list = clusterMap.get(key) ?? [];
    list.push(a);
    clusterMap.set(key, list);
  }
  const developingClusters = Array.from(clusterMap.values())
    .filter((g) => g.length > 1)
    .slice(0, 8);

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Multi-Source Story Desk
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Full Coverage &amp; Story Discovery
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--ink-secondary)]">
          Groups developing Australian stories across multiple perspectives and separates primary
          official government announcements from national media reporting.
        </p>
      </header>

      {developingClusters.length > 0 && (
        <section className="space-y-4">
          <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-2xl font-bold text-[var(--ink)]">
            Developing Stories (Grouped Coverage)
          </h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {developingClusters.map((group, idx) => (
              <div
                key={idx}
                className="border-t border-[var(--rule)] bg-[var(--sheet)] p-5"
              >
                <div className="editorial-kicker text-[var(--accent-eucalyptus)]">
                  {group.length} Perspectives •{" "}
                  {Array.from(new Set(group.map((g) => g.sourceName))).join(", ")}
                </div>
                <ul className="mt-3 divide-y divide-[var(--rule)] text-xs">
                  {group.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                      <a
                        href={item.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="editorial-headline text-sm font-bold text-[var(--ink)] hover:text-[var(--accent-eucalyptus)]"
                      >
                        {item.title}
                      </a>
                      <span className="ml-2 font-mono text-[10px] text-[var(--ink-muted)]">
                        {item.sourceName}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-2xl font-bold text-[var(--ink)]">
          Official Government &amp; Regulatory Releases ({official.length})
        </h2>
        {official.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
            {official.slice(0, 9).map((a) => (
              <ArticleCard key={a.id} article={a} variant="column" />
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">
            Official agency feeds (such as RBA releases) appear here upon scheduled sync.
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-2xl font-bold text-[var(--ink)]">
          Australian Media Reporting ({media.length})
        </h2>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
          {media.slice(0, 18).map((a) => (
            <ArticleCard key={a.id} article={a} variant="column" />
          ))}
        </div>
      </section>
    </div>
  );
}
