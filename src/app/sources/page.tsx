import React from "react";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { loadStore } from "@/lib/store";
import { formatAuDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Official Source Registry",
  description:
    "Authoritative registry of Australian government departments, state migration authorities, regulators, national publishers, and sports bodies.",
};

export default function SourcesPage() {
  const store = loadStore();
  const groups = [
    { key: "official_government", label: "Commonwealth Government & Regulators" },
    { key: "state_government", label: "State & Territory Migration Authorities" },
    { key: "national_news", label: "Australian National News Publishers" },
    { key: "sports", label: "Official Australian Sports Organisations" },
  ];

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Authoritative Registry ({store.sources.length} Sources)
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Official Australian Sources &amp; Health Ledger
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--ink-secondary)]">
          Every source is validated against SSRF domain allowlists, respects copyright and
          licensing permissions, and can be added, tested, or toggled in the Administration Panel
          without code changes.
        </p>
      </header>

      {groups.map((grp) => {
        const items = store.sources.filter((s) =>
          grp.key === "official_government"
            ? s.sourceType === "official_government" || s.sourceType === "regulator"
            : s.sourceType === grp.key
        );
        return (
          <section key={grp.key} className="space-y-4">
            <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-xl font-bold text-[var(--ink)]">
              {grp.label} ({items.length})
            </h2>
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2 lg:grid-cols-3">
              {items.map((src) => {
                const health = store.sourceHealth[src.slug];
                return (
                  <div
                    key={src.slug}
                    className="flex flex-col justify-between border-t border-[var(--rule)] pt-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="editorial-headline text-base font-bold text-[var(--ink)]">
                          {src.name}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold uppercase ${
                            !src.isEnabled
                              ? "text-[var(--ink-muted)]"
                              : health?.status === "healthy"
                                ? "text-[var(--accent-eucalyptus)]"
                                : "text-[var(--accent-ochre)]"
                          }`}
                        >
                          {!src.isEnabled ? "Disabled" : health?.status || "Configured"}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--accent-eucalyptus)]">
                        {src.domain}
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[var(--ink-secondary)]">
                        {src.accessNotes}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between pt-2 font-mono text-[10px] text-[var(--ink-muted)]">
                      <span suppressHydrationWarning>
                        {health?.lastSuccessAt
                          ? `Synced ${formatAuDateTime(health.lastSuccessAt)}`
                          : `Poll ${src.pollingIntervalMinutes}m`}
                      </span>
                      <a
                        href={src.baseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[var(--ink)] hover:text-[var(--accent-eucalyptus)]"
                      >
                        Visit <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
