import { NextResponse } from "next/server";
import { loadStore } from "@/lib/store";
import { cosineSimilarity, generateEmbedding, isGeminiConfigured } from "@/lib/gemini";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const mode = searchParams.get("mode") || "hybrid"; // keyword | semantic | hybrid
  const dateRange = searchParams.get("dateRange") || "all"; // today | 24h | 7d | 30d | all
  const officialOnly = searchParams.get("officialOnly") === "true";
  const migrationOnly = searchParams.get("migrationOnly") === "true";
  const breakingOnly = searchParams.get("breakingOnly") === "true";
  const category = searchParams.get("category") || "all";
  const state = searchParams.get("state") || "all";

  const store = loadStore();
  const qLower = q.toLowerCase();
  const tokens = qLower.split(/\s+/).filter((t) => t.length >= 2);

  const now = Date.now();
  const cutoffMs =
    dateRange === "today" || dateRange === "24h"
      ? now - 24 * 60 * 60 * 1000
      : dateRange === "7d"
        ? now - 7 * 24 * 60 * 60 * 1000
        : dateRange === "30d"
          ? now - 30 * 24 * 60 * 60 * 1000
          : 0;

  let queryEmbedding: number[] | null = null;
  if (q && (mode === "semantic" || mode === "hybrid") && isGeminiConfigured()) {
    queryEmbedding = await generateEmbedding(q);
  }

  const scoreText = (haystack: string): number => {
    if (!qLower) return 1;
    const lower = haystack.toLowerCase();
    let score = 0;
    if (lower.includes(qLower)) score += 5;
    for (const token of tokens) {
      if (lower.includes(token)) score += 2;
    }
    return score;
  };

  // Articles
  const articleResults = store.articles
    .filter((a) => {
      if (cutoffMs && new Date(a.publishedAt).getTime() < cutoffMs) return false;
      if (officialOnly && !a.isOfficialAnnouncement) return false;
      if (migrationOnly && !a.isMigrationRelated) return false;
      if (breakingOnly && !a.isBreaking) return false;
      if (category !== "all" && a.primaryCategorySlug !== category) return false;
      if (state !== "all" && !a.relevantStates.includes(state)) return false;
      return true;
    })
    .map((a) => {
      const kwScore = scoreText(
        `${a.title} ${a.excerpt} ${a.shortSummary || ""} ${a.sourceName} ${a.affectedVisas.join(" ")} ${a.relevantStates.join(" ")}`
      );
      const semScore =
        queryEmbedding && a.embedding ? cosineSimilarity(queryEmbedding, a.embedding) * 10 : 0;
      const totalScore = mode === "semantic" ? semScore + kwScore * 0.3 : kwScore + semScore;
      return { item: a, score: totalScore };
    })
    .filter((r) => (qLower ? r.score > 0 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, 25)
    .map((r) => r.item);

  // Policies
  const policyResults = store.policyChanges
    .map((p) => ({
      item: p,
      score: scoreText(
        `${p.headline} ${p.category} ${p.officialSource} ${p.previousRule} ${p.newRule} ${p.affectedVisaSubclasses.join(" ")}`
      ),
    }))
    .filter((r) => (qLower ? r.score > 0 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((r) => r.item);

  // Visas
  const visaResults = store.visas
    .map((v) => ({
      item: v,
      score: scoreText(`${v.subclass} ${v.name} ${v.category} ${v.overview} ${v.prPathways}`),
    }))
    .filter((r) => (qLower ? r.score > 0 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((r) => r.item);

  // States
  const stateResults = store.states
    .map((s) => ({
      item: s,
      score: scoreText(
        `${s.stateCode} ${s.stateName} ${s.subclass190Info} ${s.subclass491Info} ${s.prioritySectors.join(" ")}`
      ),
    }))
    .filter((r) => (qLower ? r.score > 0 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((r) => r.item);

  // Occupations
  const occupationResults = store.occupations
    .map((o) => ({
      item: o,
      score: scoreText(
        `${o.code} ${o.title} ${o.industry} ${o.assessingAuthorityCode} ${o.applicableLists.join(" ")}`
      ),
    }))
    .filter((r) => (qLower ? r.score > 0 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((r) => r.item);

  // Legislation
  const legislationResults = store.legislation
    .map((l) => ({
      item: l,
      score: scoreText(`${l.registerId} ${l.title} ${l.summary}`),
    }))
    .filter((r) => (qLower ? r.score > 0 : true))
    .slice(0, 6)
    .map((r) => r.item);

  return NextResponse.json({
    query: q,
    mode,
    semanticEmbeddingActive: Boolean(queryEmbedding),
    results: {
      articles: articleResults,
      policies: policyResults,
      visas: visaResults,
      states: stateResults,
      occupations: occupationResults,
      legislation: legislationResults,
    },
  });
}
