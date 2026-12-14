import fs from "fs";
import path from "path";
import crypto from "crypto";
import { eq, desc } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import {
  DEFAULT_BRANDING_SETTINGS,
  OFFICIAL_LEGISLATION_CATALOG,
  OFFICIAL_OCCUPATION_CATALOG,
  OFFICIAL_SOURCE_REGISTRY,
  OFFICIAL_STATE_PROGRAMS,
  OFFICIAL_VISA_CATALOG,
  type DefaultBrandingSettings,
  type OccupationReference,
  type SourceSeed,
  type StateNominationReference,
  type VisaReference,
} from "./catalog";

export type UserRoleSlug =
  | "super_admin"
  | "admin"
  | "editor"
  | "migration_professional"
  | "research_analyst"
  | "registered_user"
  | "guest";

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRoleSlug;
  isActive: boolean;
  emailVerified: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface StoredArticle {
  id: string;
  sourceSlug: string;
  sourceName: string;
  sourceDomain: string;
  canonicalUrl: string;
  urlHash: string;
  contentHash: string;
  title: string;
  excerpt: string;
  shortSummary?: string;
  detailedSummary?: string;
  keyTakeaways: string[];
  author?: string;
  imageUrl?: string;
  primaryCategorySlug: string;
  secondaryCategories: string[];
  isOfficialAnnouncement: boolean;
  isMigrationRelated: boolean;
  isBreaking: boolean;
  importanceLevel: "critical" | "high" | "moderate" | "informational";
  affectedVisas: string[];
  affectedOccupations: string[];
  relevantStates: string[];
  announcementDate?: string;
  effectiveDate?: string;
  uncertaintyNotes?: string;
  reviewStatus: "auto_processed" | "pending_review" | "verified" | "flagged";
  publishedAt: string;
  ingestedAt: string;
  updatedAt: string;
  clusterKey?: string;
  embedding?: number[];
}

export interface StoredPolicyChange {
  id: string;
  headline: string;
  category: string;
  officialSource: string;
  officialReferenceUrl: string;
  announcementDate: string;
  publicationDate: string;
  effectiveDate: string;
  previousRule: string;
  newRule: string;
  affectedVisaSubclasses: string[];
  affectedApplicants: string;
  transitionalArrangements: string;
  practicalImplications: string;
  verificationSteps: string[];
  aiAnalysis?: string;
  priority: "critical" | "high" | "moderate" | "informational";
  legalStatus:
    | "proposed"
    | "announced"
    | "enacted"
    | "in_effect"
    | "superseded"
    | "withdrawn"
    | "unconfirmed";
  verificationStatus: "verified" | "pending_human_review" | "unconfirmed";
  lastCheckedAt: string;
  createdAt: string;
}

export interface StoredPolicySnapshot {
  url: string;
  sourceName: string;
  title: string;
  contentHash: string;
  normalizedText: string;
  versionNumber: number;
  capturedAt: string;
}

export interface StoredSourceHealth {
  sourceSlug: string;
  status: "healthy" | "degraded" | "offline" | "restricted";
  httpStatus?: number;
  latencyMs?: number;
  consecutiveFailures: number;
  lastError?: string;
  lastSuccessAt?: string;
  checkedAt: string;
}

export interface StoredIngestionJob {
  id: string;
  tier: string;
  status: "running" | "completed" | "partial" | "failed";
  sourcesProcessed: number;
  articlesIngested: number;
  articlesUpdated: number;
  duplicatesSkipped: number;
  errorMessage?: string;
  startedAt: string;
  finishedAt?: string;
}

export interface StoredBookmark {
  id: string;
  userId: string;
  itemType: "article" | "policy" | "visa" | "state" | "occupation" | "report";
  itemId: string;
  title: string;
  url: string;
  notes?: string;
  createdAt: string;
}

export interface StoredWatchlistItem {
  id: string;
  userId: string;
  itemType: "visa" | "occupation" | "state" | "keyword";
  itemKey: string;
  label: string;
  createdAt: string;
}

