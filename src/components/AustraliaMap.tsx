"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { StateNominationReference } from "@/lib/catalog";

const STATE_SHAPES: Array<{
  code: StateNominationReference["stateCode"];
  labelX: number;
  labelY: number;
  d: string;
}> = [
  { code: "WA", labelX: 115, labelY: 170, d: "M40,95 L185,65 L185,260 L75,270 L35,205 Z" },
  { code: "NT", labelX: 235, labelY: 110, d: "M185,55 L285,55 L285,170 L185,170 Z" },
  { code: "SA", labelX: 245, labelY: 225, d: "M185,170 L300,170 L300,285 L220,275 L185,245 Z" },
  { code: "QLD", labelX: 350, labelY: 125, d: "M285,55 L350,30 L425,140 L415,195 L285,195 Z" },
  { code: "NSW", labelX: 365, labelY: 235, d: "M300,195 L415,195 L395,275 L300,260 Z" },
  { code: "ACT", labelX: 382, labelY: 263, d: "M375,253 L392,253 L392,268 L375,268 Z" },
  { code: "VIC", labelX: 340, labelY: 285, d: "M300,260 L392,275 L365,305 L300,295 Z" },
  { code: "TAS", labelX: 345, labelY: 345, d: "M322,325 L368,325 L358,365 L330,362 Z" },
];

export function AustraliaMap({ states }: { states: StateNominationReference[] }) {
  const [selectedCode, setSelectedCode] = useState<StateNominationReference["stateCode"]>("NSW");
  const selected = states.find((s) => s.stateCode === selectedCode) ?? states[0];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="modern-card p-6 lg:col-span-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="editorial-headline text-lg font-semibold text-[var(--ink)]">
            Interactive Australia Map
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">Select a state</span>
        </div>

        <svg
          viewBox="0 0 460 390"
          role="img"
          aria-label="Interactive map of Australian states and territories"
          className="mx-auto w-full max-w-[390px]"
        >
          {STATE_SHAPES.map((shape) => {
            const isActive = shape.code === selectedCode;
            return (
              <g
                key={shape.code}
                onClick={() => setSelectedCode(shape.code)}
                className="cursor-pointer transition-opacity hover:opacity-90"
              >
                <path
                  d={shape.d}
                  fill={isActive ? "var(--accent-eucalyptus)" : "var(--ink)"}
                  fillOpacity={isActive ? 1 : 0.8}
                  stroke="var(--sheet)"
                  strokeWidth={isActive ? 3 : 2}
                />
                <text
                  x={shape.labelX}
                  y={shape.labelY}
                  textAnchor="middle"
                  fill="var(--paper)"
                  fontSize={shape.code === "ACT" ? "9" : "12"}
                  fontFamily="var(--font-code), monospace"
                  fontWeight="600"
                >
                  {shape.code}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {states.map((st) => (
            <button
              key={st.stateCode}
              type="button"
              onClick={() => setSelectedCode(st.stateCode)}
              className={`rounded-full px-3 py-1 font-mono text-xs font-semibold transition ${
                selectedCode === st.stateCode
                  ? "bg-[var(--accent-eucalyptus)] text-white"
                  : "bg-[var(--paper-subtle)] text-[var(--ink)] hover:bg-[var(--rule)]"
              }`}
            >
              {st.stateCode}
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="modern-card p-6 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-5">
            <div>
              <span className="inline-block rounded-full bg-[var(--accent-eucalyptus-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-eucalyptus)]">
                {selected.stateCode} · {selected.programStatus}
              </span>
              <h2 className="editorial-headline mt-2 text-2xl font-semibold text-[var(--ink)]">
                {selected.stateName}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">{selected.portalName}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/states/${selected.stateCode.toLowerCase()}`}
                className="rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-[var(--paper)]"
              >
                Full Dossier
              </Link>
              <a
                href={selected.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--rule)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              >
                Portal <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl bg-[var(--paper-subtle)] p-4">
              <dt className="font-semibold text-[var(--ink)]">Subclass 190</dt>
              <dd className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {selected.subclass190Info}
              </dd>
            </div>
            <div className="rounded-xl bg-[var(--paper-subtle)] p-4">
              <dt className="font-semibold text-[var(--ink)]">Subclass 491 (Regional)</dt>
              <dd className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {selected.subclass491Info}
              </dd>
            </div>
            <div className="rounded-xl bg-[var(--paper-subtle)] p-4">
              <dt className="font-semibold text-[var(--ink)]">Onshore Eligibility</dt>
              <dd className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {selected.onshoreEligibility}
              </dd>
            </div>
            <div className="rounded-xl bg-[var(--paper-subtle)] p-4">
              <dt className="font-semibold text-[var(--ink)]">Offshore Eligibility</dt>
              <dd className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {selected.offshoreEligibility}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <div className="text-xs font-semibold text-[var(--ink)]">Priority Sectors</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selected.prioritySectors.map((sec) => (
                <span
                  key={sec}
                  className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-eucalyptus)]"
                >
                  {sec}
                </span>
              ))}
            </div>
          </div>

          <p className="mt-4 rounded-xl bg-[var(--paper-subtle)] p-3.5 text-xs text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Evidence Note:</strong> {selected.restrictionsNote}
          </p>
        </div>
      )}
    </div>
  );
}
