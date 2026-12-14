"use client";

import React, { useState } from "react";
import { ArrowUpRight, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import type { StoredPolicyChange } from "@/lib/store";
import { formatAuDateTime } from "@/lib/utils";

export function PolicyDiffViewer({ policies }: { policies: StoredPolicyChange[] }) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(policies[0]?.id ?? "");

  const filtered =
    statusFilter === "all"
      ? policies
      : policies.filter((p) => p.legalStatus === statusFilter);

  const selected = filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Clean Pill Filter Bar */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {["all", "in_effect", "enacted", "announced", "proposed", "unconfirmed"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              statusFilter === st
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "border border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            {st.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {/* Policy List + Side-by-Side Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {filtered.map((pol) => {
            const isSelected = selected?.id === pol.id;
            return (
              <button
                key={pol.id}
                type="button"
                onClick={() => setSelectedId(pol.id)}
                className={`block w-full rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? "border-[var(--accent-eucalyptus)] bg-[var(--sheet)] shadow-sm"
                    : "border-[var(--rule)] bg-[var(--sheet)] hover:border-[var(--rule-strong)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2.5 py-0.5 font-semibold capitalize text-[var(--accent-eucalyptus)]">
                    {pol.legalStatus.replace(/_/g, " ")}
                  </span>
                  <span className="text-[var(--ink-muted)]">Eff. {pol.effectiveDate}</span>
                </div>
                <h3 className="editorial-headline mt-2 text-base font-semibold text-[var(--ink)]">
                  {pol.headline}
                </h3>
                <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--ink-muted)]">
                  <span>{pol.officialSource}</span>
                  {pol.verificationStatus === "pending_human_review" && (
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-ochre)]">
                      <ShieldAlert className="h-3.5 w-3.5" /> Needs review
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="modern-card p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rule)] pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[var(--ink)] px-2.5 py-0.5 font-semibold capitalize text-[var(--paper)]">
                      {selected.legalStatus.replace(/_/g, " ")}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium capitalize text-[var(--accent-eucalyptus)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {selected.verificationStatus.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h2 className="editorial-headline mt-2.5 text-2xl font-semibold text-[var(--ink)]">
                    {selected.headline}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    {selected.officialSource} · {selected.category}
                  </p>
                </div>

                <a
                  href={selected.officialReferenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-[var(--paper)] transition hover:opacity-90"
                >
                  Official Source <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Dates */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[var(--paper-subtle)] p-3.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">Announced</div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                    {selected.announcementDate}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--paper-subtle)] p-3.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">Published</div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                    {selected.publicationDate}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--accent-eucalyptus-soft)] p-3.5">
                  <div className="text-[11px] font-medium text-[var(--accent-eucalyptus)]">
                    Effective Date
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--accent-eucalyptus)]">
                    {selected.effectiveDate}
                  </div>
                </div>
              </div>

              {/* Previous vs New Rule */}
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-4">
                  <div className="text-xs font-semibold text-[var(--ink-muted)]">Previous Rule</div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {selected.previousRule}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--accent-eucalyptus)]/30 bg-[var(--accent-eucalyptus-soft)]/60 p-4">
                  <div className="text-xs font-semibold text-[var(--accent-eucalyptus)]">
                    New / Updated Rule
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
                    {selected.newRule}
                  </p>
                </div>
              </div>

              <dl className="mt-6 space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-[var(--ink)]">
                    Affected Visa Subclasses
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {selected.affectedVisaSubclasses.length > 0 ? (
                      selected.affectedVisaSubclasses.map((v) => (
                        <span
                          key={v}
                          className="rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--ink)]"
                        >
                          {v}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--ink-muted)]">Not Yet Confirmed</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[var(--ink)]">Affected Applicants</dt>
                  <dd className="mt-1 text-[var(--ink-secondary)]">{selected.affectedApplicants}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[var(--ink)]">
                    Transitional Arrangements
                  </dt>
                  <dd className="mt-1 text-[var(--ink-secondary)]">
                    {selected.transitionalArrangements}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[var(--ink)]">
                    Practical Implications
                  </dt>
                  <dd className="mt-1 text-[var(--ink-secondary)]">
                    {selected.practicalImplications}
                  </dd>
                </div>
                {selected.aiAnalysis && (
                  <div className="rounded-xl bg-[var(--paper-subtle)] p-4">
                    <dt className="text-xs font-semibold text-[var(--ink)]">
                      Intelligence Analysis
                    </dt>
                    <dd className="mt-1 text-[var(--ink-secondary)]">{selected.aiAnalysis}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs font-semibold text-[var(--ink)]">
                    Recommended Verification Steps
                  </dt>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[var(--ink-secondary)]">
                    {selected.verificationSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rule)] pt-4 text-xs text-[var(--ink-muted)]">
                <span suppressHydrationWarning className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Last checked {formatAuDateTime(selected.lastCheckedAt)}
                </span>
                <span>Proposed policy is never presented as effective law.</span>
              </div>
            </div>
          ) : (
            <div className="modern-card p-8 text-center text-sm text-[var(--ink-muted)]">
              No policy records match this status filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
