import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getApplicationSettings, loadStore, recordAiUsage } from "./store";
import { wrapUntrustedSourceContent } from "./security";

export const ArticleEnrichmentSchema = z.object({
  shortSummary: z.string().min(10).max(500),
  detailedSummary: z.string().min(10).max(2000),
  keyTakeaways: z.array(z.string()).max(6),
  primaryCategorySlug: z.string(),
  isMigrationRelated: z.boolean(),
  importanceLevel: z.enum(["critical", "high", "moderate", "informational"]),
  affectedVisas: z.array(z.string()).default([]),
  affectedOccupations: z.array(z.string()).default([]),
  relevantStates: z.array(z.string()).default([]),
  announcementDate: z.string().nullable().optional(),
  effectiveDate: z.string().nullable().optional(),
  uncertaintyNotes: z.string().nullable().optional(),
});

export type ArticleEnrichment = z.infer<typeof ArticleEnrichmentSchema>;

export const PolicyDiffSchema = z.object({
  isMeaningfulPolicyChange: z.boolean(),
  headline: z.string(),
  previousRule: z.string(),
  newRule: z.string(),
  affectedVisaSubclasses: z.array(z.string()).default([]),
  affectedApplicants: z.string(),
  effectiveDate: z.string(),
  practicalImplications: z.string(),
  priority: z.enum(["critical", "high", "moderate", "informational"]),
  legalStatus: z.enum([
    "proposed",
    "announced",
    "enacted",
    "in_effect",
    "superseded",
    "withdrawn",
    "unconfirmed",
  ]),
});

export type PolicyDiffAnalysis = z.infer<typeof PolicyDiffSchema>;

let resolvedVertexMode: boolean | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function buildClients(): Array<{ client: GoogleGenAI; isVertex: boolean }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return [];

  const mode = (process.env.GEMINI_API_MODE || "auto").toLowerCase();
  if (mode === "vertex") {
    return [{ client: new GoogleGenAI({ vertexai: true, apiKey }), isVertex: true }];
  }
  if (mode === "aistudio") {
    return [{ client: new GoogleGenAI({ apiKey }), isVertex: false }];
  }
  if (resolvedVertexMode !== null) {
    return [
      {
        client: resolvedVertexMode
          ? new GoogleGenAI({ vertexai: true, apiKey })
          : new GoogleGenAI({ apiKey }),
        isVertex: resolvedVertexMode,
      },
    ];
  }

  // Auto mode: try standard Gemini API first (supports both AIza and AQ. keys), then Vertex Express fallback
  return [
    { client: new GoogleGenAI({ apiKey }), isVertex: false },
    { client: new GoogleGenAI({ vertexai: true, apiKey }), isVertex: true },
  ];
}

function isWithinDailyTokenBudget(budget: number): boolean {
  const store = loadStore();
  const today = new Date().toISOString().slice(0, 10);
  const usedToday = store.aiUsage
    .filter((u) => u.createdAt.startsWith(today))
    .reduce((sum, u) => sum + u.totalTokens, 0);
  return usedToday < budget;
}

