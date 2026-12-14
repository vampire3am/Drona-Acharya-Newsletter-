"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  MapPin,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type {
  StoredArticle,
  StoredPolicyChange,
  StoredReport,
  StoredSourceHealth,
} from "@/lib/store";
import type { StateNominationReference, DefaultBrandingSettings } from "@/lib/catalog";
import { ArticleCard } from "./ArticleCard";
import { formatAuDateTime, formatRelativeTime } from "@/lib/utils";

interface HomeDashboardProps {
  settings: DefaultBrandingSettings;
  articles: StoredArticle[];
  policies: StoredPolicyChange[];
  states: StateNominationReference[];
  latestBriefing: StoredReport | null;
  sourceHealth: Record<string, StoredSourceHealth>;
  enabledSourcesCount: number;
  lastSuccessfulSyncAt: string | null;
  databaseMode: string;
}

const LIVE_POLL_INTERVAL_MS = 60_000;

export function HomeDashboard({
  settings,
  articles: initialArticles,
  policies,
  states,
  latestBriefing,
  sourceHealth,
  enabledSourcesCount,
  lastSuccessfulSyncAt: initialLastSyncAt,
  databaseMode,
}: HomeDashboardProps) {
  const [liveArticles, setLiveArticles] = useState<StoredArticle[]>(initialArticles);
  const [liveSyncAt, setLiveSyncAt] = useState<string | null>(initialLastSyncAt);
  const [isRefreshingFeed, setIsRefreshingFeed] = useState(false);
  const [newStoriesCount, setNewStoriesCount] = useState(0);
  const [, setTimeTick] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [activeFeedTab, setActiveFeedTab] = useState<
    "all" | "migration" | "official" | "sports"
  >("all");

  const seenHashesRef = useRef<Set<string>>(
    new Set(initialArticles.map((a) => a.urlHash))
  );
  const lastPollAtRef = useRef<number>(Date.now());

  const pollLatestNews = useCallback(async (forceSync = false) => {
    setIsRefreshingFeed(true);
    try {
      const qs = forceSync ? "?limit=60&forceSync=true" : "?limit=60";
      const res = await fetch(`/api/news${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        articles?: StoredArticle[];
        lastSuccessfulSyncAt?: string | null;
      };
      lastPollAtRef.current = Date.now();
      if (Array.isArray(data.articles) && data.articles.length > 0) {
        let added = 0;
        for (const a of data.articles) {
          if (!seenHashesRef.current.has(a.urlHash)) {
            added += 1;
            seenHashesRef.current.add(a.urlHash);
          }
        }
        setLiveArticles(data.articles);
        if (added > 0) {
          setNewStoriesCount(added);
        }
      }
      if (data.lastSuccessfulSyncAt) {
        setLiveSyncAt(data.lastSuccessfulSyncAt);
      }
    } catch {
      // Silent retry on next polling cycle
    } finally {
      setIsRefreshingFeed(false);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeTick((t) => t + 1);
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void pollLatestNews(false);
      }
    }, LIVE_POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastPollAtRef.current >= LIVE_POLL_INTERVAL_MS
      ) {
        void pollLatestNews(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [pollLatestNews]);

  useEffect(() => {
    if (newStoriesCount <= 0) return;
    const timer = setTimeout(() => setNewStoriesCount(0), 15_000);
    return () => clearTimeout(timer);
  }, [newStoriesCount]);

  const articles = liveArticles;

  const migrationArticles = articles.filter((a) => a.isMigrationRelated);
  const officialArticles = articles.filter((a) => a.isOfficialAnnouncement);
  const sportsArticles = articles.filter((a) => a.primaryCategorySlug === "sports");

  const filteredArticles =
    activeFeedTab === "migration"
      ? migrationArticles
      : activeFeedTab === "official"
        ? officialArticles
        : activeFeedTab === "sports"
          ? sportsArticles
          : articles;

  const leadArticle = articles[0] ?? null;
  const gridArticles =
    activeFeedTab === "all"
      ? filteredArticles.slice(1, 13)
      : filteredArticles.slice(0, 12);

  const healthyCount = Object.values(sourceHealth).filter(
    (h) => h.status === "healthy"
  ).length;

  const todayLabel = useMemo(() => {
    return new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/Sydney",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  }, []);

  const handleGenerateBriefing = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportType: "morning_briefing" }),
      });
      if (res.ok) {
        setSyncMessage("Fresh morning briefing ready. Updating...");
        window.location.reload();
      } else {
        setSyncMessage("Unable to compile briefing right now.");
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Calm, Elegant Page Intro */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p suppressHydrationWarning className="text-xs font-medium text-[var(--ink-muted)]">
            Australia Edition · {todayLabel}
          </p>
          <h1 className="editorial-display mt-1 text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
            Today&apos;s Briefing
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {newStoriesCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-eucalyptus-soft)] px-3 py-1.5 font-semibold text-[var(--accent-eucalyptus)]">
              +{newStoriesCount} new {newStoriesCount === 1 ? "story" : "stories"}
            </span>
          )}
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--rule)] bg-[var(--sheet)] px-3 py-1.5 text-[var(--ink-secondary)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-eucalyptus)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent-eucalyptus)]" />
            </span>
            <span suppressHydrationWarning>
              Live ·{" "}
              {liveSyncAt
                ? `Updated ${formatRelativeTime(liveSyncAt)}`
                : "Auto-updating"}
            </span>
            <button
              type="button"
              onClick={() => void pollLatestNews(true)}
              disabled={isRefreshingFeed}
              title="Check for breaking stories now"
              aria-label="Check for breaking stories now"
              className="ml-0.5 inline-flex items-center text-[var(--ink-muted)] transition hover:text-[var(--ink)] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshingFeed ? "animate-spin" : ""}`}
              />
            </button>
          </span>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--rule)] bg-[var(--sheet)] px-3.5 py-1.5 font-medium text-[var(--ink)] transition hover:border-[var(--rule-strong)]"
          >
            Full coverage
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Hero Spotlight: Featured Story (7 cols) + AI Briefing & Migration Desk (5 cols) */}
      <section className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {leadArticle ? (
            <ArticleCard article={leadArticle} variant="lead" />
          ) : (
            <div className="modern-card flex h-full flex-col items-center justify-center p-10 text-center">
              <h2 className="editorial-headline text-xl font-semibold text-[var(--ink)]">
                Ready for live Australian news
              </h2>
              <p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">
                {settings.appName} never displays fictional stories. Run a live sync in
                Administration to populate feeds from ABC News, SBS, Guardian Australia, and RBA.
              </p>
            </div>
          )}
        </div>

        {/* Right Intelligence Column */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* AI Morning Briefing */}
          {settings.homepageModules.showAiBriefing && (
            <div className="modern-card p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-eucalyptus-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-eucalyptus)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Daily AI Briefing
                </span>
                <button
                  type="button"
                  onClick={handleGenerateBriefing}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--paper-subtle)] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? "Compiling..." : "Refresh"}
                </button>
              </div>

              {syncMessage && (
                <p className="mt-2 text-xs font-medium text-[var(--accent-eucalyptus)]">
                  {syncMessage}
                </p>
              )}

              {latestBriefing ? (
                <div className="mt-3">
                  <p className="line-clamp-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {latestBriefing.executiveSummary}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span suppressHydrationWarning className="text-[var(--ink-muted)]">
                      {formatAuDateTime(latestBriefing.generatedAt)}
                    </span>
                    <Link
                      href="/reports"
                      className="font-semibold text-[var(--accent-eucalyptus)] hover:underline"
                    >
                      Read briefing →
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Synthesise today&apos;s top Australian policy, economic, and migration
                    developments with official source citations.
                  </p>
                  <Link
                    href="/reports"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-eucalyptus)] hover:underline"
                  >
                    Open Intelligence Reports <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Migration Policy Spotlight */}
          {settings.homepageModules.showMigrationCentre && (
            <div className="modern-card flex-1 p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[var(--accent-eucalyptus)]" />
                  <h2 className="editorial-headline text-lg font-semibold text-[var(--ink)]">
                    Migration Policy Monitor
                  </h2>
                </div>
                <Link
                  href="/migration"
                  className="text-xs font-semibold text-[var(--accent-eucalyptus)] hover:underline"
                >
                  Timeline →
                </Link>
              </div>

              <div className="mt-4 divide-y divide-[var(--rule)]">
                {policies.slice(0, 3).map((pol) => (
                  <Link
                    key={pol.id}
                    href="/migration"
                    className="group block py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2 py-0.5 font-semibold capitalize text-[var(--accent-eucalyptus)]">
                        {pol.legalStatus.replace(/_/g, " ")}
                      </span>
                      <span className="text-[var(--ink-muted)]">Eff. {pol.effectiveDate}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent-eucalyptus)]">
                      {pol.headline}
                    </h3>
                  </Link>
                ))}
              </div>

              {/* Quick Tool Pills */}
              <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--rule)] pt-4 text-xs">
                {[
                  { label: "PR Comparator", href: "/permanent-residency" },
                  { label: "24 Visa Subclasses", href: "/visas" },
                  { label: "8 State Programs", href: "/states" },
                  { label: "ANZSCO & CSOL", href: "/occupations" },
                ].map((q) => (
                  <Link
                    key={q.href}
                    href={q.href}
                    className="rounded-full bg-[var(--paper-subtle)] px-3 py-1 font-medium text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                  >
                    {q.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Curated News Feed with Clean Scrollable Pill Filters */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="editorial-headline text-2xl font-semibold text-[var(--ink)]">
            Latest Australian Coverage
          </h2>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: `All Australia`, count: articles.length },
              { id: "migration", label: `Migration & PR`, count: migrationArticles.length },
              { id: "official", label: `Official Gov`, count: officialArticles.length },
              { id: "sports", label: `Sports`, count: sportsArticles.length },
            ].map((tab) => {
              const active = activeFeedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeedTab(tab.id as typeof activeFeedTab)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[var(--ink)] text-[var(--paper)]"
                      : "border border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={active ? "opacity-75" : "text-[var(--ink-muted)]"}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {gridArticles.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gridArticles.map((article) => (
              <ArticleCard key={article.id} article={article} variant="column" />
            ))}
          </div>
        ) : (
          <div className="modern-card p-10 text-center">
            <p className="text-sm text-[var(--ink-muted)]">
              No dispatches currently filed under this filter. Switch to{" "}
              <button
                type="button"
                onClick={() => setActiveFeedTab("all")}
                className="font-semibold text-[var(--accent-eucalyptus)] underline"
              >
                All Australia
              </button>{" "}
              or trigger a fresh sync in Administration.
            </p>
          </div>
        )}
      </section>

      {/* State Nomination & Official Commonwealth Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {settings.homepageModules.showStateNomination && (
          <div className="modern-card p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--accent-eucalyptus)]" />
                <h2 className="editorial-headline text-lg font-semibold text-[var(--ink)]">
                  State &amp; Territory Nomination
                </h2>
              </div>
              <Link
                href="/states"
                className="text-xs font-semibold text-[var(--accent-eucalyptus)] hover:underline"
              >
                Interactive Map →
              </Link>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Explore Subclass 190 &amp; 491 criteria, ROI frameworks, and onshore/offshore rules.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {states.map((st) => (
                <Link
                  key={st.stateCode}
                  href={`/states/${st.stateCode.toLowerCase()}`}
                  className="group rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-3 transition hover:border-[var(--accent-eucalyptus)] hover:bg-[var(--sheet)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[var(--ink)] group-hover:text-[var(--accent-eucalyptus)]">
                      {st.stateCode}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)] group-hover:text-[var(--accent-eucalyptus)]" />
                  </div>
                  <div className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                    {st.stateName}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="modern-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2 className="editorial-headline text-lg font-semibold text-[var(--ink)]">
              Official Commonwealth Portals
            </h2>
            <ul className="mt-3 divide-y divide-[var(--rule)] text-xs">
              {[
                {
                  label: "RBA Cash Rate & Monetary Policy",
                  agency: "Reserve Bank of Australia",
                  url: "https://www.rba.gov.au/statistics/cash-rate/",
                },
                {
                  label: "ABS CPI, Jobs & Overseas Migration",
                  agency: "Australian Bureau of Statistics",
                  url: "https://www.abs.gov.au",
                },
                {
                  label: "SkillSelect Invitation Rounds",
                  agency: "Department of Home Affairs",
                  url: "https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/invitation-rounds",
                },
                {
                  label: "National Weather & Emergency Warnings",
                  agency: "Bureau of Meteorology",
                  url: "https://www.bom.gov.au/australia/warnings/",
                },
              ].map((item) => (
                <li key={item.url}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between py-2.5"
                  >
                    <div>
                      <div className="font-semibold text-[var(--ink)] transition group-hover:text-[var(--accent-eucalyptus)]">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{item.agency}</div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)] group-hover:text-[var(--ink)]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--paper-subtle)] px-3.5 py-2.5 text-[11px] text-[var(--ink-secondary)]">
            <span>
              Database:{" "}
              <strong className="text-[var(--ink)]">
                {databaseMode === "neon-postgresql" ? "Neon PostgreSQL" : "Local Store"}
              </strong>
            </span>
            <Link
              href="/sources"
              className="font-semibold text-[var(--accent-eucalyptus)] hover:underline"
            >
              {healthyCount} healthy / {enabledSourcesCount} sources →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
