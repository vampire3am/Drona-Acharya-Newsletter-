import React from "react";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { PrComparisonTool } from "@/components/PrComparisonTool";

export const metadata: Metadata = {
  title: "Permanent Residency Intelligence",
  description:
    "Compare Australian permanent residency pathways (189, 190, 491->191, 186, 858, Partner) with official source links.",
};

export default function PermanentResidencyPage() {
  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Australian Permanent Residency Dossier
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Permanent Residency Intelligence &amp; Pathways
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Evaluate Skilled Independent (189), Skilled Nominated (190), Regional Provisional-to-PR
          (491/494 → 191), Employer Nomination Scheme (186), National Innovation (858), and Partner
          (820/801 &amp; 309/100) pathways. Statutory minimums are clearly separated from actual
          competitive invitation rounds.
        </p>

        <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px]">
          <a
            href="https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/invitation-rounds"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 bg-[var(--ink)] px-3.5 py-2 font-semibold uppercase tracking-wider text-[var(--paper)]"
          >
            SkillSelect Invitation Rounds <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://immi.homeaffairs.gov.au/what-we-do/migration-program-planning-levels"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-[var(--rule-strong)] px-3.5 py-2 font-semibold uppercase tracking-wider text-[var(--ink)]"
          >
            Migration Planning Levels <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <PrComparisonTool />
    </div>
  );
}
