import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { loadStore } from "@/lib/store";
import { AustraliaMap } from "@/components/AustraliaMap";

export const metadata: Metadata = {
  title: "State & Territory Nomination Tracker",
  description:
    "Interactive Australia state nomination tracker for NSW, VIC, QLD, WA, SA, TAS, ACT, and NT (Subclass 190 & 491).",
};

export default function StatesPage() {
  const store = loadStore();

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          All 8 Australian Jurisdictions
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          State &amp; Territory Nomination Intelligence Atlas
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Evidence-based comparison of Subclass 190 and 491 nomination criteria across NSW, Victoria,
          Queensland, Western Australia, South Australia, Tasmania, ACT, and Northern Territory.
          Every jurisdiction operates competitive quotas and occupation caveats.
        </p>
      </header>

      <AustraliaMap states={store.states} />

      <section className="overflow-x-auto modern-card">
        <div className="border-b border-[var(--rule)] px-4 py-3.5">
          <h2 className="editorial-headline text-xl font-bold text-[var(--ink)]">
            State &amp; Territory Comparison Matrix
          </h2>
        </div>
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] bg-[var(--paper-subtle)]">
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">Jurisdiction</th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">ROI / Matrix</th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">Onshore</th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">Offshore</th>
              <th className="editorial-kicker px-4 py-3 text-[var(--ink-muted)]">Portal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {store.states.map((s) => (
              <tr key={s.stateCode} className="hover:bg-[var(--paper-subtle)]/70">
                <td className="px-4 py-3.5 align-top">
                  <Link
                    href={`/states/${s.stateCode.toLowerCase()}`}
                    className="editorial-headline text-base font-bold text-[var(--ink)] hover:text-[var(--accent-eucalyptus)]"
                  >
                    {s.stateName} ({s.stateCode})
                  </Link>
                  <div className="mt-0.5 font-mono text-[10px] text-[var(--accent-eucalyptus)]">
                    {s.programStatus}
                  </div>
                </td>
                <td className="px-4 py-3.5 align-top text-[var(--ink-secondary)]">
                  {s.roiRequirement}
                </td>
                <td className="px-4 py-3.5 align-top text-[var(--ink-secondary)]">
                  {s.onshoreEligibility}
                </td>
                <td className="px-4 py-3.5 align-top text-[var(--ink-secondary)]">
                  {s.offshoreEligibility}
                </td>
                <td className="px-4 py-3.5 align-top">
                  <a
                    href={s.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[var(--accent-eucalyptus)] hover:underline"
                  >
                    Official <ArrowUpRight className="h-3 w-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
