"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle2 } from "lucide-react";

export function PrComparisonTool() {
  const [ageGroup, setAgeGroup] = useState<"18-24" | "25-32" | "33-39" | "40-44" | "45+">("25-32");
  const [english, setEnglish] = useState<"competent" | "proficient" | "superior">("proficient");
  const [education, setEducation] = useState<"phd" | "bachelor" | "diploma">("bachelor");
  const [workExp, setWorkExp] = useState<"0" | "1-2" | "3-4" | "5+">("3-4");
  const [location, setLocation] = useState<"onshore" | "offshore">("onshore");
  const [state, setState] = useState<string>("NSW");
  const [hasEmployerSponsor, setHasEmployerSponsor] = useState<boolean>(false);
  const [occupationQuery, setOccupationQuery] = useState<string>("");

  const estimatedPoints = useMemo(() => {
    let pts = 0;
    if (ageGroup === "18-24") pts += 25;
    else if (ageGroup === "25-32") pts += 30;
    else if (ageGroup === "33-39") pts += 25;
    else if (ageGroup === "40-44") pts += 15;
    if (english === "proficient") pts += 10;
    else if (english === "superior") pts += 20;
    if (education === "phd") pts += 20;
    else if (education === "bachelor") pts += 15;
    else pts += 10;
    if (workExp === "1-2") pts += location === "onshore" ? 5 : 0;
    else if (workExp === "3-4") pts += location === "onshore" ? 10 : 5;
    else if (workExp === "5+") pts += location === "onshore" ? 15 : 10;
    return pts;
  }, [ageGroup, english, education, workExp, location]);

  const pathways = useMemo(() => {
    const ageEligibleSkilled = ageGroup !== "45+";
    const pts189 = estimatedPoints;
    const pts190 = estimatedPoints + 5;
    const pts491 = estimatedPoints + 15;

    return [
      {
        subclass: "189",
        name: "Skilled Independent (Permanent)",
        basePoints: pts189,
        minimumThresholdMet: ageEligibleSkilled && pts189 >= 65,
        competitivenessNote: !ageEligibleSkilled
          ? "Statutory age limit is under 45 at invitation (verify exemptions)."
          : pts189 >= 85
            ? "Meets 65-point statutory minimum. Invitation cut-offs vary sharply by occupation — check official SkillSelect rounds."
            : pts189 >= 65
              ? "Meets 65-point statutory minimum, though many occupations invite at significantly higher competitive points."
              : "Below 65-point statutory minimum for SkillSelect EOI.",
        officialUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-independent-189",
      },
      {
        subclass: "190",
        name: `Skilled Nominated — ${state}`,
        basePoints: pts190,
        minimumThresholdMet: ageEligibleSkilled && pts190 >= 65,
        competitivenessNote: !ageEligibleSkilled
          ? "Statutory age limit is under 45 at invitation."
          : `Includes +5 state nomination points. ${state} applies bespoke ${location} residency, employment, and priority-sector selection criteria.`,
        officialUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-nominated-190",
      },
      {
        subclass: "491",
        name: `Skilled Work Regional — ${state} → 191 PR`,
        basePoints: pts491,
        minimumThresholdMet: ageEligibleSkilled && pts491 >= 65,
        competitivenessNote: !ageEligibleSkilled
          ? "Statutory age limit is under 45 at invitation."
          : "Includes +15 regional nomination points. Leads to Subclass 191 PR after 3 years living and working in designated regional Australia.",
        officialUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491",
      },
      {
        subclass: "186",
        name: "Employer Nomination Scheme (ENS)",
        basePoints: null,
        minimumThresholdMet: hasEmployerSponsor && ageEligibleSkilled,
        competitivenessNote: hasEmployerSponsor
          ? "Not points-tested. Requires approved Australian employer nomination, eligible occupation, salary compliance, and age under 45."
          : "Requires an eligible Australian employer sponsor (or Subclass 482 → 186 TRT pathway).",
        officialUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/employer-nomination-scheme-186",
      },
      {
        subclass: "858",
        name: "National Innovation Visa",
        basePoints: null,
        minimumThresholdMet: true,
        competitivenessNote:
          "Not points-tested and no standard 45-year age cap, but strictly invitation-only for internationally recognised exceptional talent.",
        officialUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/national-innovation-visa-858",
      },
    ];
  }, [ageGroup, estimatedPoints, hasEmployerSponsor, location, state]);

  return (
    <div className="space-y-8">
      <div className="modern-card p-6 sm:p-7">
        <h2 className="editorial-headline text-2xl font-semibold text-[var(--ink)]">
          PR Pathway &amp; Points Research Comparator
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
          Compare statutory minimum eligibility across Australian permanent residency pathways.
          Research tool only — cannot predict invitation rounds or guarantee PR.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Occupation (optional)</span>
            <input
              type="text"
              value={occupationQuery}
              onChange={(e) => setOccupationQuery(e.target.value)}
              placeholder="e.g. Registered Nurse"
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            />
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Age Band</span>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as typeof ageGroup)}
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            >
              <option value="18-24">18–24 (25 pts)</option>
              <option value="25-32">25–32 (30 pts)</option>
              <option value="33-39">33–39 (25 pts)</option>
              <option value="40-44">40–44 (15 pts)</option>
              <option value="45+">45 or older (Age cap applies)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">English Proficiency</span>
            <select
              value={english}
              onChange={(e) => setEnglish(e.target.value as typeof english)}
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            >
              <option value="competent">Competent English (0 pts)</option>
              <option value="proficient">Proficient English (+10 pts)</option>
              <option value="superior">Superior English (+20 pts)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Highest Qualification</span>
            <select
              value={education}
              onChange={(e) => setEducation(e.target.value as typeof education)}
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            >
              <option value="phd">Doctorate / PhD (+20 pts)</option>
              <option value="bachelor">Bachelor / Masters (+15 pts)</option>
              <option value="diploma">Diploma / Trade (+10 pts)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Skilled Experience</span>
            <select
              value={workExp}
              onChange={(e) => setWorkExp(e.target.value as typeof workExp)}
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            >
              <option value="0">Less than 1 year</option>
              <option value="1-2">1–2 years</option>
              <option value="3-4">3–4 years</option>
              <option value="5+">5+ years</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Location</span>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value as typeof location)}
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            >
              <option value="onshore">Onshore (in Australia)</option>
              <option value="offshore">Offshore (outside Australia)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Target State</span>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-xs text-[var(--ink)]"
            >
              {["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2.5 pt-6 text-xs font-medium text-[var(--ink)]">
            <input
              type="checkbox"
              checked={hasEmployerSponsor}
              onChange={(e) => setHasEmployerSponsor(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent-eucalyptus)]"
            />
            Employer sponsorship available
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--ink)] px-5 py-3.5 text-[var(--paper)]">
          <div className="text-xs">
            Illustrative Base SkillSelect Score (excludes partner/NAATI/Australian study bonuses):{" "}
            <strong className="ml-1.5 font-mono text-base">{estimatedPoints} pts</strong>
          </div>
          <a
            href="https://immi.homeaffairs.gov.au/help-support/tools/points-calculator"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
          >
            Official Points Calculator <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {pathways.map((p) => (
          <div key={p.subclass} className="modern-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-[var(--paper-subtle)] px-2.5 py-0.5 font-mono font-semibold text-[var(--ink)]">
                  Subclass {p.subclass}
                </span>
                {p.minimumThresholdMet ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-eucalyptus)]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Baseline met
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-ochre)]">
                    <AlertCircle className="h-3.5 w-3.5" /> Criteria gap
                  </span>
                )}
              </div>
              <h3 className="editorial-headline mt-3 text-lg font-semibold text-[var(--ink)]">
                {p.name}
              </h3>
              {p.basePoints !== null && (
                <div className="mt-1 text-xs font-semibold text-[var(--accent-eucalyptus)]">
                  Illustrative with stream bonus: {p.basePoints} pts (min. 65)
                </div>
              )}
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {p.competitivenessNote}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--rule)] pt-3.5 text-xs">
              <Link
                href={`/visas/${p.subclass}`}
                className="font-semibold text-[var(--ink)] hover:text-[var(--accent-eucalyptus)]"
              >
                Full Dossier →
              </Link>
              <a
                href={p.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                Home Affairs <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
