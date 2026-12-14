import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { getRecentArticles, loadStore } from "@/lib/store";
import { ArticleCard } from "@/components/ArticleCard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const st = loadStore().states.find((s) => s.stateCode.toLowerCase() === code.toLowerCase());
  return {
    title: st ? `${st.stateName} (${st.stateCode}) State Nomination` : "State Nomination",
  };
}

export default async function StateDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const store = loadStore();
  const state = store.states.find((s) => s.stateCode.toLowerCase() === code.toLowerCase());
  if (!state) notFound();

  const relatedNews = (await getRecentArticles(120)).filter((a) =>
    a.relevantStates.includes(state.stateCode)
  );

  return (
    <div className="space-y-8">
      <Link
        href="/states"
        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-eucalyptus)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> State Nomination Atlas
      </Link>

      <div className="modern-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rule)] pb-5">
          <div>
            <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
              {state.stateCode} • {state.programStatus}
            </span>
            <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)]">
              {state.stateName} Nomination Dossier
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">{state.portalName}</p>
          </div>
          <a
            href={state.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-[var(--accent-eucalyptus)] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white"
          >
            Official {state.stateCode} Portal <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
          {[
            { label: "Subclass 190 Nomination", value: state.subclass190Info },
            { label: "Subclass 491 Regional Nomination", value: state.subclass491Info },
            { label: "Registration of Interest (ROI)", value: state.roiRequirement },
            { label: "SkillSelect EOI Requirement", value: state.eoiRequirement },
            { label: "Onshore Eligibility", value: state.onshoreEligibility },
            { label: "Offshore Eligibility", value: state.offshoreEligibility },
            { label: "Residency Requirements", value: state.residencyRequirements },
            { label: "Employment Requirements", value: state.employmentRequirements },
            { label: "Allocation & Quotas", value: state.allocationNote },
            { label: "Program Restrictions", value: state.restrictionsNote },
          ].map((item) => (
            <div key={item.label} className="border-t border-[var(--rule)] pt-3">
              <dt className="editorial-kicker text-[var(--ink)]">{item.label}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="space-y-4">
        <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-xl font-bold text-[var(--ink)]">
          Latest {state.stateName} Dispatches ({relatedNews.length})
        </h2>
        {relatedNews.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
            {relatedNews.slice(0, 9).map((a) => (
              <ArticleCard key={a.id} article={a} variant="column" />
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">
            No recent dispatches tagged specifically for {state.stateCode} yet.
          </p>
        )}
      </section>
    </div>
  );
}
