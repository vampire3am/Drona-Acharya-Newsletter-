import React from "react";
import { HomeDashboard } from "@/components/HomeDashboard";
import { getApplicationSettings, getDatabaseStatus, getRecentArticles, loadStore } from "@/lib/store";
import { runLiveIngestion } from "@/lib/ingestion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const store = loadStore();

  // If no articles have been synced yet on cold boot, run a fast initial live RSS sync (non-AI to stay snappy)
  if (store.articles.length === 0) {
    try {
      await Promise.race([
        runLiveIngestion({ tier: "breaking", enrichWithAi: false }),
        new Promise((resolve) => setTimeout(resolve, 6000)),
      ]);
    } catch {
      // Never crash homepage if external network is temporarily unreachable
    }
  }

  const [settings, articles] = await Promise.all([
    getApplicationSettings(),
    getRecentArticles(60),
  ]);
  const updatedStore = loadStore();
  const dbStatus = getDatabaseStatus();

  return (
    <HomeDashboard
      settings={settings}
      articles={articles}
      policies={updatedStore.policyChanges}
      states={updatedStore.states}
      latestBriefing={updatedStore.reports[0] ?? null}
      sourceHealth={updatedStore.sourceHealth}
      enabledSourcesCount={updatedStore.sources.filter((s) => s.isEnabled).length}
      lastSuccessfulSyncAt={updatedStore.lastSuccessfulSyncAt ?? null}
      databaseMode={dbStatus.mode}
    />
  );
}
