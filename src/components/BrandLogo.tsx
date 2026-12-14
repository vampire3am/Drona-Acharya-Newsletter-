"use client";

import React from "react";
import Link from "next/link";

interface BrandLogoProps {
  appName: string;
  tagline?: string;
  logoUrl?: string;
  compact?: boolean;
}

export function BrandLogo({
  appName,
  tagline,
  logoUrl = "/logo.jpg",
  compact = false,
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      className="group inline-flex shrink-0 items-center gap-2.5 focus:outline-none"
    >
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--rule)] bg-white shadow-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl || "/logo.jpg"}
          alt={`${appName} emblem`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col">
        <span className="editorial-display whitespace-nowrap text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
          {appName}
        </span>
        {!compact && (
          <span className="hidden text-[11px] font-medium text-[var(--ink-muted)] xl:block">
            {tagline || "Australian News, Migration & AI Intelligence"}
          </span>
        )}
      </div>
    </Link>
  );
}
