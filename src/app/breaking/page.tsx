import React from "react";
import type { Metadata } from "next";
import { getRecentArticles, loadStore } from "@/lib/store";
import { ArticleCard } from "@/components/ArticleCard";
import { formatAuDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Breaking News",
  description: "Latest Australian breaking news and high-priority official announcements.",
};

export default async function BreakingNewsPage() {
  const articles = await getRecentArticles(80);
  const breaking = articles.filter(
    (a) => a.isBreaking || a.importanceLevel === "critical" || a.importanceLevel === "high"
  );
  const display = breaking.length > 0 ? breaking : articles.slice(0, 24);
  const store = loadStore();

  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-alert)]">
          Australian Breaking Wire
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Latest Breaking &amp; High-Priority Dispatches
        </h1>
        <p suppressHydrationWarning className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
          Last verified sync:{" "}
          <strong className="text-[var(--ink)]">
            {store.lastSuccessfulSyncAt
              ? formatAuDateTime(store.lastSuccessfulSyncAt)
              : "Scheduled sync active"}
          </strong>
        </p>
      </header>

      {display.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
          {display.map((article) => (
            <ArticleCard key={article.id} article={article} variant="column" />
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--ink-muted)]">
          No articles ingested yet. Run a sync from Administration.
        </p>
      )}
    </div>
  );
}
