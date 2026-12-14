import crypto from "crypto";
import { XMLParser } from "fast-xml-parser";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  loadStore,
  saveStore,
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
      const mediaContent = item["media:content"] || item["media:thumbnail"] || item.enclosure;
      let imageUrl: string | undefined;
      if (Array.isArray(mediaContent)) {
        imageUrl = mediaContent[0]?.["@_url"];
      } else if (mediaContent && typeof mediaContent === "object") {
        imageUrl = mediaContent["@_url"];
      }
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
        imageUrl: typeof imageUrl === "string" ? imageUrl : undefined,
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

    let aiEnrichedCount = 0;
    const maxAiPerRun = options?.maxAiPerRun ?? 4;
    const shouldUseAi = Boolean(options?.enrichWithAi && isGeminiConfigured());

    for (const { source, feed } of enabledFeeds) {
      const check = validateExternalSourceUrl(feed.feedUrl, allowedDomains);
      if (!check.ok) {
        store.sourceHealth[source.slug] = {
          sourceSlug: source.slug,
          status: "restricted",
          consecutiveFailures: (store.sourceHealth[source.slug]?.consecutiveFailures ?? 0) + 1,
          lastError: check.reason,
          checkedAt: new Date().toISOString(),
        };
        continue;
      }

      const fetchStart = Date.now();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10_000);
        const response = await fetch(feed.feedUrl, {
          signal: controller.signal,
          headers: {
            "User-Agent": "SamirsNewsletter-AUSIntelligence/1.0 (+https://samirsnewsletter.com.au)",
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
          continue;
        }

        const xml = await response.text();
        const items = parseRssOrAtomXml(xml).slice(0, 15);
        job.sourcesProcessed += 1;

        store.sourceHealth[source.slug] = {
          sourceSlug: source.slug,
          status: "healthy",
          httpStatus: response.status,
          latencyMs,
          consecutiveFailures: 0,
          lastSuccessAt: new Date().toISOString(),
          checkedAt: new Date().toISOString(),
        };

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
            if (store.articles[existingIdx].contentHash === contentHash) {
              job.duplicatesSkipped += 1;
              continue;
            }
            // Updated article
            store.articles[existingIdx] = {
              ...store.articles[existingIdx],
              title: item.title,
              excerpt: item.excerpt,
              contentHash,
              updatedAt: new Date().toISOString(),
            };
            job.articlesUpdated += 1;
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

          // Persist to Neon PostgreSQL when configured
          const db = getDb();
          if (db) {
            try {
              const sourceRow = await db.query.sources.findFirst({
                where: eq(schema.sources.slug, source.slug),
              });
              if (sourceRow) {
                await db
                  .insert(schema.articles)
                  .values({
                    sourceId: sourceRow.id,
                    canonicalUrl: newArticle.canonicalUrl,
                    urlHash: newArticle.urlHash,
                    contentHash: newArticle.contentHash,
                    title: newArticle.title,
                    excerpt: newArticle.excerpt,
                    shortSummary: newArticle.shortSummary,
                    detailedSummary: newArticle.detailedSummary,
                    keyTakeaways: newArticle.keyTakeaways,
                    author: newArticle.author,
                    imageUrl: newArticle.imageUrl,
                    primaryCategorySlug: newArticle.primaryCategorySlug,
                    isOfficialAnnouncement: newArticle.isOfficialAnnouncement,
                    isMigrationRelated: newArticle.isMigrationRelated,
                    isBreaking: newArticle.isBreaking,
                    importanceLevel: newArticle.importanceLevel,
                    affectedVisas: newArticle.affectedVisas,
                    affectedOccupations: newArticle.affectedOccupations,
                    relevantStates: newArticle.relevantStates,
                    uncertaintyNotes: newArticle.uncertaintyNotes,
                    reviewStatus: newArticle.reviewStatus,
                    publishedAt: new Date(newArticle.publishedAt),
                  })
                  .onConflictDoNothing({ target: schema.articles.urlHash });
              }
            } catch {
              // Keep local store consistent even if DB migration hasn't run
            }
          }
        }
      } catch (err) {
        store.sourceHealth[source.slug] = {
          sourceSlug: source.slug,
          status: "offline",
          latencyMs: Date.now() - fetchStart,
          consecutiveFailures: (store.sourceHealth[source.slug]?.consecutiveFailures ?? 0) + 1,
          lastError: err instanceof Error ? err.message : String(err),
          checkedAt: new Date().toISOString(),
        };
      }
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

    return job;
  } finally {
    activeIngestionLock = false;
  }
}
