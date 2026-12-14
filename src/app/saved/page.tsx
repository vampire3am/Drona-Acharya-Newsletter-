import React from "react";
import type { Metadata } from "next";
import { WorkspaceClient } from "@/components/WorkspaceClient";

export const metadata: Metadata = {
  title: "Saved Articles",
  robots: { index: false, follow: false },
};

export default function SavedArticlesPage() {
  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-ochre)]">Reading List</span>
        <h1 className="editorial-display mt-1 text-3xl font-bold text-[var(--ink)]">
          Saved Articles &amp; Bookmarks
        </h1>
      </header>
      <WorkspaceClient defaultTab="saved" />
    </div>
  );
}
