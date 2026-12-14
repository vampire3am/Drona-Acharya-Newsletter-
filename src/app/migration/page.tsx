import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getRecentArticles, loadStore } from "@/lib/store";
import { PolicyDiffViewer } from "@/components/PolicyDiffViewer";
import { ArticleCard } from "@/components/ArticleCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Migration Intelligence Centre",
  description:
    "Dedicated Australian migration policy timeline, side-by-side rule diffs, Ministerial Directions, and live migration updates.",
};

export default async function MigrationCentrePage() {
  const store = loadStore();
  const articles = (await getRecentArticles(150)).filter((a) => a.isMigrationRelated);

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
              Priority Desk — Australian Migration Intelligence
            </span>
            <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
              Migration Intelligence Centre &amp; Policy Timeline
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
              Monitors Commonwealth immigration policy, Migration Act 1958 &amp; Regulations 1994
              amendments, Ministerial Directions, Skills in Demand 482, National Innovation 858,
              student visa settings, OMARA updates, and Administrative Review Tribunal (ART)
              developments. Proposed policy is never presented as enacted law.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/permanent-residency"
              className="bg-[var(--ink)] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--paper)]"
            >
              PR Comparator
            </Link>
            <Link
              href="/visas"
              className="border border-[var(--rule-strong)] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]"
            >
              Visa Database
            </Link>
            <Link
              href="/states"
              className="border border-[var(--rule-strong)] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]"
            >
              State Atlas
            </Link>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--rule)] pt-4 font-mono text-[11px]">
          {[
            { name: "Department of Home Affairs", url: "https://immi.homeaffairs.gov.au" },
            { name: "Federal Register of Legislation", url: "https://www.legislation.gov.au" },
            { name: "OMARA", url: "https://www.mara.gov.au" },
            { name: "Administrative Review Tribunal", url: "https://www.art.gov.au" },
            { name: "Jobs & Skills Australia", url: "https://www.jobsandskills.gov.au" },
          ].map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1 text-[var(--ink)] hover:border-[var(--accent-eucalyptus)] hover:text-[var(--accent-eucalyptus)]"
            >
              {link.name} <ArrowUpRight className="h-3 w-3" />
            </a>
          ))}
        </div>
      </header>

      <section>
        <div className="mb-4">
          <span className="editorial-kicker text-[var(--ink-muted)]">Legislative Diff Engine</span>
          <h2 className="editorial-headline text-2xl font-bold text-[var(--ink)]">
            Versioned Policy Change Tracker (Previous vs New Rule)
          </h2>
        </div>
        <PolicyDiffViewer policies={store.policyChanges} />
      </section>

      <section className="space-y-4">
        <div className="border-b border-[var(--rule)] pb-2">
          <h2 className="editorial-headline text-2xl font-bold text-[var(--ink)]">
            Live Australian Migration &amp; Visa Wire ({articles.length})
          </h2>
        </div>
        {articles.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 15).map((a) => (
              <ArticleCard key={a.id} article={a} variant="column" />
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-[var(--rule)] bg-[var(--sheet)] p-6 text-xs text-[var(--ink-muted)]">
            No migration-tagged RSS items in the current batch yet. Trigger a sync in Administration
            or check the primary Commonwealth sources above.
          </p>
        )}
      </section>
    </div>
  );
}
