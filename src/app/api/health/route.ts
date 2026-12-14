import { NextResponse } from "next/server";
import { getDatabaseStatus, loadStore } from "@/lib/store";
import { isGeminiConfigured } from "@/lib/gemini";

export async function GET() {
  const dbStatus = getDatabaseStatus();
  const store = loadStore();
  const enabledSources = store.sources.filter((s) => s.isEnabled).length;
  const healthySources = Object.values(store.sourceHealth).filter((h) => h.status === "healthy").length;

  return NextResponse.json({
    status: "ok",
    appName: store.settings.appName,
    timestamp: new Date().toISOString(),
    database: dbStatus,
    ai: {
      geminiConfigured: isGeminiConfigured(),
      configuredModel: store.settings.geminiModel,
      embeddingModel: store.settings.geminiEmbeddingModel,
    },
    ingestion: {
      enabledSources,
      healthySources,
      totalArticlesCached: store.articles.length,
      lastSuccessfulSyncAt: store.lastSuccessfulSyncAt ?? null,
    },
  });
}
