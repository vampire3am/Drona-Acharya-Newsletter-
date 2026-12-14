import { NextResponse } from "next/server";
import { getRecentArticles, loadStore } from "@/lib/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const migrationOnly = searchParams.get("migrationOnly") === "true";
  const officialOnly = searchParams.get("officialOnly") === "true";
  const breakingOnly = searchParams.get("breakingOnly") === "true";
  const state = searchParams.get("state");
  const visa = searchParams.get("visa");
  const limit = Math.min(Number(searchParams.get("limit") || 40), 100);

  let items = await getRecentArticles(200);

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

  const store = loadStore();

  // Build developing story clusters
  const clusterMap = new Map<string, typeof items>();
  for (const article of items) {
    const key = article.clusterKey || article.id;
    const list = clusterMap.get(key) ?? [];
    list.push(article);
    clusterMap.set(key, list);
  }

  return NextResponse.json({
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
    lastSuccessfulSyncAt: store.lastSuccessfulSyncAt ?? null,
  });
}