export interface StoredResearchNote {
  id: string;
  userId: string;
  title: string;
  body: string;
  tags: string[];
  isTeamShared: boolean;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAlertRule {
  id: string;
  userId: string;
  name: string;
  topicType: string;
  matchValue: string;
  channels: string[];
  frequency: "immediate" | "daily" | "weekly";
  isEnabled: boolean;
  createdAt: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  dedupeKey: string;
  title: string;
  body: string;
  severity: "critical" | "high" | "info";
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface StoredReport {
  id: string;
  reportType: string;
  title: string;
  executiveSummary: string;
  sections: Array<{ heading: string; content: string; bullets: string[] }>;
  citations: Array<{ title: string; url: string; source: string; publishedAt?: string }>;
  modelUsed?: string;
  generatedAt: string;
}

export interface StoredConversation {
  id: string;
  userId?: string;
  title: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    citations: Array<{ title: string; url: string; source: string; date?: string }>;
    modelUsed?: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAiUsage {
  id: string;
  feature: string;
  model: string;
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  success: boolean;
  createdAt: string;
}

export interface StoredAuditLog {
  id: string;
  actorEmail?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface StoredUserPreferences {
  userId: string;
  theme: "light" | "dark" | "system";
  pinnedCategories: string[];
  followedStates: string[];
  followedVisas: string[];
  digestFrequency: "immediate" | "daily" | "weekly";
  quietHoursStart?: string;
  quietHoursEnd?: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

export interface RuntimeStoreData {
  settings: DefaultBrandingSettings;
  users: StoredUser[];
  sources: SourceSeed[];
  sourceHealth: Record<string, StoredSourceHealth>;
  articles: StoredArticle[];
  policySnapshots: Record<string, StoredPolicySnapshot>;
  policyChanges: StoredPolicyChange[];
  visas: VisaReference[];
  states: StateNominationReference[];
  occupations: OccupationReference[];
  legislation: typeof OFFICIAL_LEGISLATION_CATALOG;
  ingestionJobs: StoredIngestionJob[];
  bookmarks: StoredBookmark[];
  watchlistItems: StoredWatchlistItem[];
  researchNotes: StoredResearchNote[];
  alertRules: StoredAlertRule[];
  notifications: StoredNotification[];
  reports: StoredReport[];
  conversations: StoredConversation[];
  aiUsage: StoredAiUsage[];
  auditLogs: StoredAuditLog[];
  userPreferences: Record<string, StoredUserPreferences>;
  lastSuccessfulSyncAt?: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "runtime-store.json");

let memoryStore: RuntimeStoreData | null = null;

function createInitialStore(): RuntimeStoreData {
  const now = new Date().toISOString();
  return {
    settings: { ...DEFAULT_BRANDING_SETTINGS },
    users: [],
    sources: JSON.parse(JSON.stringify(OFFICIAL_SOURCE_REGISTRY)),
    sourceHealth: {},
    articles: [],
    policySnapshots: {},
    policyChanges: [
      {
        id: "pol-sid-482-framework",
        headline: "Skills in Demand (Subclass 482) Three-Stream Employer Sponsorship Framework",
        category: "Employer-Sponsored Migration",
        officialSource: "Department of Home Affairs",
        officialReferenceUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skills-in-demand-visa-subclass-482",
        announcementDate: "2023-12-11 (Migration Strategy)",
        publicationDate: "2024-12-07 (Federal Register of Legislation)",
        effectiveDate: "2024-12-07",
        previousRule:
          "Temporary Skill Shortage (Subclass 482) with Short-Term, Medium-Term, and Labour Agreement streams; 2 years work experience generally required.",
        newRule:
          "Skills in Demand (Subclass 482) introducing Specialist Skills, Core Skills (linked to CSOL), and Labour Agreement streams with 1 year work experience requirement and updated mobility settings.",
        affectedVisaSubclasses: ["482", "186"],
        affectedApplicants: "Employer-sponsored temporary skilled workers and Australian sponsoring employers.",
        transitionalArrangements:
          "Existing Subclass 482 applications lodged prior to commencement assessed under applicable transitional legislative provisions. Verify exact instrument details on legislation.gov.au.",
        practicalImplications:
          "Broadens pathway to Subclass 186 TRT; Core Skills applicants must verify occupation presence on the current Core Skills Occupation List (CSOL) and applicable indexed income threshold.",
        verificationSteps: [
          "Verify occupation code on the current Core Skills Occupation List (CSOL) instrument.",
          "Confirm current indexed Core Skills Income Threshold (CSIT) and Specialist Skills Income Threshold (SSIT) on immi.homeaffairs.gov.au.",
          "Confirm current Migration Regulations 1994 Schedule 2 criteria on legislation.gov.au.",
        ],
        aiAnalysis:
          "Structural shift from legacy TSS streams to income- and CSOL-anchored employer sponsorship. Always verify annual 1 July threshold indexation.",
        priority: "high",
        legalStatus: "in_effect",
        verificationStatus: "verified",
        lastCheckedAt: now,
        createdAt: now,
      },
      {
        id: "pol-niv-858-framework",
        headline: "National Innovation Visa (Subclass 858) Replacing Legacy BIIP & Global Talent Settings",
        category: "Business & Innovation Pathways",
        officialSource: "Department of Home Affairs",
        officialReferenceUrl:
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/national-innovation-visa-858",
        announcementDate: "2024-05-14 (Federal Budget / Migration Strategy)",
        publicationDate: "2024-12-06",
        effectiveDate: "2024-12-06",
        previousRule:
          "Global Talent Visa (Subclass 858) alongside Business Innovation and Investment Program (Subclass 188).",
        newRule:
          "Subclass 188 closed to new applicants; Subclass 858 reformed as the invitation-only National Innovation Visa governed by Ministerial priority tiers.",
        affectedVisaSubclasses: ["858", "188"],
        affectedApplicants: "Global researchers, entrepreneurs, innovative investors, athletes, and creative talent.",
        transitionalArrangements:
          "Existing Subclass 188 holders retain access to eligible Subclass 888 pathways where criteria are met.",
        practicalImplications:
          "Prospective applicants must submit an EOI and receive a targeted invitation aligned to current Ministerial Direction priority tiers.",
        verificationSteps: [
          "Review current National Innovation Visa EOI guidance on immi.homeaffairs.gov.au.",
          "Check active Ministerial Direction priority order on Home Affairs website.",
        ],
        aiAnalysis:
          "Invitation-only permanent pathway requiring internationally recognised achievement rather than passive investment thresholds.",
        priority: "high",
        legalStatus: "in_effect",
        verificationStatus: "verified",
        lastCheckedAt: now,
        createdAt: now,
      },
      {
        id: "pol-art-transition",
        headline: "Administrative Review Tribunal (ART) Replacement of the Administrative Appeals Tribunal (AAT)",
        category: "Administrative Review & Courts",
        officialSource: "Administrative Review Tribunal / Attorney-General's Department",
        officialReferenceUrl: "https://www.art.gov.au",
        announcementDate: "2023-12-07",
        publicationDate: "2024-06-03 (ART Act 2024)",
        effectiveDate: "2024-10-14",
        previousRule: "Merits review of migration and protection decisions conducted by the Administrative Appeals Tribunal (AAT).",
        newRule: "Administrative Review Tribunal (ART) established under the Administrative Review Tribunal Act 2024 with updated procedures, guidance & appeals panel.",
        affectedVisaSubclasses: ["All reviewable migration & protection decisions"],
        affectedApplicants: "Visa applicants and sponsors seeking merits review of refusal or cancellation decisions.",
        transitionalArrangements: "Pending AAT matters automatically transitioned to the ART upon commencement.",
        practicalImplications: "Review lodgement timeframes remain strict statutory deadlines; check ART practice directions and fee schedules.",
        verificationSteps: [
          "Check applicable statutory review time limit on decision notification letter.",
          "Confirm current ART lodgement procedures and forms at art.gov.au.",
        ],
        aiAnalysis: "Institutional reform modernising federal merits review while preserving strict statutory migration review deadlines.",
        priority: "moderate",
        legalStatus: "in_effect",
        verificationStatus: "verified",
        lastCheckedAt: now,
        createdAt: now,
      },
    ],
    visas: JSON.parse(JSON.stringify(OFFICIAL_VISA_CATALOG)),
    states: JSON.parse(JSON.stringify(OFFICIAL_STATE_PROGRAMS)),
    occupations: JSON.parse(JSON.stringify(OFFICIAL_OCCUPATION_CATALOG)),
    legislation: JSON.parse(JSON.stringify(OFFICIAL_LEGISLATION_CATALOG)),
    ingestionJobs: [],
    bookmarks: [],
    watchlistItems: [],
    researchNotes: [],
    alertRules: [],
    notifications: [],
    reports: [],
    conversations: [],
    aiUsage: [],
    auditLogs: [],
    userPreferences: {},
  };
}

export function loadStore(): RuntimeStoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<RuntimeStoreData>;
      const defaults = createInitialStore();
      memoryStore = {
        ...defaults,
        ...parsed,
        settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      };
      return memoryStore;
    }
  } catch {
    // Fallback cleanly if file cannot be read (e.g., serverless read-only filesystem)
  }
  memoryStore = createInitialStore();
  return memoryStore;
}

export function saveStore(store: RuntimeStoreData): void {
  memoryStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // On Vercel serverless ephemeral filesystem, persist in memory and rely on Neon PostgreSQL when configured
  }
}

export function getDatabaseStatus(): {
  mode: "neon-postgresql" | "local-fallback-awaiting-neon-url";
  configured: boolean;
} {
  const configured = isDatabaseConfigured();
  return {
    mode: configured ? "neon-postgresql" : "local-fallback-awaiting-neon-url",
    configured,
  };
}

export async function getApplicationSettings(): Promise<DefaultBrandingSettings> {
  const db = getDb();
  if (db) {
    try {
      const row = await db.query.applicationSettings.findFirst({
        where: eq(schema.applicationSettings.key, "branding_and_ai"),
      });
      if (row && row.value && typeof row.value === "object") {
        return {
          ...DEFAULT_BRANDING_SETTINGS,
          ...(row.value as Partial<DefaultBrandingSettings>),
        };
      }
    } catch {
      // Graceful fallback if DB tables aren't migrated yet
    }
  }
  return loadStore().settings;
}

export async function updateApplicationSettings(
  patch: Partial<DefaultBrandingSettings>,
  actorEmail?: string
): Promise<DefaultBrandingSettings> {
  const store = loadStore();
  const updated: DefaultBrandingSettings = {
    ...store.settings,
    ...patch,
    homepageModules: {
      ...store.settings.homepageModules,
      ...(patch.homepageModules ?? {}),
    },
  };
  store.settings = updated;
  saveStore(store);

  const db = getDb();
  if (db) {
    try {
      await db
        .insert(schema.applicationSettings)
        .values({
          key: "branding_and_ai",
          value: updated,
          description: "Configurable branding, logo, colours, AI model, and homepage layout settings.",
        })
        .onConflictDoUpdate({
          target: schema.applicationSettings.key,
          set: { value: updated, updatedAt: new Date() },
        });
    } catch {
      // Ignore if DB not migrated yet
    }
  }

  await recordAuditLog({
    actorEmail,
    action: "settings.updated",
    resourceType: "application_settings",
    resourceId: "branding_and_ai",
    details: { updatedKeys: Object.keys(patch) },
  });

  return updated;
}

export async function recordAuditLog(entry: {
  actorEmail?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, unknown>;
}) {
  const store = loadStore();
  const log: StoredAuditLog = {
    id: crypto.randomUUID(),
    actorEmail: entry.actorEmail,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId,
    details: entry.details ?? {},
    createdAt: new Date().toISOString(),
  };
  store.auditLogs.unshift(log);
  store.auditLogs = store.auditLogs.slice(0, 500);
  saveStore(store);

  const db = getDb();
  if (db) {
    try {
      await db.insert(schema.auditLogs).values({
        actorEmail: entry.actorEmail,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        details: entry.details ?? {},
      });
    } catch {
      // Non-fatal
    }
  }
}

export async function recordAiUsage(entry: Omit<StoredAiUsage, "id" | "createdAt">) {
  const store = loadStore();
  const record: StoredAiUsage = {
    id: crypto.randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
  };
  store.aiUsage.unshift(record);
  store.aiUsage = store.aiUsage.slice(0, 500);
  saveStore(store);

  const db = getDb();
  if (db) {
    try {
      await db.insert(schema.aiUsageLogs).values(entry);
    } catch {
      // Non-fatal
    }
  }
}

export interface LiveSyncStatus {
  lastSuccessfulSyncAt: string | null;
  lastAttemptAt: string | null;
  sourcesProcessed: number;
  articlesIngested: number;
  articlesUpdated: number;
}

let cachedSyncStatus: { data: LiveSyncStatus; fetchedAt: number } | null = null;

export async function getLiveSyncStatus(bypassCache = false): Promise<LiveSyncStatus> {
  if (!bypassCache && cachedSyncStatus && Date.now() - cachedSyncStatus.fetchedAt < 20_000) {
    return cachedSyncStatus.data;
  }

  const store = loadStore();
  let status: LiveSyncStatus = {
    lastSuccessfulSyncAt: store.lastSuccessfulSyncAt ?? null,
    lastAttemptAt: store.lastSuccessfulSyncAt ?? null,
    sourcesProcessed: 0,
    articlesIngested: 0,
    articlesUpdated: 0,
  };

  const db = getDb();
  if (db) {
    try {
      const row = await db.query.applicationSettings.findFirst({
        where: eq(schema.applicationSettings.key, "live_sync_status"),
      });
      if (row && row.value && typeof row.value === "object") {
        const val = row.value as Partial<LiveSyncStatus>;
        status = {
          lastSuccessfulSyncAt: val.lastSuccessfulSyncAt ?? status.lastSuccessfulSyncAt,
          lastAttemptAt: val.lastAttemptAt ?? val.lastSuccessfulSyncAt ?? status.lastAttemptAt,
          sourcesProcessed: typeof val.sourcesProcessed === "number" ? val.sourcesProcessed : 0,
          articlesIngested: typeof val.articlesIngested === "number" ? val.articlesIngested : 0,
          articlesUpdated: typeof val.articlesUpdated === "number" ? val.articlesUpdated : 0,
        };
      }
    } catch {
      // Fallback gracefully to in-memory store
    }
  }

  cachedSyncStatus = { data: status, fetchedAt: Date.now() };
  return status;
}

export async function updateLiveSyncStatus(patch: Partial<LiveSyncStatus>): Promise<LiveSyncStatus> {
  const current = await getLiveSyncStatus(true);
  const next: LiveSyncStatus = {
    ...current,
    ...patch,
  };
  cachedSyncStatus = { data: next, fetchedAt: Date.now() };

  const store = loadStore();
  if (next.lastSuccessfulSyncAt) {
    store.lastSuccessfulSyncAt = next.lastSuccessfulSyncAt;
    saveStore(store);
  }

  const db = getDb();
  if (db) {
    try {
      await db
        .insert(schema.applicationSettings)
        .values({
          key: "live_sync_status",
          value: next,
          description: "Latest automated RSS live ingestion sync metadata across serverless instances.",
        })
        .onConflictDoUpdate({
          target: schema.applicationSettings.key,
          set: { value: next, updatedAt: new Date() },
        });
    } catch {
      // Non-fatal
    }
  }

  return next;
}

export async function getRecentArticles(limit = 50): Promise<StoredArticle[]> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(schema.articles)
        .orderBy(desc(schema.articles.publishedAt))
        .limit(limit);
      if (rows.length > 0) {
        const allSources = await db.select().from(schema.sources);
        const sourceMap = new Map(allSources.map((s) => [s.id, s]));
        return rows.map((r) => {
          const src = sourceMap.get(r.sourceId);
          return {
            id: r.id,
            sourceSlug: src?.slug ?? "official-source",
            sourceName: src?.name ?? "Official Source",
            sourceDomain: src?.domain ?? "",
            canonicalUrl: r.canonicalUrl,
            urlHash: r.urlHash,
            contentHash: r.contentHash,
            title: r.title,
            excerpt: r.excerpt ?? "",
            shortSummary: r.shortSummary ?? undefined,
            detailedSummary: r.detailedSummary ?? undefined,
            keyTakeaways: r.keyTakeaways ?? [],
            author: r.author ?? undefined,
            imageUrl: r.imageUrl ?? undefined,
            primaryCategorySlug: r.primaryCategorySlug,
            secondaryCategories: [],
            isOfficialAnnouncement: r.isOfficialAnnouncement,
            isMigrationRelated: r.isMigrationRelated,
            isBreaking: r.isBreaking,
            importanceLevel: (r.importanceLevel as StoredArticle["importanceLevel"]) ?? "moderate",
            affectedVisas: r.affectedVisas ?? [],
            affectedOccupations: r.affectedOccupations ?? [],
            relevantStates: r.relevantStates ?? [],
            announcementDate: r.announcementDate?.toISOString(),
            effectiveDate: r.effectiveDate?.toISOString(),
            uncertaintyNotes: r.uncertaintyNotes ?? undefined,
            reviewStatus: (r.reviewStatus as StoredArticle["reviewStatus"]) ?? "auto_processed",
            publishedAt: r.publishedAt.toISOString(),
            ingestedAt: r.ingestedAt.toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          };
        });
      }
    } catch {
      // Fallback to store
    }
  }

  return loadStore()
    .articles.slice()
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, limit);
}
