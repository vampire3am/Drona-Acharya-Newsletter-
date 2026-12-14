"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import type { VisaReference } from "@/lib/catalog";

export function VisaExplorerClient({ visas }: { visas: VisaReference[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [compareIds, setCompareIds] = useState<string[]>(["189", "190", "491"]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return visas.filter((v) => {
      if (category !== "all" && v.category !== category) return false;
      if (!q) return true;
      return `${v.subclass} ${v.name} ${v.overview} ${v.residencyType}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, query, visas]);

  const toggleCompare = (subclass: string) => {
    setCompareIds((prev) =>
      prev.includes(subclass)
        ? prev.filter((x) => x !== subclass)
        : prev.length < 3
          ? [...prev, subclass]
          : [...prev.slice(1), subclass]
    );
  };

  const comparedVisas = visas.filter((v) => compareIds.includes(v.subclass));

  return (
    <div className="space-y-8">
      <div className="modern-card flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by subclass (189, 482, 500, 858) or visa title..."
            className="w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] py-2.5 pl-10 pr-3 text-xs text-[var(--ink)]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
        >
          <option value="all">All Subclasses ({visas.length})</option>
          <option value="skilled">Skilled &amp; Regional</option>
          <option value="employer_sponsored">Employer-Sponsored</option>
          <option value="student_graduate">Student &amp; Graduate</option>
          <option value="innovation">National Innovation</option>
          <option value="family_partner">Partner &amp; Family</option>
          <option value="visitor_whv">Visitor &amp; Working Holiday</option>
          <option value="parent">Parent Visas</option>
          <option value="bridging">Bridging Visas</option>
          <option value="legacy">Closed / Legacy</option>
        </select>
      </div>

      {comparedVisas.length > 0 && (
        <section className="modern-card overflow-x-auto">
          <div className="border-b border-[var(--rule)] px-5 py-3.5 text-xs font-semibold text-[var(--accent-eucalyptus)]">
            Side-by-Side Comparison (Select up to 3 subclasses below)
          </div>
          <table className="w-full min-w-[660px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] bg-[var(--paper-subtle)]">
                <th className="px-5 py-3 font-semibold text-[var(--ink-muted)]">Criteria</th>
                {comparedVisas.map((v) => (
                  <th key={v.subclass} className="px-5 py-3">
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent-eucalyptus)]">
                      Subclass {v.subclass}
                    </span>
                    <div className="editorial-headline text-sm font-semibold text-[var(--ink)]">
                      {v.name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              <tr>
                <td className="px-5 py-3.5 font-medium text-[var(--ink-muted)]">Status</td>
                {comparedVisas.map((v) => (
                  <td key={v.subclass} className="px-5 py-3.5 capitalize">
                    {v.currentStatus.replace(/_/g, " ")} · {v.residencyType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-medium text-[var(--ink-muted)]">Points Test</td>
                {comparedVisas.map((v) => (
                  <td key={v.subclass} className="px-5 py-3.5 text-[var(--ink-secondary)]">
                    {v.pointsTested ? "Yes (SkillSelect)" : "No"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-medium text-[var(--ink-muted)]">Duration</td>
                {comparedVisas.map((v) => (
                  <td key={v.subclass} className="px-5 py-3.5 text-[var(--ink-secondary)]">
                    {v.duration}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-medium text-[var(--ink-muted)]">Work Rights</td>
                {comparedVisas.map((v) => (
                  <td key={v.subclass} className="px-5 py-3.5 text-[var(--ink-secondary)]">
                    {v.workRights}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-medium text-[var(--ink-muted)]">PR Pathways</td>
                {comparedVisas.map((v) => (
                  <td key={v.subclass} className="px-5 py-3.5 text-[var(--ink-secondary)]">
                    {v.prPathways}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((v) => {
          const isCompared = compareIds.includes(v.subclass);
          return (
            <div key={v.subclass} className="modern-card modern-card-hover flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2.5 py-0.5 font-mono font-semibold text-[var(--accent-eucalyptus)]">
                    SC {v.subclass}
                  </span>
                  <span className="capitalize text-[var(--ink-muted)]">
                    {v.currentStatus.replace(/_/g, " ")} · {v.residencyType}
                  </span>
                </div>

                <Link
                  href={`/visas/${encodeURIComponent(v.subclass)}`}
                  className="editorial-headline mt-3 block text-lg font-semibold text-[var(--ink)] hover:text-[var(--accent-eucalyptus)]"
                >
                  {v.name}
                </Link>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {v.overview}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--rule)] pt-3.5 text-xs">
                <button
                  type="button"
                  onClick={() => toggleCompare(v.subclass)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    isCompared
                      ? "bg-[var(--accent-eucalyptus)] text-white"
                      : "bg-[var(--paper-subtle)] text-[var(--ink)] hover:bg-[var(--rule)]"
                  }`}
                >
                  {isCompared ? "Comparing ✓" : "+ Compare"}
                </button>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/visas/${encodeURIComponent(v.subclass)}`}
                    className="font-semibold text-[var(--ink)] hover:text-[var(--accent-eucalyptus)]"
                  >
                    Details
                  </Link>
                  <a
                    href={v.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    Immi <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
