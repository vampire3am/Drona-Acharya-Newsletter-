"use client";

import React, { useState } from "react";
import { ArrowUpRight, Bookmark, Check, ShieldCheck } from "lucide-react";
import type { StoredArticle } from "@/lib/store";
import { cn, formatRelativeTime } from "@/lib/utils";

interface ArticleCardProps {
  article: StoredArticle;
  variant?: "lead" | "column" | "wire";
  compact?: boolean;
}

export function ArticleCard({
  article,
  variant = "column",
  compact = false,
}: ArticleCardProps) {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const effectiveVariant = compact ? "wire" : variant;
  const imgFailed = Boolean(article.imageUrl && failedImageUrl === article.imageUrl);
  const showImage = Boolean(article.imageUrl && !imgFailed);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "bookmark",
          itemType: "article",
          itemId: article.id,
          title: article.title,
          url: article.canonicalUrl,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSaved(!data.removed);
      }
    } finally {
      setSaving(false);
    }
  };

  if (effectiveVariant === "lead") {
    return (
      <article className="modern-card modern-card-hover group flex h-full flex-col overflow-hidden">
        {showImage && (
          <a
            href={article.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="relative block aspect-[16/9] w-full overflow-hidden bg-[var(--paper-subtle)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.imageUrl}
              alt={article.title}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              onError={() => setFailedImageUrl(article.imageUrl ?? null)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </a>
        )}

        <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold",
                  article.isOfficialAnnouncement || article.isMigrationRelated
                    ? "bg-[var(--accent-eucalyptus-soft)] text-[var(--accent-eucalyptus)]"
                    : "bg-[var(--paper-subtle)] text-[var(--ink-secondary)]"
                )}
              >
                {article.isOfficialAnnouncement && <ShieldCheck className="h-3 w-3" />}
                {article.sourceName}
              </span>
              {article.importanceLevel === "critical" && (
                <span className="rounded-full bg-[var(--accent-alert-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent-alert)]">
                  Breaking
                </span>
              )}
              <span
                suppressHydrationWarning
                className="text-[var(--ink-muted)]"
              >
                {formatRelativeTime(article.publishedAt)}
              </span>
            </div>

            <a
              href={article.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="editorial-display block text-2xl font-semibold text-[var(--ink)] transition group-hover:text-[var(--accent-eucalyptus)] sm:text-[1.9rem]"
            >
              {article.title}
            </a>

            {(article.shortSummary || article.excerpt) && (
              <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                {article.shortSummary || article.excerpt}
              </p>
            )}

            {(article.affectedVisas.length > 0 || article.relevantStates.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {article.affectedVisas.map((v) => (
                  <span
                    key={v}
                    className="rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink)]"
                  >
                    Subclass {v}
                  </span>
                ))}
                {article.relevantStates.map((st) => (
                  <span
                    key={st}
                    className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-eucalyptus)]"
                  >
                    {st}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[var(--rule)] pt-4 text-xs">
            <span className="capitalize text-[var(--ink-muted)]">
              {article.primaryCategorySlug.replace(/-/g, " ")}
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
              >
                {saved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent-eucalyptus)]" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    Save
                  </>
                )}
              </button>
              <a
                href={article.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] transition hover:text-[var(--accent-eucalyptus)]"
              >
                Read full story
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (effectiveVariant === "wire") {
    return (
      <article className="group border-b border-[var(--rule)] py-3 last:border-b-0">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
          <span className="font-medium">{article.sourceName}</span>
          <span suppressHydrationWarning>{formatRelativeTime(article.publishedAt)}</span>
        </div>
        <a
          href={article.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 block text-sm font-semibold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent-eucalyptus)]"
        >
          {article.title}
        </a>
      </article>
    );
  }

  // Modern Clean Editorial Card
  return (
    <article className="modern-card modern-card-hover group flex flex-col overflow-hidden">
      {showImage && (
        <a
          href={article.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative block aspect-[16/10] w-full overflow-hidden bg-[var(--paper-subtle)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.imageUrl}
            alt={article.title}
            loading="lazy"
            decoding="async"
            onError={() => setFailedImageUrl(article.imageUrl ?? null)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </a>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold",
                article.isOfficialAnnouncement || article.isMigrationRelated
                  ? "bg-[var(--accent-eucalyptus-soft)] text-[var(--accent-eucalyptus)]"
                  : "bg-[var(--paper-subtle)] text-[var(--ink-secondary)]"
              )}
            >
              {article.isOfficialAnnouncement && <ShieldCheck className="h-3 w-3" />}
              {article.sourceName}
            </span>
            <span suppressHydrationWarning className="text-[var(--ink-muted)]">
              {formatRelativeTime(article.publishedAt)}
            </span>
          </div>

          <a
            href={article.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-headline block text-[1.08rem] font-semibold text-[var(--ink)] transition group-hover:text-[var(--accent-eucalyptus)]"
          >
            {article.title}
          </a>

          {(article.shortSummary || article.excerpt) && (
            <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              {article.shortSummary || article.excerpt}
            </p>
          )}

          {(article.affectedVisas.length > 0 || article.relevantStates.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {article.affectedVisas.slice(0, 2).map((v) => (
                <span
                  key={v}
                  className="rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink)]"
                >
                  SC {v}
                </span>
              ))}
              {article.relevantStates.slice(0, 2).map((st) => (
                <span
                  key={st}
                  className="rounded-full bg-[var(--accent-eucalyptus-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-eucalyptus)]"
                >
                  {st}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[var(--rule)] pt-3 text-[11px]">
          <span className="capitalize text-[var(--ink-muted)]">
            {article.primaryCategorySlug.replace(/-/g, " ")}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
            >
              {saved ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--accent-eucalyptus)]" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  Save
                </>
              )}
            </button>
            <a
              href={article.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-[var(--ink)] transition hover:text-[var(--accent-eucalyptus)]"
            >
              Read
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
