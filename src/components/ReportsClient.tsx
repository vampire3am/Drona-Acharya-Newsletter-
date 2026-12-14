"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Printer, RefreshCw } from "lucide-react";
import type { StoredReport } from "@/lib/store";
import { formatAuDateTime } from "@/lib/utils";

const REPORT_OPTIONS = [
  { id: "morning_briefing", label: "Australian Morning Briefing" },
  { id: "daily_migration", label: "Daily Migration Intelligence Report" },
  { id: "daily_pr_visa", label: "Daily PR & Visa Update" },
  { id: "state_nomination", label: "State Nomination Report" },
  { id: "weekly_policy", label: "Weekly Migration Policy Review" },
  { id: "weekly_national", label: "Weekly Australian National News Report" },
  { id: "monthly_trends", label: "Monthly Migration Trends Report" },
];

export function ReportsClient() {
  const [reports, setReports] = useState<StoredReport[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [reportType, setReportType] = useState<string>("morning_briefing");
  const [generating, setGenerating] = useState(false);

  const loadReports = async () => {
    const res = await fetch("/api/reports");
    if (res.ok) {
      const data = await res.json();
      setReports(data.reports || []);
      if (!selectedId && data.reports?.[0]?.id) {
        setSelectedId(data.reports[0].id);
      }
    }
  };

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateReport = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportType }),
      });
      if (res.ok) {
        const data = await res.json();
        await loadReports();
        setSelectedId(data.report.id);
      }
    } finally {
      setGenerating(false);
    }
  };

  const active = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;

  return (
    <div className="space-y-8">
      <div className="no-print flex flex-wrap items-end justify-between gap-4 modern-card p-5 sm:p-6">
        <div>
          <span className="editorial-kicker text-[var(--accent-ochre)]">
            Scheduled 07:00 AEST Dispatches
          </span>
          <h1 className="editorial-display mt-1 text-3xl font-bold text-[var(--ink)]">
            Intelligence Reports &amp; Briefings
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Source-grounded executive briefings compiled from verified Australian feeds and tracked
            policy records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]"
          >
            {REPORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={generateReport}
            disabled={generating}
            className="inline-flex items-center gap-1.5 bg-[var(--ink)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
            {generating ? "Compiling..." : "Compile Report"}
          </button>
          {active && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
            >
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="no-print divide-y divide-[var(--rule)] border-t border-[var(--rule)] lg:col-span-4">
          {reports.length === 0 ? (
            <p className="py-6 text-xs text-[var(--ink-muted)]">
              No reports compiled yet. Select a briefing type above and click Compile Report.
            </p>
          ) : (
            reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`block w-full px-3 py-3.5 text-left transition ${
                  active?.id === r.id ? "bg-[var(--sheet)]" : "hover:bg-[var(--paper-subtle)]"
                }`}
              >
                <div className="editorial-headline text-sm font-bold text-[var(--ink)]">
                  {r.title}
                </div>
                <div
                  suppressHydrationWarning
                  className="mt-1 font-mono text-[10px] text-[var(--ink-muted)]"
                >
                  {formatAuDateTime(r.generatedAt)}
                </div>
              </button>
            ))
          )}
        </aside>

        <div className="lg:col-span-8">
          {active ? (
            <article className="modern-card p-6 sm:p-8">
              <div className="border-b border-[var(--rule)] pb-4">
                <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
                  Samir&apos;s Newsletter Intelligence Desk • {active.modelUsed}
                </span>
                <h2 className="editorial-display mt-1 text-2xl font-bold text-[var(--ink)]">
                  {active.title}
                </h2>
                <p
                  suppressHydrationWarning
                  className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]"
                >
                  Compiled {formatAuDateTime(active.generatedAt)}
                </p>
              </div>

              <div className="mt-5 border-b border-[var(--rule)] pb-5">
                <div className="editorial-kicker text-[var(--ink-muted)]">Executive Summary</div>
                <p className="mt-2 text-base leading-relaxed text-[var(--ink)]">
                  {active.executiveSummary}
                </p>
              </div>

              <div className="mt-6 space-y-6">
                {active.sections.map((sec, idx) => (
                  <section key={idx}>
                    <h3 className="editorial-headline text-lg font-bold text-[var(--ink)]">
                      {sec.heading}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {sec.content}
                    </p>
                    {sec.bullets?.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--ink-secondary)]">
                        {sec.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>

              {active.citations.length > 0 && (
                <div className="mt-8 border-t border-[var(--rule)] pt-4">
                  <h3 className="editorial-kicker mb-2 text-[var(--ink-muted)]">
                    Source Citations ({active.citations.length})
                  </h3>
                  <ul className="space-y-1.5 text-xs">
                    {active.citations.map((c, ci) => (
                      <li key={ci}>
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent-eucalyptus)] hover:underline"
                        >
                          {c.title} ({c.source}) <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ) : (
            <div className="border border-[var(--rule)] bg-[var(--sheet)] p-8 text-center text-sm text-[var(--ink-muted)]">
              Select or compile an intelligence report to read it here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
