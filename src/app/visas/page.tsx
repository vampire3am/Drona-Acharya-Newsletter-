import React from "react";
import type { Metadata } from "next";
import { loadStore } from "@/lib/store";
import { VisaExplorerClient } from "@/components/VisaExplorerClient";

export const metadata: Metadata = {
  title: "Visa Intelligence Database",
  description:
    "Dynamic Australian visa database covering Subclasses 189, 190, 491, 191, 482, 186, 494, 500, 485, 858, Partner, Visitor, Parent, and Bridging visas.",
};

export default function VisasPage() {
  const store = loadStore();
  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
          Verified Australian Subclass Reference
        </span>
        <h1 className="editorial-display mt-1.5 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          Australian Visa Intelligence Database
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Compare permanent, temporary, provisional, bridging, and closed legacy subclasses side by
          side. Every subclass dossier links directly to its authoritative{" "}
          <span className="font-mono text-xs">immi.homeaffairs.gov.au</span> specification.
        </p>
      </header>

      <VisaExplorerClient visas={store.visas} />
    </div>
  );
}
