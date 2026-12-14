"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { OccupationReference, SkillsAuthorityReference } from "@/lib/catalog";

export function OccupationExplorerClient({
  occupations,
  authorities,
}: {
  occupations: OccupationReference[];
  authorities: SkillsAuthorityReference[];
}) {
  const [query, setQuery] = useState("");
  const [authority, setAuthority] = useState("all");
  const [listFilter, setListFilter] = useState("all");
  const [visaFilter, setVisaFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return occupations.filter((o) => {
      if (authority !== "all" && o.assessingAuthorityCode !== authority) return false;
      if (listFilter !== "all" && !o.applicableLists.includes(listFilter)) return false;
      if (visaFilter !== "all" && !o.eligibleVisas.includes(visaFilter)) return false;
      if (!q) return true;
      return `${o.code} ${o.title} ${o.industry} ${o.assessingAuthorityCode} ${o.stateNotes}`
        .toLowerCase()
        .includes(q);
    });
  }, [authority, listFilter, occupations, query, visaFilter]);

  return (
    <div className="space-y-6">
      <div className="modern-card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ANZSCO code (261313) or title..."
            className="w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] py-2.5 pl-10 pr-3 text-xs text-[var(--ink)]"
          />
        </div>
        <select
          value={authority}
          onChange={(e) => setAuthority(e.target.value)}
          className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
        >
          <option value="all">All Assessing Authorities</option>
          {authorities.map((a) => (
            <option key={a.code} value={a.code}>
              {a.code} — {a.sector}
            </option>
          ))}
        </select>
        <select
          value={listFilter}
          onChange={(e) => setListFilter(e.target.value)}
          className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
        >
          <option value="all">All Occupation Lists</option>
          <option value="CSOL">CSOL (Core Skills)</option>
          <option value="MLTSSL">MLTSSL</option>
          <option value="STSOL">STSOL</option>
        </select>
        <select
          value={visaFilter}
          onChange={(e) => setVisaFilter(e.target.value)}
          className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
        >
          <option value="all">All Visa Subclasses</option>
          {["189", "190", "491", "482", "186", "494"].map((v) => (
            <option key={v} value={v}>
              Subclass {v}
            </option>
          ))}
        </select>
      </div>

      <div className="modern-card overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] bg-[var(--paper-subtle)]">
              <th className="px-5 py-3.5 font-semibold text-[var(--ink-muted)]">Code</th>
              <th className="px-5 py-3.5 font-semibold text-[var(--ink-muted)]">
                Occupation &amp; Industry
              </th>
              <th className="px-5 py-3.5 font-semibold text-[var(--ink-muted)]">Authority</th>
              <th className="px-5 py-3.5 font-semibold text-[var(--ink-muted)]">Lists</th>
              <th className="px-5 py-3.5 font-semibold text-[var(--ink-muted)]">Visas</th>
              <th className="px-5 py-3.5 font-semibold text-[var(--ink-muted)]">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {filtered.map((o) => (
              <tr key={o.code} className="transition hover:bg-[var(--paper-subtle)]/60">
                <td className="px-5 py-4 align-top font-mono font-semibold text-[var(--ink)]">
                  {o.code}
                </td>
                <td className="px-5 py-4 align-top">
                  <div className="editorial-headline text-sm font-semibold text-[var(--ink)]">
                    {o.title}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {o.industry} · Skill Level {o.skillLevel}
                  </div>
                </td>
                <td className="px-5 py-4 align-top font-semibold text-[var(--accent-eucalyptus)]">
                  {o.assessingAuthorityCode}
                </td>
                <td className="px-5 py-4 align-top">
                  <div className="flex flex-wrap gap-1">
                    {o.applicableLists.map((l) => (
                      <span
                        key={l}
                        className="rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2 py-0.5 font-mono text-[10px] font-medium"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4 align-top">
                  <div className="flex flex-wrap gap-1">
                    {o.eligibleVisas.map((v) => (
                      <span
                        key={v}
                        className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-eucalyptus)]"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4 align-top text-[11px] text-[var(--ink-secondary)]">
                  <div>{o.stateNotes}</div>
                  <div className="mt-1 font-medium text-[var(--accent-eucalyptus)]">
                    {o.shortageStatus}
                  </div>
                  <a
                    href={o.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-0.5 font-medium text-[var(--ink)] underline"
                  >
                    Official instrument <ArrowUpRight className="h-3 w-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
