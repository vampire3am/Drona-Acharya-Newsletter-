"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import type { StoredArticle, StoredPolicyChange } from "@/lib/store";
import type {
  OccupationReference,
  StateNominationReference,
  VisaReference,
} from "@/lib/catalog";
import { ArticleCard } from "./ArticleCard";

interface SearchResultsPayload {
  query: string;
  mode: string;
  semanticEmbeddingActive: boolean;
  results: {
    articles: StoredArticle[];
    policies: StoredPolicyChange[];
    visas: VisaReference[];
    states: StateNominationReference[];
    occupations: OccupationReference[];
    legislation: Array<{ registerId: string; title: string; summary: string; officialUrl: string }>;
  };
}

export function SearchClient() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [mode, setMode] = useState<"hybrid" | "keyword" | "semantic">("hybrid");
  const [dateRange, setDateRange] = useState("all");
  const [officialOnly, setOfficialOnly] = useState(false);
  const [migrationOnly, setMigrationOnly] = useState(false);
  const [breakingOnly, setBreakingOnly] = useState(false);
  const [stateFilter, setStateFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SearchResultsPayload | null>(null);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: query,
        mode,
        dateRange,
        officialOnly: String(officialOnly),
        migrationOnly: String(migrationOnly),
        breakingOnly: String(breakingOnly),
        state: stateFilter,
      });
      const res = await fetch(`/api/search?${params.toString()}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [breakingOnly, dateRange, migrationOnly, mode, officialOnly, query, stateFilter]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  return (
    <div className="space-y-8">
      <div className="modern-card p-5 sm:p-6">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Archive &amp; Semantic Index
        </span>
        <h1 className="editorial-display mt-1 text-3xl font-bold text-[var(--ink)]">
          Advanced Intelligence Search
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Hybrid keyword and vector search across Australian news, migration policies, visa
          subclasses, occupations, jurisdictions, and Commonwealth legislation.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Subclass 482, NSW nomination, Registered Nurse, RBA cash rate..."
              className="w-full border border-[var(--rule)] bg-[var(--paper)] py-2.5 pl-9 pr-4 text-sm text-[var(--ink)]"
            />
          </div>
          <button
            type="submit"
            className="bg-[var(--ink)] px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)]"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
            className="border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-[var(--ink)]"
          >
            <option value="hybrid">Hybrid Search</option>
            <option value="keyword">Keyword Only</option>
            <option value="semantic">Semantic (pgvector)</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-[var(--ink)]"
          >
            <option value="all">Any Time</option>
            <option value="today">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-[var(--ink)]"
          >
            <option value="all">All Jurisdictions</option>
            {["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={officialOnly}
              onChange={(e) => setOfficialOnly(e.target.checked)}
              className="accent-[var(--accent-eucalyptus)]"
            />
            Official Only
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={migrationOnly}
              onChange={(e) => setMigrationOnly(e.target.checked)}
              className="accent-[var(--accent-eucalyptus)]"
            />
            Migration Only
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={breakingOnly}
              onChange={(e) => setBreakingOnly(e.target.checked)}
              className="accent-[var(--accent-eucalyptus)]"
            />
            Breaking
          </label>
        </div>
      </div>

      {data && (
        <div className="space-y-8">
          {data.results.visas.length > 0 && (
            <section>
              <h2 className="editorial-headline mb-3 border-b border-[var(--rule)] pb-2 text-xl font-bold">
                Visa Subclasses ({data.results.visas.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {data.results.visas.map((v) => (
                  <Link
                    key={v.subclass}
                    href={`/visas/${encodeURIComponent(v.subclass)}`}
                    className="border-t border-[var(--rule)] pt-3 transition hover:border-[var(--accent-eucalyptus)]"
                  >
                    <div className="font-mono text-xs font-semibold text-[var(--accent-eucalyptus)]">
                      SUBCLASS {v.subclass}
                    </div>
                    <div className="editorial-headline mt-0.5 text-base font-bold text-[var(--ink)]">
                      {v.name}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                      {v.overview}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data.results.policies.length > 0 && (
            <section>
              <h2 className="editorial-headline mb-3 border-b border-[var(--rule)] pb-2 text-xl font-bold">
                Migration Policies ({data.results.policies.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {data.results.policies.map((p) => (
                  <Link
                    key={p.id}
                    href="/migration"
                    className="border-t border-[var(--rule)] pt-3 hover:border-[var(--accent-eucalyptus)]"
                  >
                    <div className="editorial-kicker text-[var(--accent-eucalyptus)]">
                      {p.legalStatus.replace(/_/g, " ")} • {p.officialSource}
                    </div>
                    <div className="editorial-headline mt-1 text-base font-bold text-[var(--ink)]">
                      {p.headline}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                      {p.newRule}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data.results.legislation.length > 0 && (
            <section>
              <h2 className="editorial-headline mb-3 border-b border-[var(--rule)] pb-2 text-xl font-bold">
                Legislation ({data.results.legislation.length})
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {data.results.legislation.map((l) => (
                  <a
                    key={l.registerId}
                    href={l.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between border-t border-[var(--rule)] pt-3 text-xs hover:text-[var(--accent-eucalyptus)]"
                  >
                    <div>
                      <div className="font-serif text-base font-bold text-[var(--ink)]">
                        {l.title}
                      </div>
                      <div className="mt-1 text-[var(--ink-secondary)]">{l.summary}</div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  </a>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="editorial-headline mb-4 border-b border-[var(--rule)] pb-2 text-xl font-bold">
              News Dispatches ({data.results.articles.length})
            </h2>
            {data.results.articles.length > 0 ? (
              <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                {data.results.articles.map((a) => (
                  <ArticleCard key={a.id} article={a} variant="column" />
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--ink-muted)]">
                No ingested articles matched these filters.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
