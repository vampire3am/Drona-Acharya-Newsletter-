import crypto from "crypto";
import { XMLParser } from "fast-xml-parser";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  getLiveSyncStatus,
  loadStore,
  saveStore,
  updateLiveSyncStatus,
  type StoredArticle,
  type StoredIngestionJob,
} from "./store";
import {
  normalizeCanonicalUrl,
  sha256,
  stripHtml,
  validateExternalSourceUrl,
} from "./security";
import { enrichArticleWithGemini, isGeminiConfigured } from "./gemini";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

export interface ParsedFeedItem {
  title: string;
  link: string;
  excerpt: string;
  publishedAt: string;
  author?: string;
  imageUrl?: string;
}

interface ImageCandidate {
  url: string;
  width: number;
  height: number;
  order: number;
}

function toArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function parseDimension(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  if (typeof value === "string") {
    const n = Number.parseInt(value.replace(/px$/i, "").trim(), 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

function inferDimensionsFromUrl(url: string): { width: number; height: number } {
  let width = 0;
  let height = 0;
  try {
    const parsed = new URL(url);
    const wParam =
      parsed.searchParams.get("width") ||
      parsed.searchParams.get("w") ||
      parsed.searchParams.get("imwidth");
    const hParam = parsed.searchParams.get("height") || parsed.searchParams.get("h");
    if (wParam) width = parseDimension(wParam);
    if (hParam) height = parseDimension(hParam);
  } catch {
    // Ignore malformed URLs
  }

  if (!width) {
    const dimMatch = url.match(/[^\d](\d{3,4})x(\d{3,4})(?:[^\d]|$)/i);
    if (dimMatch) {
      width = parseDimension(dimMatch[1]);
      height = parseDimension(dimMatch[2]);
    }
  }
  return { width, height };
}

function isLikelyImageNode(node: Record<string, unknown>, url: string): boolean {
  const mime = typeof node["@_type"] === "string" ? node["@_type"].toLowerCase() : "";
  const medium = typeof node["@_medium"] === "string" ? node["@_medium"].toLowerCase() : "";

  if (mime) {
    if (mime.startsWith("image/")) return true;
    if (mime.startsWith("audio/") || mime.startsWith("video/") || mime.includes("pdf")) return false;
  }
  if (medium) {
    if (medium === "image") return true;
    if (medium === "video" || medium === "audio") return false;
  }

  const lowerUrl = url.toLowerCase();
  if (/\.(mp3|mp4|m4a|wav|mov|webm|pdf)(\?|$)/i.test(lowerUrl)) return false;
  if (/\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(lowerUrl)) return true;
  // Known image CDN endpoints without file extensions (e.g. ABC live-production, Guardian i.guim.co.uk)
  if (/(i\.guim\.co\.uk|live-production\.wcms\.abc-cdn\.net\.au|images\.sbs\.com\.au|cloudfront\.net)/i.test(lowerUrl)) {
    return true;
  }
  return !mime;
}

function scoreImageCandidate(c: ImageCandidate): number {
  let score = c.width > 0 ? c.width : 420;

  // Strongly penalise tiny thumbnails (e.g. Guardian 140px thumbnails)
  if (c.width > 0 && c.width < 260) {
    score -= 1200;
  } else if (c.width > 0 && c.width < 400) {
    score -= 400;
  }

  // Prefer landscape widescreen photos matching our 16:9 / 16:10 cards
  if (c.width > 0 && c.height > 0) {
    const ratio = c.width / c.height;
    if (ratio >= 1.3 && ratio <= 2.2) {
      score += 350;
    } else if (ratio >= 1.0 && ratio < 1.3) {
      score += 120;
    } else if (ratio < 0.9) {
      score -= 250;
    }
  }

  // Slight tie-breaker preferring later/larger entries in ascending RSS media arrays
  score += c.order * 0.01;
  return score;
}

/**
 * Extracts the sharpest, highest-resolution landscape image URL from an RSS/Atom item.
 * Handles Guardian's multi-size <media:content> arrays (picks 700px over 140px),
 * ABC News's nested <media:group><media:content> (picks 862x485 HD), SBS <enclosure>,
 * Atom enclosures, and HTML <img> fallbacks.
 */
export function extractBestImageUrl(
  item: Record<string, unknown>,
  rawHtmlFallback?: string
): string | undefined {
  const rawNodes: Record<string, unknown>[] = [];

  // 1. Nested <media:group> (used by ABC News for HD 862x485 landscape images)
  for (const group of toArray(item["media:group"] as Record<string, unknown> | Record<string, unknown>[])) {
    if (group && typeof group === "object") {
      for (const mc of toArray(group["media:content"] as Record<string, unknown> | Record<string, unknown>[])) {
        if (mc && typeof mc === "object") rawNodes.push(mc);
      }
      for (const mt of toArray(group["media:thumbnail"] as Record<string, unknown> | Record<string, unknown>[])) {
        if (mt && typeof mt === "object") rawNodes.push(mt);
      }
    }
  }

  // 2. Top-level <media:content>, <media:thumbnail>, <enclosure>
  for (const key of ["media:content", "media:thumbnail", "enclosure"] as const) {
    for (const node of toArray(item[key] as Record<string, unknown> | Record<string, unknown>[])) {
      if (node && typeof node === "object") rawNodes.push(node);
    }
  }

  // 3. Atom <link rel="enclosure" type="image/...">
  for (const linkNode of toArray(item.link as Record<string, unknown> | Record<string, unknown>[])) {
    if (
      linkNode &&
      typeof linkNode === "object" &&
      linkNode["@_rel"] === "enclosure"
    ) {
      rawNodes.push(linkNode);
    }
  }

  const candidates: ImageCandidate[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < rawNodes.length; i++) {
    const node = rawNodes[i];
    const rawUrl =
      typeof node["@_url"] === "string"
        ? node["@_url"].trim()
        : typeof node["@_href"] === "string"
          ? node["@_href"].trim()
          : "";
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) continue;
    if (seen.has(rawUrl)) continue;
    if (!isLikelyImageNode(node, rawUrl)) continue;

    seen.add(rawUrl);
    const attrW = parseDimension(node["@_width"]);
    const attrH = parseDimension(node["@_height"]);
    const inferred = !attrW || !attrH ? inferDimensionsFromUrl(rawUrl) : { width: 0, height: 0 };

    candidates.push({
      url: rawUrl,
      width: attrW || inferred.width,
      height: attrH || inferred.height,
      order: i,
    });
  }

  // 4. Fallback: inline <img src="..."> in HTML description/content when no media tags exist
  if (candidates.length === 0 && rawHtmlFallback) {
    const imgMatch = rawHtmlFallback.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
    if (imgMatch?.[1]) {
      const url = imgMatch[1].trim();
      const inferred = inferDimensionsFromUrl(url);
      candidates.push({ url, width: inferred.width, height: inferred.height, order: 0 });
    }
  }

  if (candidates.length === 0) return undefined;

  candidates.sort((a, b) => scoreImageCandidate(b) - scoreImageCandidate(a));
  return candidates[0].url;
}

export function parseRssOrAtomXml(xml: string): ParsedFeedItem[] {
  const parsed = xmlParser.parse(xml);
  const items: ParsedFeedItem[] = [];

  // RSS 2.0
  const rssItems = parsed?.rss?.channel?.item;
  if (rssItems) {
    const list = Array.isArray(rssItems) ? rssItems : [rssItems];
    for (const item of list) {
      const link = typeof item.link === "string" ? item.link : item.link?.["@_href"] || item.guid;
      const title = typeof item.title === "string" ? item.title : item.title?.["#text"] || "";
      if (!link || !title) continue;
      const rawDesc =
        typeof item.description === "string"
          ? item.description
          : item.description?.["#text"] || item["content:encoded"] || "";
      const imageUrl = extractBestImageUrl(item as Record<string, unknown>, String(rawDesc));
      const pubDate = item.pubDate || item["dc:date"] || item.updated || new Date().toISOString();
      const parsedDate = new Date(pubDate);
      items.push({
        title: stripHtml(String(title)),
        link: String(link).trim(),
        excerpt: stripHtml(String(rawDesc)).slice(0, 600),
        publishedAt: Number.isNaN(parsedDate.getTime())
          ? new Date().toISOString()
          : parsedDate.toISOString(),
        author: item["dc:creator"] || item.author || undefined,
        imageUrl,
      });
    }
    return items;
  }

  // Atom 1.0
  const atomEntries = parsed?.feed?.entry;
  if (atomEntries) {
    const list = Array.isArray(atomEntries) ? atomEntries : [atomEntries];
    for (const entry of list) {
      let link = "";
      if (Array.isArray(entry.link)) {
        const alt = entry.link.find((l: Record<string, string>) => l["@_rel"] === "alternate") ?? entry.link[0];
        link = alt?.["@_href"] || "";
      } else if (typeof entry.link === "object") {
        link = entry.link?.["@_href"] || "";
      } else if (typeof entry.link === "string") {
        link = entry.link;
      }
      const title = typeof entry.title === "string" ? entry.title : entry.title?.["#text"] || "";
      if (!link || !title) continue;
      const rawSummary =
        typeof entry.summary === "string"
          ? entry.summary
          : entry.summary?.["#text"] ||
            (typeof entry.content === "string" ? entry.content : entry.content?.["#text"]) ||
            "";
      const imageUrl = extractBestImageUrl(entry as Record<string, unknown>, String(rawSummary));
      const pubDate = entry.published || entry.updated || new Date().toISOString();
      const parsedDate = new Date(pubDate);
      items.push({
        title: stripHtml(String(title)),
        link: String(link).trim(),
        excerpt: stripHtml(String(rawSummary)).slice(0, 600),
        publishedAt: Number.isNaN(parsedDate.getTime())
          ? new Date().toISOString()
          : parsedDate.toISOString(),
        author: typeof entry.author?.name === "string" ? entry.author.name : undefined,
        imageUrl,
      });
    }
  }

  return items;
}

const VISA_REGEX = /\bsubclass\s*(189|190|491|191|482|186|494|500|485|600|601|651|417|462|407|408|858|820|801|309|100|143|188|888)\b/gi;
const MIGRATION_KEYWORDS = [
  "migration",
  "immigration",
  "visa",
  "permanent residency",
  "home affairs",
  "skillselect",
  "international student",
  "skilled worker",
  "state nomination",
  "asylum",
  "citizenship",
  "border force",
  "subclass",
  "net overseas migration",
  "anzsco",
  "csol",
];

const STATE_MATCHERS: Array<{ code: string; rx: RegExp }> = [
  { code: "NSW", rx: /\b(new south wales|nsw|sydney)\b/i },
  { code: "VIC", rx: /\b(victoria|victorian|melbourne)\b/i },
  { code: "QLD", rx: /\b(queensland|brisbane)\b/i },
  { code: "WA", rx: /\b(western australia|perth|\bwa\b)\b/i },
  { code: "SA", rx: /\b(south australia|adelaide)\b/i },
  { code: "TAS", rx: /\b(tasmania|hobart)\b/i },
  { code: "ACT", rx: /\b(canberra|australian capital territory|\bact\b)\b/i },
  { code: "NT", rx: /\b(northern territory|darwin)\b/i },
];

const CATEGORY_MATCHERS: Array<{ slug: string; rx: RegExp }> = [
  { slug: "migration-intelligence", rx: /\b(migration|immigration|visa|home affairs|skillselect|citizenship|border force)\b/i },
  { slug: "international-students", rx: /\b(international student|student visa|subclass 500|cricos|university cap)\b/i },
  { slug: "law-legislation", rx: /\b(high court|legislation|parliament passes|bill|federal court|tribunal|act 20\d\d)\b/i },
  { slug: "economy", rx: /\b(rba|reserve bank|inflation|cpi|gdp|cash rate|interest rate|economy)\b/i },
  { slug: "property-housing", rx: /\b(housing|property|rent|rental|mortgage|real estate|home prices)\b/i },
  { slug: "cost-of-living", rx: /\b(cost of living|grocery|supermarket|energy bill|power prices)\b/i },
  { slug: "jobs-employment", rx: /\b(unemployment|jobs|wages|fair work|labour market|workforce|skills shortage)\b/i },
  { slug: "taxation-superannuation", rx: /\b(ato|tax cut|superannuation|taxation|budget)\b/i },
  { slug: "banking-finance", rx: /\b(asx|bank|anz|commonwealth bank|nab|westpac|asic|finance)\b/i },
  { slug: "artificial-intelligence", rx: /\b(artificial intelligence|\bai\b|openai|gemini|machine learning|llm)\b/i },
  { slug: "cybersecurity", rx: /\b(cyber|ransomware|data breach|scam|hack|asd)\b/i },
  { slug: "healthcare", rx: /\b(medicare|hospital|health|aged care|doctor|nurse|pbs)\b/i },
  { slug: "weather-emergency", rx: /\b(cyclone|bushfire|flood|bom|bureau of meteorology|heatwave|storm warning|emergency)\b/i },
  { slug: "sports", rx: /\b(cricket|afl|nrl|tennis|matildas|socceroos|wallabies|formula 1|olympics|ashes|rugby)\b/i },
  { slug: "energy", rx: /\b(renewable|solar|wind farm|nuclear|gas|coal|electricity grid)\b/i },
  { slug: "environment-climate", rx: /\b(climate|emissions|great barrier reef|environment|net zero)\b/i },
  { slug: "mining-resources", rx: /\b(iron ore|lithium|mining|bhp|rio tinto|resources)\b/i },
  { slug: "aviation", rx: /\b(qantas|virgin australia|jetstar|airport|airline|aviation)\b/i },
  { slug: "crime-public-safety", rx: /\b(police|charged|arrest|crime|court|afp|sentenced)\b/i },
  { slug: "education", rx: /\b(school|tafe|university|naplan|education|teacher)\b/i },
  { slug: "government-politics", rx: /\b(albanese|dutton|senate|minister|federal government|coalition|labor|greens|canberra)\b/i },
];

export function classifyArticleDeterministically(
  title: string,
  excerpt: string,
  defaultCategorySlug: string
): {
  primaryCategorySlug: string;
  secondaryCategories: string[];
  isMigrationRelated: boolean;
  affectedVisas: string[];
  relevantStates: string[];
  importanceLevel: StoredArticle["importanceLevel"];
  clusterKey: string;
} {
  const haystack = `${title} ${excerpt}`;
  const lower = haystack.toLowerCase();

  const isMigrationRelated = MIGRATION_KEYWORDS.some((kw) => lower.includes(kw));

  const visas = new Set<string>();
  let match: RegExpExecArray | null;
  const rx = new RegExp(VISA_REGEX);
  while ((match = rx.exec(haystack)) !== null) {
    visas.add(match[1]);
  }

  const states = STATE_MATCHERS.filter((s) => s.rx.test(haystack)).map((s) => s.code);

  const matchedCategories = CATEGORY_MATCHERS.filter((c) => c.rx.test(haystack)).map((c) => c.slug);
  const primaryCategorySlug = isMigrationRelated
    ? "migration-intelligence"
    : matchedCategories[0] || defaultCategorySlug || "breaking-news";

  const secondaryCategories = matchedCategories.filter((c) => c !== primaryCategorySlug).slice(0, 3);

  let importanceLevel: StoredArticle["importanceLevel"] = "moderate";
  if (
    /\b(emergency warning|cyclone warning|cash rate|budget|ministerial direction|visa fee|migration cap|new law)\b/i.test(
      haystack
    )
  ) {
    importanceLevel = "high";
  }
  if (/\b(emergency evacuation|national emergency|immediate border|takes effect today)\b/i.test(haystack)) {
    importanceLevel = "critical";
  }

  // Deterministic topic cluster key from significant title tokens
  const stopWords = new Set([
    "the", "and", "for", "with", "that", "from", "this", "into", "over", "after",
    "amid", "says", "will", "have", "australia", "australian", "news", "new", "more",
  ]);
  const tokens = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w))
    .slice(0, 4)
    .sort();
  const clusterKey = tokens.join("-") || sha256(title).slice(0, 12);

  return {
    primaryCategorySlug,
    secondaryCategories,
    isMigrationRelated,
    affectedVisas: Array.from(visas),
    relevantStates: states,
    importanceLevel,
    clusterKey,
  };
}

