import React from "react";
import { HomeDashboard } from "@/components/HomeDashboard";
import {
  getApplicationSettings,
  getDatabaseStatus,
  getLiveSyncStatus,
  getRecentArticles,
  loadStore,
} from "@/lib/store";
import { ensureFreshNews } from "@/lib/ingestion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Automatically sync live Australian RSS feeds whenever Neon DB is older than 5 minutes
  try {
    await ensureFreshNews({ maxAgeMs: 5 * 60 * 1000, timeoutMs: 6_500 });
  } catch {
    // Never crash homepage if external network is temporarily unreachable
  }

  const [settings, articles, syncStatus] = await Promise.all([
    getApplicationSettings(),
    getRecentArticles(60),
    getLiveSyncStatus(),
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
      lastSuccessfulSyncAt={syncStatus.lastSuccessfulSyncAt ?? updatedStore.lastSuccessfulSyncAt ?? null}
      databaseMode={dbStatus.mode}
    />
  );
}
