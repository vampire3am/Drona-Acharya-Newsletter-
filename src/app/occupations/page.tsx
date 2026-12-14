import React from "react";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { loadStore } from "@/lib/store";
import { SKILLS_AUTHORITIES } from "@/lib/catalog";
import { OccupationExplorerClient } from "@/components/OccupationExplorerClient";

export const metadata: Metadata = {
  title: "Occupation & Skills Intelligence",
  description:
    "Search Australian skilled occupations (ANZSCO/OSCA), Core Skills Occupation List (CSOL), MLTSSL/STSOL, and official assessing authorities.",
};

export default function OccupationsPage() {
  const store = loadStore();

  return (
    <div className="space-y-10">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          ANZSCO, OSCA &amp; Core Skills Occupation List (CSOL)
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Occupation &amp; Skills Assessment Intelligence
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Australia is transitioning statistical classifications from ANZSCO toward OSCA while
          individual visa programs remain governed by specific legislative instruments (e.g., CSOL
          for Subclass 482 Core Skills vs MLTSSL/STSOL/ROL for points-tested streams). Always verify
          applicability against the operative instrument.
        </p>
      </header>

      <OccupationExplorerClient occupations={store.occupations} authorities={SKILLS_AUTHORITIES} />

      <section className="space-y-4">
        <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-2xl font-bold text-[var(--ink)]">
          Official Skills Assessment Authorities
        </h2>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {SKILLS_AUTHORITIES.map((auth) => (
            <a
              key={auth.code}
              href={auth.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group border-t border-[var(--rule)] pt-3.5 text-xs transition hover:border-[var(--accent-eucalyptus)]"
            >
              <div className="flex items-center justify-between font-mono font-semibold text-[var(--accent-eucalyptus)]">
                <span>{auth.code}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
              <div className="editorial-headline mt-1 text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent-eucalyptus)]">
                {auth.name}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-muted)]">{auth.notes}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