function triggerAlertRulesForArticle(article: StoredArticle) {
  const store = loadStore();
  const text = `${article.title} ${article.excerpt} ${article.affectedVisas.join(" ")} ${article.relevantStates.join(" ")}`.toLowerCase();

  for (const rule of store.alertRules) {
    if (!rule.isEnabled) continue;
    const matchVal = rule.matchValue.toLowerCase();
    const matched =
      (rule.topicType === "migration_policy" && article.isMigrationRelated) ||
      (rule.topicType === "breaking" && article.isBreaking) ||
      (rule.topicType === "visa" && article.affectedVisas.some((v) => v.toLowerCase() === matchVal)) ||
      (rule.topicType === "state" && article.relevantStates.some((s) => s.toLowerCase() === matchVal)) ||
      (matchVal.length >= 2 && text.includes(matchVal));

    if (!matched) continue;

    const dedupeKey = `article:${article.urlHash}:${rule.id}`;
    if (store.notifications.some((n) => n.userId === rule.userId && n.dedupeKey === dedupeKey)) {
      continue;
    }

    store.notifications.unshift({
      id: crypto.randomUUID(),
      userId: rule.userId,
      dedupeKey,
      title: `[${rule.name}] ${article.title}`,
      body: article.shortSummary || article.excerpt || `New update from ${article.sourceName}`,
      severity: article.importanceLevel === "critical" ? "critical" : article.importanceLevel === "high" ? "high" : "info",
      linkUrl: article.canonicalUrl,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
}

let activeIngestionLock = false;
let activeAutoSyncPromise: Promise<{ synced: boolean; lastSuccessfulSyncAt: string | null }> | null = null;

async function upsertArticleToNeon(
  db: NonNullable<ReturnType<typeof getDb>>,
  sourceId: string,
  article: StoredArticle
): Promise<void> {
  await db
    .insert(schema.articles)
    .values({
      sourceId,
      canonicalUrl: article.canonicalUrl,
      urlHash: article.urlHash,
      contentHash: article.contentHash,
      title: article.title,
      excerpt: article.excerpt,
      shortSummary: article.shortSummary,
      detailedSummary: article.detailedSummary,
      keyTakeaways: article.keyTakeaways,
      author: article.author,
      imageUrl: article.imageUrl,
      primaryCategorySlug: article.primaryCategorySlug,
      isOfficialAnnouncement: article.isOfficialAnnouncement,
      isMigrationRelated: article.isMigrationRelated,
      isBreaking: article.isBreaking,
      importanceLevel: article.importanceLevel,
      affectedVisas: article.affectedVisas,
      affectedOccupations: article.affectedOccupations,
      relevantStates: article.relevantStates,
      uncertaintyNotes: article.uncertaintyNotes,
      reviewStatus: article.reviewStatus,
      publishedAt: new Date(article.publishedAt),
    })
    .onConflictDoUpdate({
      target: schema.articles.urlHash,
      set: {
        title: article.title,
        excerpt: article.excerpt,
        contentHash: article.contentHash,
        imageUrl: article.imageUrl
          ? article.imageUrl
          : sql`${schema.articles.imageUrl}`,
        updatedAt: new Date(),
      },
    });
}

export async function runLiveIngestion(options?: {
  tier?: string;
  enrichWithAi?: boolean;
  maxAiPerRun?: number;
}): Promise<StoredIngestionJob> {
  if (activeIngestionLock) {
    return {
      id: crypto.randomUUID(),
      tier: options?.tier || "all",
      status: "partial",
      sourcesProcessed: 0,
      articlesIngested: 0,
      articlesUpdated: 0,
      duplicatesSkipped: 0,
      errorMessage: "An ingestion job is already running (job lock active).",
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
    };
  }

  activeIngestionLock = true;
  const store = loadStore();
  const job: StoredIngestionJob = {
    id: crypto.randomUUID(),
    tier: options?.tier || "all",
    status: "running",
    sourcesProcessed: 0,
    articlesIngested: 0,
    articlesUpdated: 0,
    duplicatesSkipped: 0,
    startedAt: new Date().toISOString(),
  };

  try {
    const allowedDomains = store.sources.filter((s) => s.isEnabled).map((s) => s.domain);
    const enabledFeeds = store.sources
      .filter((s) => s.isEnabled)
      .flatMap((s) =>
        s.feeds
          .filter(
            (f) =>
              f.isEnabled &&
              (f.method === "rss" || f.method === "atom") &&
              (!options?.tier || options.tier === "all" || f.tier === options.tier)
          )
          .map((f) => ({ source: s, feed: f }))
      );

    // Fetch all enabled RSS/Atom feeds concurrently with a tight per-feed timeout so syncs complete in ~2s
    const fetchedFeeds = await Promise.all(
      enabledFeeds.map(async ({ source, feed }) => {
        const check = validateExternalSourceUrl(feed.feedUrl, allowedDomains);
        if (!check.ok) {
          store.sourceHealth[source.slug] = {
            sourceSlug: source.slug,
            status: "restricted",
            consecutiveFailures: (store.sourceHealth[source.slug]?.consecutiveFailures ?? 0) + 1,
            lastError: check.reason,
            checkedAt: new Date().toISOString(),
          };
          return { source, feed, items: null as ParsedFeedItem[] | null };
        }

        const fetchStart = Date.now();
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 6_500);
          const response = await fetch(feed.feedUrl, {
            signal: controller.signal,
            headers: {
              "User-Agent": "SamirsNewsletter-AUSIntelligence/1.0 (+https://samirs-newsletter.vercel.app)",
              Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
            },
            cache: "no-store",
          });
          clearTimeout(timeout);

          const latencyMs = Date.now() - fetchStart;
          if (!response.ok) {
            store.sourceHealth[source.slug] = {
              sourceSlug: source.slug,
              status: response.status === 403 ? "restricted" : "degraded",
              httpStatus: response.status,
              latencyMs,
              consecutiveFailures: (store.sourceHealth[source.slug]?.consecutiveFailures ?? 0) + 1,
              lastError: `HTTP ${response.status} ${response.statusText}`,
              checkedAt: new Date().toISOString(),
            };
            return { source, feed, items: null as ParsedFeedItem[] | null };
          }

          const xml = await response.text();
          const items = parseRssOrAtomXml(xml).slice(0, 15);
          store.sourceHealth[source.slug] = {
            sourceSlug: source.slug,
            status: "healthy",
            httpStatus: response.status,
            latencyMs,
            consecutiveFailures: 0,
            lastSuccessAt: new Date().toISOString(),
            checkedAt: new Date().toISOString(),
          };
          return { source, feed, items };
        } catch (err) {
          store.sourceHealth[source.slug] = {
            sourceSlug: source.slug,
            status: "offline",
            latencyMs: Date.now() - fetchStart,
            consecutiveFailures: (store.sourceHealth[source.slug]?.consecutiveFailures ?? 0) + 1,
            lastError: err instanceof Error ? err.message : String(err),
            checkedAt: new Date().toISOString(),
          };
          return { source, feed, items: null as ParsedFeedItem[] | null };
        }
      })
    );

    // Load Neon source ID map once per sync instead of per-article queries
    const db = getDb();
    const neonSourceIdBySlug = new Map<string, string>();
    if (db) {
      try {
        const dbSources = await db.select().from(schema.sources);
        for (const row of dbSources) {
          neonSourceIdBySlug.set(row.slug, row.id);
        }
      } catch {
        // Non-fatal; fallback to local store
      }
    }

    let aiEnrichedCount = 0;
    const maxAiPerRun = options?.maxAiPerRun ?? 4;
    const shouldUseAi = Boolean(options?.enrichWithAi && isGeminiConfigured());
    const dbUpserts: Array<Promise<void>> = [];

    for (const { source, feed, items } of fetchedFeeds) {
      if (!items) continue;
      job.sourcesProcessed += 1;
      const neonSourceId = neonSourceIdBySlug.get(source.slug);

      for (const item of items) {
        let canonicalUrl: string;
        try {
          canonicalUrl = normalizeCanonicalUrl(item.link);
        } catch {
          continue;
        }
        const urlHash = sha256(canonicalUrl);
        const contentHash = sha256(`${item.title}|${item.excerpt}`);

        const existingIdx = store.articles.findIndex((a) => a.urlHash === urlHash);
        if (existingIdx >= 0) {
          const existing = store.articles[existingIdx];
          const imageUpgraded = Boolean(item.imageUrl && item.imageUrl !== existing.imageUrl);
          if (existing.contentHash === contentHash && !imageUpgraded) {
            job.duplicatesSkipped += 1;
            continue;
          }
          // Updated article content or upgraded HD image
          const updatedArticle: StoredArticle = {
            ...existing,
            title: item.title,
            excerpt: item.excerpt,
            imageUrl: item.imageUrl ?? existing.imageUrl,
            contentHash,
            updatedAt: new Date().toISOString(),
          };
          store.articles[existingIdx] = updatedArticle;
          job.articlesUpdated += 1;
          if (db && neonSourceId) {
            dbUpserts.push(
              upsertArticleToNeon(db, neonSourceId, updatedArticle).catch(() => undefined)
            );
          }
          continue;
        }

        const det = classifyArticleDeterministically(
          item.title,
          item.excerpt,
          feed.defaultCategorySlug
        );

        const nowIso = new Date().toISOString();
        const newArticle: StoredArticle = {
          id: crypto.randomUUID(),
          sourceSlug: source.slug,
          sourceName: source.name,
          sourceDomain: source.domain,
          canonicalUrl,
          urlHash,
          contentHash,
          title: item.title,
          excerpt: item.excerpt,
          shortSummary: item.excerpt ? item.excerpt.slice(0, 260) : undefined,
          keyTakeaways: [],
          author: item.author,
          imageUrl: item.imageUrl,
          primaryCategorySlug: det.primaryCategorySlug,
          secondaryCategories: det.secondaryCategories,
          isOfficialAnnouncement: source.isOfficial,
          isMigrationRelated: det.isMigrationRelated,
          isBreaking: feed.tier === "breaking",
          importanceLevel: det.importanceLevel,
          affectedVisas: det.affectedVisas,
          affectedOccupations: [],
          relevantStates: det.relevantStates,
          reviewStatus: "auto_processed",
          publishedAt: item.publishedAt,
          ingestedAt: nowIso,
          updatedAt: nowIso,
          clusterKey: det.clusterKey,
        };

        // Selective AI enrichment for migration or high-priority items (keeps ingestion fast & within quota)
        if (
          shouldUseAi &&
          aiEnrichedCount < maxAiPerRun &&
          (newArticle.isMigrationRelated || newArticle.importanceLevel === "high" || aiEnrichedCount < 2)
        ) {
          const enriched = await enrichArticleWithGemini({
            title: newArticle.title,
            excerpt: newArticle.excerpt,
            sourceName: newArticle.sourceName,
            defaultCategorySlug: newArticle.primaryCategorySlug,
          });
          if (enriched) {
            aiEnrichedCount += 1;
            newArticle.shortSummary = enriched.shortSummary;
            newArticle.detailedSummary = enriched.detailedSummary;
            newArticle.keyTakeaways = enriched.keyTakeaways;
            newArticle.primaryCategorySlug = enriched.primaryCategorySlug;
            newArticle.isMigrationRelated = enriched.isMigrationRelated;
            newArticle.importanceLevel = enriched.importanceLevel;
            newArticle.affectedVisas = Array.from(
              new Set([...newArticle.affectedVisas, ...enriched.affectedVisas])
            );
            newArticle.affectedOccupations = enriched.affectedOccupations;
            newArticle.relevantStates = Array.from(
              new Set([...newArticle.relevantStates, ...enriched.relevantStates])
            );
            newArticle.uncertaintyNotes = enriched.uncertaintyNotes ?? undefined;
          }
        }

        store.articles.unshift(newArticle);
        job.articlesIngested += 1;
        triggerAlertRulesForArticle(newArticle);

        if (db && neonSourceId) {
          dbUpserts.push(
            upsertArticleToNeon(db, neonSourceId, newArticle).catch(() => undefined)
          );
        }
      }
    }

    if (dbUpserts.length > 0) {
      await Promise.allSettled(dbUpserts);
    }

    // Keep latest 600 articles in local cache sorted by publishedAt
    store.articles = store.articles
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, 600);

    job.status = job.sourcesProcessed > 0 ? "completed" : "partial";
    job.finishedAt = new Date().toISOString();
    if (job.sourcesProcessed > 0) {
      store.lastSuccessfulSyncAt = job.finishedAt;
    }
    store.ingestionJobs.unshift(job);
    store.ingestionJobs = store.ingestionJobs.slice(0, 100);
    saveStore(store);

    await updateLiveSyncStatus({
      lastAttemptAt: job.finishedAt,
      ...(job.sourcesProcessed > 0 ? { lastSuccessfulSyncAt: job.finishedAt } : {}),
      sourcesProcessed: job.sourcesProcessed,
      articlesIngested: job.articlesIngested,
      articlesUpdated: job.articlesUpdated,
    });

    return job;
  } finally {
    activeIngestionLock = false;
  }
}

