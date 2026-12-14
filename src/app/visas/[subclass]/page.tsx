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
  params: Promise<{ subclass: string }>;
}): Promise<Metadata> {
  const { subclass } = await params;
  const decoded = decodeURIComponent(subclass);
  const visa = loadStore().visas.find((v) => v.subclass.toLowerCase() === decoded.toLowerCase());
  return {
    title: visa ? `Subclass ${visa.subclass} — ${visa.name}` : `Visa Subclass ${decoded}`,
  };
}

export default async function VisaDetailPage({
  params,
}: {
  params: Promise<{ subclass: string }>;
}) {
  const { subclass } = await params;
  const decoded = decodeURIComponent(subclass);
  const store = loadStore();
  const visa = store.visas.find((v) => v.subclass.toLowerCase() === decoded.toLowerCase());
  if (!visa) notFound();

  const relatedArticles = (await getRecentArticles(150)).filter(
    (a) =>
      a.affectedVisas.includes(visa.subclass) ||
      a.title.toLowerCase().includes(visa.subclass.toLowerCase())
  );

  const fields = [
    { label: "Visa Duration", value: visa.duration },
    { label: "Application Charges (VAC)", value: visa.applicationChargesNote },
    { label: "Processing Time Guidance", value: visa.processingTimeNote },
    { label: "Work Rights", value: visa.workRights },
    { label: "Study Rights", value: visa.studyRights },
    { label: "Family Inclusion", value: visa.familyInclusion },
    { label: "English Requirements", value: visa.englishRequirements },
    { label: "Sponsorship / Invitation", value: visa.sponsorshipRequirements },
    { label: "Occupation Requirements", value: visa.occupationRequirements },
    { label: "Pathways to Permanent Residency", value: visa.prPathways },
  ];

  return (
    <div className="space-y-8">
      <Link
        href="/visas"
        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-eucalyptus)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Visa Intelligence Database
      </Link>

      <div className="modern-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rule)] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-wider">
              <span className="bg-[var(--ink)] px-2 py-0.5 font-semibold text-[var(--paper)]">
                Subclass {visa.subclass}
              </span>
              <span className="text-[var(--accent-eucalyptus)]">
                {visa.currentStatus.replace(/_/g, " ")} • {visa.residencyType}
              </span>
              {visa.pointsTested && (
                <span className="text-[var(--accent-ochre)]">Points-Tested</span>
              )}
            </div>
            <h1 className="editorial-display mt-2 text-3xl font-bold text-[var(--ink)]">
              {visa.name}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
              {visa.overview}
            </p>
          </div>
          <a
            href={visa.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-[var(--accent-eucalyptus)] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white"
          >
            Home Affairs Portal <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
          {fields.map((f) => (
            <div key={f.label} className="border-t border-[var(--rule)] pt-3">
              <dt className="editorial-kicker text-[var(--ink)]">{f.label}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="space-y-4">
        <h2 className="editorial-headline border-b border-[var(--rule)] pb-2 text-xl font-bold text-[var(--ink)]">
          Dispatches Mentioning Subclass {visa.subclass} ({relatedArticles.length})
        </h2>
        {relatedArticles.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
            {relatedArticles.slice(0, 6).map((a) => (
              <ArticleCard key={a.id} article={a} variant="column" />
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">
            No recent RSS items specifically reference Subclass {visa.subclass} yet.
          </p>
        )}
      </section>
    </div>
  );
}