export async function generateGeminiText(params: {
  feature: string;
  systemInstruction: string;
  prompt: string;
  jsonMode?: boolean;
  useGoogleSearch?: boolean;
  temperature?: number;
}): Promise<{
  ok: true;
  text: string;
  model: string;
  groundingSources: Array<{ title: string; url: string }>;
} | { ok: false; error: string }> {
  if (!isGeminiConfigured()) {
    return { ok: false, error: "GEMINI_API_KEY is not configured on the server." };
  }

  const settings = await getApplicationSettings();
  if (!isWithinDailyTokenBudget(settings.dailyAiTokenBudget)) {
    return { ok: false, error: "Daily AI token budget limit reached. Adjust in Admin Settings." };
  }

  const model = settings.geminiModel || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const candidates = buildClients();
  let lastError = "Unable to connect to Gemini API";

  // Build attempt configurations: if Google Search grounding hits free-tier quota, retry cleanly without search tool
  const wantGrounding = Boolean(params.useGoogleSearch && settings.enableWebGrounding && !params.jsonMode);
  const groundingAttempts = wantGrounding ? [true, false] : [false];

  for (const { client, isVertex } of candidates) {
    for (const withGrounding of groundingAttempts) {
      const start = Date.now();
      try {
        const config: Record<string, unknown> = {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.2,
        };
        if (params.jsonMode) {
          config.responseMimeType = "application/json";
        }
        if (withGrounding) {
          config.tools = [{ googleSearch: {} }];
        }

        const response = await client.models.generateContent({
          model,
          contents: params.prompt,
          config,
        });

        resolvedVertexMode = isVertex;
        const latencyMs = Date.now() - start;
        const usage = response.usageMetadata;

        await recordAiUsage({
          feature: params.feature,
          model,
          promptTokens: usage?.promptTokenCount ?? 0,
          outputTokens: usage?.candidatesTokenCount ?? 0,
          totalTokens: usage?.totalTokenCount ?? 0,
          latencyMs,
          success: true,
        });

        const groundingSources: Array<{ title: string; url: string }> = [];
        const chunks =
          response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const chunk of chunks) {
          if (chunk.web?.uri) {
            groundingSources.push({
              title: chunk.web.title || chunk.web.uri,
              url: chunk.web.uri,
            });
          }
        }

        return {
          ok: true,
          text: response.text ?? "",
          model,
          groundingSources,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        lastError = msg;
        await recordAiUsage({
          feature: params.feature,
          model,
          promptTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          latencyMs: Date.now() - start,
          success: false,
        });
      }
    }
  }

  return { ok: false, error: lastError };
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  if (!isGeminiConfigured()) return null;
  const settings = await getApplicationSettings();
  const model =
    settings.geminiEmbeddingModel || process.env.GEMINI_EMBEDDING_MODEL || "text-embedding-004";
  const candidates = buildClients();

  for (const { client } of candidates) {
    try {
      const res = await client.models.embedContent({
        model,
        contents: text.slice(0, 4000),
      });
      const values = res.embeddings?.[0]?.values;
      if (values && values.length > 0) {
        return values;
      }
    } catch {
      // Try next client mode
    }
  }
  return null;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export async function enrichArticleWithGemini(input: {
  title: string;
  excerpt: string;
  sourceName: string;
  defaultCategorySlug: string;
}): Promise<ArticleEnrichment | null> {
  const safeContent = wrapUntrustedSourceContent(
    input.sourceName,
    `Title: ${input.title}\nExcerpt: ${input.excerpt}`
  );

  const result = await generateGeminiText({
    feature: "article_enrichment",
    jsonMode: true,
    temperature: 0.1,
    systemInstruction: [
      "You are an Australian news and migration intelligence analyst for Samir's Newsletter.",
      "Return ONLY valid JSON matching the exact schema requested.",
      "NEVER invent facts, visa numbers, statistics, or dates not present in the source excerpt.",
      "If dates are absent, set them to null.",
      "Assign importanceLevel conservatively: 'critical' only for major enacted legislation, emergency warnings, or immediate visa/border rule changes.",
    ].join(" "),
    prompt: `${safeContent}

Return JSON with keys:
- shortSummary (1-2 factual sentences)
- detailedSummary (3-4 factual sentences based strictly on the provided text)
- keyTakeaways (array of 2-4 concise factual bullet strings)
- primaryCategorySlug (choose best match from: breaking-news, migration-intelligence, permanent-residency, visa-intelligence, state-nomination, occupation-skills, international-students, education, government-politics, law-legislation, economy, banking-finance, taxation-superannuation, jobs-employment, business-investment, property-housing, healthcare, science-technology, artificial-intelligence, cybersecurity, agriculture, mining-resources, energy, environment-climate, transport-infrastructure, travel-tourism, aviation, sports, entertainment, crime-public-safety, weather-emergency, international-affairs, lifestyle-culture, community-news, cost-of-living; default "${input.defaultCategorySlug}")
- isMigrationRelated (boolean)
- importanceLevel ("critical" | "high" | "moderate" | "informational")
- affectedVisas (array of Australian visa subclass numbers mentioned, e.g. ["482","189"], or [])
- affectedOccupations (array of occupation names mentioned, or [])
- relevantStates (array of Australian state codes mentioned: NSW, VIC, QLD, WA, SA, TAS, ACT, NT, or [])
- announcementDate (ISO date string or null)
- effectiveDate (ISO date string or null)
- uncertaintyNotes (string noting what requires official verification, or null)`,
  });

  if (!result.ok) return null;

  try {
    const parsed = JSON.parse(result.text);
    const validated = ArticleEnrichmentSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

export async function analyzePolicyDiffWithGemini(input: {
  sourceName: string;
  url: string;
  previousText: string;
  currentText: string;
}): Promise<PolicyDiffAnalysis | null> {
  const prevWrapped = wrapUntrustedSourceContent(`${input.sourceName} (PREVIOUS)`, input.previousText, 3000);
  const currWrapped = wrapUntrustedSourceContent(`${input.sourceName} (CURRENT)`, input.currentText, 3000);

  const result = await generateGeminiText({
    feature: "policy_diff",
    jsonMode: true,
    temperature: 0.1,
    systemInstruction: [
      "You are an Australian migration legislation and government policy change detector.",
      "Compare PREVIOUS vs CURRENT text snapshots of an official Australian government page.",
      "Ignore purely cosmetic navigation, footer, or timestamp differences.",
      "NEVER present proposed policy as effective law. Use 'Not Yet Confirmed' or 'Unknown' if a detail is not explicitly stated.",
    ].join(" "),
    prompt: `Official URL: ${input.url}
${prevWrapped}
${currWrapped}

Return ONLY valid JSON:
{
  "isMeaningfulPolicyChange": boolean,
  "headline": string,
  "previousRule": string,
  "newRule": string,
  "affectedVisaSubclasses": string[],
  "affectedApplicants": string,
  "effectiveDate": string,
  "practicalImplications": string,
  "priority": "critical" | "high" | "moderate" | "informational",
  "legalStatus": "proposed" | "announced" | "enacted" | "in_effect" | "superseded" | "withdrawn" | "unconfirmed"
}`,
  });

  if (!result.ok) return null;
  try {
    const parsed = JSON.parse(result.text);
    const validated = PolicyDiffSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}
