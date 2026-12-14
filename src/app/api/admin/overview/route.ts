import { NextResponse } from "next/server";
import { canAccessAdmin, getCurrentUser } from "@/lib/auth";
import { getDatabaseStatus, loadStore } from "@/lib/store";
import { isGeminiConfigured } from "@/lib/gemini";

export async function GET() {
  const user = await getCurrentUser();
  if (!canAccessAdmin(user)) {
    return NextResponse.json({ error: "Editor or Administrator access required." }, { status: 403 });
  }

  const store = loadStore();
  const totalTokensToday = store.aiUsage
    .filter((u) => u.createdAt.startsWith(new Date().toISOString().slice(0, 10)))
    .reduce((sum, u) => sum + u.totalTokens, 0);

  return NextResponse.json({
    database: getDatabaseStatus(),
    geminiConfigured: isGeminiConfigured(),
    settings: store.settings,
    stats: {
      totalUsers: store.users.length,
      totalArticles: store.articles.length,
      totalMigrationArticles: store.articles.filter((a) => a.isMigrationRelated).length,
      totalSources: store.sources.length,
      enabledSources: store.sources.filter((s) => s.isEnabled).length,
      totalPolicies: store.policyChanges.length,
      pendingPolicyReviews: store.policyChanges.filter(
        (p) => p.verificationStatus === "pending_human_review"
      ).length,
      totalTokensToday,
      lastSuccessfulSyncAt: store.lastSuccessfulSyncAt ?? null,
    },
    users: store.users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
    })),
    ingestionJobs: store.ingestionJobs.slice(0, 20),
    aiUsage: store.aiUsage.slice(0, 25),
    auditLogs: store.auditLogs.slice(0, 30),
    sources: store.sources.map((s) => ({
      ...s,
      health: store.sourceHealth[s.slug] ?? null,
    })),
    policies: store.policyChanges,
  });
}
