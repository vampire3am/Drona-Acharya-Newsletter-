import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SearchClient } from "@/components/SearchClient";

export const metadata: Metadata = {
  title: "Advanced Search",
  description: "Hybrid keyword and semantic search across Australian news, migration policies, visas, states, and legislation.",
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading search...</div>}>
      <SearchClient />
    </Suspense>
  );
}
