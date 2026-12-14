import React from "react";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { INTERNATIONAL_COMPARISONS } from "@/lib/catalog";
import { getRecentArticles } from "@/lib/store";
import { ArticleCard } from "@/components/ArticleCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "International Affairs & Global Migration Comparison",
  description:
    "Evidence-based comparison of Australian migration pathways against Canada, New Zealand, United Kingdom, United States, Germany, and Ireland.",
};

export default async function InternationalPage() {
  const intlArticles = (await getRecentArticles(120)).filter(
    (a) =>
      a.primaryCategorySlug === "international-affairs" ||
      a.secondaryCategories.includes("international-affairs")
  );

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Official Government Sources Only
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          International Migration &amp; Global Policy Comparison
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Evidence-based structural comparison of Australia alongside Canada, New Zealand, the
          United Kingdom, the United States, Germany, and Ireland — linked directly to each
          country&apos;s official immigration department rather than subjective rankings.
        </p>
      </header>

      <div className="overflow-x-auto modern-card">
        <table className="w-full min-w-[900px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] bg-[var(--paper-subtle)]">
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">Country</th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">
                Skilled Migration
              </th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">
                Students &amp; Post-Study Work
              </th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">PR Pathways</th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">
                Structural Constraints
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {INTERNATIONAL_COMPARISONS.map((c) => (
              <tr
                key={c.countryCode}
                className={c.countryCode === "AU" ? "bg-[var(--accent-eucalyptus-soft)]/50" : ""}
              >
                <td className="px-4 py-4 align-top">
                  <div className="editorial-headline text-base font-bold text-[var(--ink)]">
                    {c.countryName}
                  </div>
                  <a
                    href={c.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[var(--accent-eucalyptus)] hover:underline"
                  >
                    {c.authorityName} <ArrowUpRight className="h-3 w-3" />
                  </a>
                </td>
                <td className="px-4 py-4 align-top text-[var(--ink-secondary)]">
                  {c.skilledMigrationSystem}
                </td>
                <td className="px-4 py-4 align-top text-[var(--ink-secondary)]">
                  <div>
                    <strong className="text-[var(--ink)]">Study:</strong> {c.studentPolicySummary}
                  </div>
                  <div className="mt-1">
                    <strong className="text-[var(--ink)]">Post-Study:</strong>{" "}
                    {c.postStudyWorkSummary}
                  </div>
                </td>
                <td className="px-4 py-4 align-top text-[var(--ink-secondary)]">
                  {c.prPathwaySummary}
                </td>
                <td className="px-4 py-4 align-top text-[var(--ink-muted)]">
                  {c.keyConstraints}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {intlArticles.length > 0 && (
        <section className="space-y-4">
          <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-2xl font-bold text-[var(--ink)]">
            International Affairs Wire ({intlArticles.length})
          </h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
            {intlArticles.slice(0, 9).map((a) => (
              <ArticleCard key={a.id} article={a} variant="column" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
