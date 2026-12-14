import React from "react";
import type { Metadata } from "next";
import { WorkspaceClient } from "@/components/WorkspaceClient";

export const metadata: Metadata = {
  title: "Professional Migration Research Workspace",
  robots: { index: false, follow: false },
};

export default function ResearchWorkspacePage() {
  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Practitioner Desk
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)]">
          Professional Migration Research Workspace
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Curated research library, bookmarked policy dossiers, visa &amp; occupation watchlists,
          internal team notes, and statutory deadline calendar.
        </p>
      </header>
      <WorkspaceClient defaultTab="all" />
    </div>
  );
}
