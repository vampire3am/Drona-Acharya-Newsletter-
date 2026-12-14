import crypto from "crypto";
import { loadStore, saveStore, type StoredReport } from "./store";
import { generateGeminiText, isGeminiConfigured } from "./gemini";
import { formatAuDateTime } from "./utils";

export const REPORT_TYPES = [
  { id: "morning_briefing", label: "Australian Morning Briefing" },
  { id: "daily_migration", label: "Daily Migration Intelligence Report" },
  { id: "daily_pr_visa", label: "Daily PR & Visa Update" },
  { id: "state_nomination", label: "State Nomination Report" },
  { id: "weekly_policy", label: "Weekly Migration Policy Review" },
  { id: "weekly_national", label: "Weekly Australian National News Report" },
  { id: "monthly_trends", label: "Monthly Migration Trends Report" },
] as const;

export async function generateIntelligenceReport(reportType: string): Promise<StoredReport> {
  const store = loadStore();
  const typeMeta = REPORT_TYPES.find((t) => t.id === reportType) ?? {
    id: reportType,
    label: "Custom Australian Intelligence Report",
  };

  const isMigrationFocus =
    reportType.includes("migration") ||
    reportType.includes("pr") ||
    reportType.includes("state") ||
    reportType.includes("policy");

  const relevantArticles = store.articles
    .filter((a) => (isMigrationFocus ? a.isMigrationRelated || a.isOfficialAnnouncement : true))
    .slice(0, 15);

  const fallbackArticles = relevantArticles.length > 0 ? relevantArticles : store.articles.slice(0, 12);
  const recentPolicies = store.policyChanges.slice(0, 6);

  const citations = [
    ...fallbackArticles.map((a) => ({
      title: a.title,
      url: a.canonicalUrl,
      source: a.sourceName,
      publishedAt: a.publishedAt,
    })),
    ...recentPolicies.map((p) => ({
      title: p.headline,
      url: p.officialReferenceUrl,
      source: p.officialSource,
      publishedAt: p.effectiveDate,
    })),
  ].slice(0, 18);

  const generatedAt = new Date().toISOString();
  const dateLabel = formatAuDateTime(generatedAt);

  if (isGeminiConfigured() && (fallbackArticles.length > 0 || recentPolicies.length > 0)) {
    const contextText = [
      "=== VERIFIED INGESTED ARTICLES ===",
      ...fallbackArticles.map(
        (a, i) =>
          `[${i + 1}] (${a.sourceName} | ${a.publishedAt} | ${a.primaryCategorySlug}) ${a.title} — ${a.shortSummary || a.excerpt} [URL: ${a.canonicalUrl}]`
      ),
      "=== TRACKED POLICY RECORDS ===",
      ...recentPolicies.map(
        (p, i) =>
          `[P${i + 1}] (${p.officialSource} | Status: ${p.legalStatus} | Effective: ${p.effectiveDate}) ${p.headline}: ${p.newRule} [URL: ${p.officialReferenceUrl}]`
      ),
    ].join("\n");

    const aiRes = await generateGeminiText({
      feature: "intelligence_report",
      jsonMode: true,
      temperature: 0.2,
      systemInstruction: [
        "You are the Chief Intelligence Editor for Samir's Newsletter (Australian News & Migration Intelligence Platform).",
        "Synthesise ONLY the provided ingested articles and verified policy records.",
        "NEVER fabricate statistics, invitation rounds, dates, or government announcements.",
        "If no new records exist for a section, explicitly state that no new verified updates were ingested for that period.",
      ].join(" "),
      prompt: `Generate a structured "${typeMeta.label}" as of ${dateLabel}.
Source material:
${contextText}

Return ONLY valid JSON:
{
  "executiveSummary": string (3-5 sentences),
  "sections": [
    { "heading": "Important Developments", "content": string, "bullets": string[] },
    { "heading": "Migration & Policy Updates", "content": string, "bullets": string[] },
    { "heading": "Deadlines & Verification Steps", "content": string, "bullets": string[] },
    { "heading": "Practical Implications", "content": string, "bullets": string[] }
  ]
}`,
    });

    if (aiRes.ok) {
      try {
        const parsed = JSON.parse(aiRes.text) as {
          executiveSummary?: string;
          sections?: Array<{ heading: string; content: string; bullets: string[] }>;
        };
        if (parsed.executiveSummary && Array.isArray(parsed.sections)) {
          const report: StoredReport = {
            id: crypto.randomUUID(),
            reportType: typeMeta.id,
            title: `${typeMeta.label} — ${dateLabel}`,
            executiveSummary: parsed.executiveSummary,
            sections: parsed.sections,
            citations,
            modelUsed: aiRes.model,
            generatedAt,
          };
          store.reports.unshift(report);
          store.reports = store.reports.slice(0, 50);
          saveStore(store);
          return report;
        }
      } catch {
        // Fallback to deterministic report below
      }
    }
  }

  // Deterministic source-grounded report (zero fabrication)
  const report: StoredReport = {
    id: crypto.randomUUID(),
    reportType: typeMeta.id,
    title: `${typeMeta.label} — ${dateLabel}`,
    executiveSummary:
      fallbackArticles.length > 0
        ? `Compiled from ${fallbackArticles.length} live ingested Australian source items and ${recentPolicies.length} tracked official policy records as of ${dateLabel}. All items retain direct source attribution and timestamps.`
        : `Generated at ${dateLabel}. No live articles have been ingested yet — run a live sync from the Administration Panel or Sources Registry to populate live publisher feeds. Verified official migration policy records are included below.`,
    sections: [
      {
        heading: "Important Developments",
        content:
          fallbackArticles.length > 0
            ? "Latest verified items ingested from configured official and national Australian feeds:"
            : "No live RSS items ingested yet. Trigger a sync in Administration -> Ingestion.",
        bullets: fallbackArticles
          .slice(0, 6)
          .map((a) => `${a.title} (${a.sourceName}, ${formatAuDateTime(a.publishedAt)})`),
      },
      {
        heading: "Migration & Policy Updates",
        content: "Tracked Australian migration policy records and legal status classifications:",
        bullets: recentPolicies.map(
          (p) => `${p.headline} — Status: ${p.legalStatus.replace(/_/g, " ")} | Effective: ${p.effectiveDate}`
        ),
      },
      {
        heading: "Verification Steps & Disclaimer",
        content:
          "Always verify visa charges, processing times, occupation lists, and state nomination opening status directly on official .gov.au portals before making migration decisions.",
        bullets: [
          "Department of Home Affairs: https://immi.homeaffairs.gov.au",
          "Federal Register of Legislation: https://www.legislation.gov.au",
          "This briefing is for research and intelligence purposes only and is not individualised migration or legal advice.",
        ],
      },
    ],
    citations,
    modelUsed: "deterministic-grounded-compiler",
    generatedAt,
  };

  store.reports.unshift(report);
  store.reports = store.reports.slice(0, 50);
  saveStore(store);
  return report;
}
