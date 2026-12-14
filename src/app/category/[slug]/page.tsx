import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_NAV_MODULES } from "@/lib/catalog";
import { getRecentArticles } from "@/lib/store";
import { ArticleCard } from "@/components/ArticleCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const mod = ALL_NAV_MODULES.find((m) => m.slug === slug);
  return {
    title: mod ? `${mod.name} — Australian News` : slug.replace(/-/g, " "),
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string; state?: string }>;
}) {
  const { slug } = await params;
  const { sub, state } = await searchParams;
  const mod = ALL_NAV_MODULES.find((m) => m.slug === slug);
  if (!mod) notFound();

  const all = await getRecentArticles(200);
  let articles = all.filter(
    (a) => a.primaryCategorySlug === slug || a.secondaryCategories.includes(slug)
  );

  if (sub) {
    const subLower = sub.replace(/-/g, " ").toLowerCase();
    articles = articles.filter((a) =>
      `${a.title} ${a.excerpt} ${a.shortSummary || ""}`.toLowerCase().includes(subLower)
    );
  }
  if (state) {
    articles = articles.filter((a) => a.relevantStates.includes(state.toUpperCase()));
  }

  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          {mod.group} • Australian Section
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          {mod.name}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Source-attributed Australian reporting and official announcements filed under{" "}
          <strong className="text-[var(--ink)]">{mod.name}</strong>.
        </p>

        {mod.subcategories && mod.subcategories.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--rule)] pt-4 font-mono text-[11px]">
            <Link
              href={`/category/${slug}`}
              className={`border px-2.5 py-1 uppercase ${
                !sub
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                  : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]"
              }`}
            >
              All {mod.name}
            </Link>
            {mod.subcategories.map((sc) => (
              <Link
                key={sc.slug}
                href={`/category/${slug}?sub=${sc.slug}`}
                className={`border px-2.5 py-1 uppercase ${
                  sub === sc.slug
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]"
                }`}
              >
                {sc.name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="text-[var(--ink-muted)]">Jurisdiction:</span>
          <Link
            href={`/category/${slug}${sub ? `?sub=${sub}` : ""}`}
            className={
              !state
                ? "font-semibold text-[var(--accent-eucalyptus)] underline"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }
          >
            National
          </Link>
          {["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"].map((st) => (
            <Link
              key={st}
              href={`/category/${slug}?${sub ? `sub=${sub}&` : ""}state=${st}`}
              className={
                state === st
                  ? "font-semibold text-[var(--accent-eucalyptus)] underline"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }
            >
              {st}
            </Link>
          ))}
        </div>
      </header>

      {articles.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} variant="column" />
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-[var(--rule)] bg-[var(--sheet)] p-8 text-center text-xs text-[var(--ink-muted)]">
          No ingested dispatches matched <strong className="text-[var(--ink)]">{mod.name}</strong>
          {sub ? ` (${sub})` : ""}
          {state ? ` in ${state}` : ""} yet. Browse{" "}
          <Link href="/discover" className="font-semibold text-[var(--accent-eucalyptus)] underline">
            Full Coverage
          </Link>{" "}
          or trigger a live sync in{" "}
          <Link href="/admin" className="font-semibold text-[var(--accent-eucalyptus)] underline">
            Administration
          </Link>
          .
        </div>
      )}
    </div>
  );
}
