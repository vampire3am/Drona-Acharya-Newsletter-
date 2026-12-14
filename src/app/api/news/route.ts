import { NextResponse } from "next/server";
import { getLiveSyncStatus, getRecentArticles } from "@/lib/store";
import { ensureFreshNews } from "@/lib/ingestion";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const migrationOnly = searchParams.get("migrationOnly") === "true";
  const officialOnly = searchParams.get("officialOnly") === "true";
  const breakingOnly = searchParams.get("breakingOnly") === "true";
  const state = searchParams.get("state");
  const visa = searchParams.get("visa");
  const autoSync = searchParams.get("autoSync") !== "false";
  const forceSync = searchParams.get("forceSync") === "true";
  const limit = Math.min(Number(searchParams.get("limit") || 40), 100);

  let syncedNow = false;
  if (autoSync) {
    try {
      const syncResult = await ensureFreshNews({
        maxAgeMs: forceSync ? 60_000 : 5 * 60 * 1000,
        timeoutMs: 7_500,
      });
      syncedNow = syncResult.synced;
    } catch {
      // Never fail API response if upstream RSS is temporarily unavailable
    }
  }

  let [items, syncStatus] = await Promise.all([
    getRecentArticles(200),
    getLiveSyncStatus(),
  ]);

  if (category && category !== "all") {
    items = items.filter(
      (a) =>
        a.primaryCategorySlug === category ||
        a.secondaryCategories.includes(category)
    );
  }
  if (migrationOnly) items = items.filter((a) => a.isMigrationRelated);
  if (officialOnly) items = items.filter((a) => a.isOfficialAnnouncement);
  if (breakingOnly) items = items.filter((a) => a.isBreaking);
  if (state) items = items.filter((a) => a.relevantStates.includes(state.toUpperCase()));
  if (visa) items = items.filter((a) => a.affectedVisas.includes(visa));

  // Build developing story clusters
  const clusterMap = new Map<string, typeof items>();
  for (const article of items) {
    const key = article.clusterKey || article.id;
    const list = clusterMap.get(key) ?? [];
    list.push(article);
    clusterMap.set(key, list);
  }

  return NextResponse.json(
    {
      articles: items.slice(0, limit),
      total: items.length,
      clusters: Array.from(clusterMap.entries())
        .filter(([, group]) => group.length > 1)
        .map(([clusterKey, group]) => ({
          clusterKey,
          headline: group[0].title,
          articleCount: group.length,
          sources: Array.from(new Set(group.map((g) => g.sourceName))),
          articles: group,
        })),
      lastSuccessfulSyncAt: syncStatus.lastSuccessfulSyncAt,
      syncedNow,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