/**
 * Ensures news in Neon PostgreSQL is fresh (default max age: 5 minutes).
 * Uses a single-flight promise lock and checks Neon's live_sync_status so
 * stateless Vercel serverless instances never hammer RSS feeds redundantly.
 */
export async function ensureFreshNews(options?: {
  maxAgeMs?: number;
  timeoutMs?: number;
  force?: boolean;
}): Promise<{ synced: boolean; lastSuccessfulSyncAt: string | null }> {
  const maxAgeMs = options?.maxAgeMs ?? 5 * 60 * 1000;
  const timeoutMs = options?.timeoutMs ?? 7_500;

  const status = await getLiveSyncStatus(Boolean(options?.force));
  const lastReference = status.lastAttemptAt || status.lastSuccessfulSyncAt;
  const isStale =
    Boolean(options?.force) ||
    !lastReference ||
    Date.now() - new Date(lastReference).getTime() >= maxAgeMs;

  if (!isStale) {
    return { synced: false, lastSuccessfulSyncAt: status.lastSuccessfulSyncAt };
  }

  if (!activeAutoSyncPromise) {
    activeAutoSyncPromise = runLiveIngestion({ tier: "all", enrichWithAi: false })
      .then((job) => ({
        synced: job.sourcesProcessed > 0,
        lastSuccessfulSyncAt: job.finishedAt ?? status.lastSuccessfulSyncAt,
      }))
      .catch(() => ({
        synced: false,
        lastSuccessfulSyncAt: status.lastSuccessfulSyncAt,
      }))
      .finally(() => {
        activeAutoSyncPromise = null;
      });
  }

  return Promise.race([
    activeAutoSyncPromise,
    new Promise<{ synced: boolean; lastSuccessfulSyncAt: string | null }>((resolve) =>
      setTimeout(
        () => resolve({ synced: false, lastSuccessfulSyncAt: status.lastSuccessfulSyncAt }),
        timeoutMs
      )
    ),
  ]);
}
