import React from "react";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getRecentArticles, loadStore } from "@/lib/store";
import { ArticleCard } from "@/components/ArticleCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Law & Legislation",
  description:
    "Australian Commonwealth Acts, Migration Regulations 1994, Legislative Instruments, and legal news.",
};

export default async function LegislationPage() {
  const store = loadStore();
  const legalNews = (await getRecentArticles(120)).filter(
    (a) =>
      a.primaryCategorySlug === "law-legislation" ||
      a.secondaryCategories.includes("law-legislation")
  );

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Federal Register of Legislation &amp; Parliamentary Monitor
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Australian Law, Legislation &amp; Statutory Instruments
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--ink-secondary)]">
          Direct references to authoritative Commonwealth statutes, regulations, and tribunal
          legislation. Confirm active compilation dates directly on legislation.gov.au.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
        {store.legislation.map((leg) => (
          <a
            key={leg.registerId}
            href={leg.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between modern-card p-5 transition hover:border-[var(--accent-eucalyptus)]"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[var(--accent-eucalyptus)]">
                <span>
                  {leg.registerId} • {leg.legislationType}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
              <h2 className="editorial-headline mt-1.5 text-xl font-bold text-[var(--ink)] group-hover:text-[var(--accent-eucalyptus)]">
                {leg.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {leg.summary}
              </p>
            </div>
            <div className="mt-4 font-mono text-[11px] uppercase text-[var(--ink-muted)]">
              {leg.jurisdiction} • {leg.status.replace(/_/g, " ")}
            </div>
          </a>
        ))}
      </div>

      {legalNews.length > 0 && (
        <section className="space-y-4">
          <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-2xl font-bold text-[var(--ink)]">
            Law, Court &amp; Legislation Wire ({legalNews.length})
          </h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
            {legalNews.slice(0, 9).map((a) => (
              <ArticleCard key={a.id} article={a} variant="column" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
