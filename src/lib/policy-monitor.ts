import crypto from "crypto";
import { loadStore, saveStore, type StoredPolicyChange } from "./store";
import { sha256, stripHtml, validateExternalSourceUrl } from "./security";
import { analyzePolicyDiffWithGemini, isGeminiConfigured } from "./gemini";

export function normalizeGovernmentPageText(html: string): string {
  // Strip noisy layout containers (nav, header, footer, scripts, styles) before hashing
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
  const body = mainMatch ? mainMatch[0] : html;
  const cleaned = body
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<aside[\s\S]*?<\/aside>/gi, " ");
  return stripHtml(cleaned)
    .replace(/\b\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\b/gi, "[DATE]")
    .slice(0, 15000);
}

export function detectMeaningfulTextChange(
  previousText: string,
  currentText: string
): { changed: boolean; changeRatio: number } {
  if (!previousText) return { changed: false, changeRatio: 0 };
  const prevHash = sha256(previousText);
  const currHash = sha256(currentText);
  if (prevHash === currHash) return { changed: false, changeRatio: 0 };

  const prevWords = new Set(previousText.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  const currWords = new Set(currentText.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  let diffCount = 0;
  for (const w of currWords) {
    if (!prevWords.has(w)) diffCount++;
  }
  for (const w of prevWords) {
    if (!currWords.has(w)) diffCount++;
  }
  const total = Math.max(prevWords.size + currWords.size, 1);
  const changeRatio = diffCount / total;
  // Ignore trivial <2% boilerplate fluctuations
  return { changed: changeRatio >= 0.02, changeRatio };
}

export async function runPolicyMonitor(): Promise<{
  pagesChecked: number;
  snapshotsRecorded: number;
  changesDetected: number;
  errors: Array<{ url: string; reason: string }>;
}> {
  const store = loadStore();
  const allowedDomains = store.sources.filter((s) => s.isEnabled).map((s) => s.domain);
  const monitoredFeeds = store.sources
    .filter((s) => s.isEnabled && s.isOfficial)
    .flatMap((s) =>
      s.feeds
        .filter((f) => f.isEnabled && f.method === "html_monitor")
        .map((f) => ({ source: s, feed: f }))
    );

  let pagesChecked = 0;
  let snapshotsRecorded = 0;
  let changesDetected = 0;
  const errors: Array<{ url: string; reason: string }> = [];

  for (const { source, feed } of monitoredFeeds) {
    const check = validateExternalSourceUrl(feed.feedUrl, allowedDomains);
    if (!check.ok) {
      errors.push({ url: feed.feedUrl, reason: check.reason });
      continue;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      const res = await fetch(feed.feedUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent": "SamirsNewsletter-PolicyMonitor/1.0 (+https://samirsnewsletter.com.au)",
          Accept: "text/html,application/xhtml+xml",
        },
        cache: "no-store",
      });
      clearTimeout(timeout);
      pagesChecked += 1;

      if (!res.ok) {
        errors.push({ url: feed.feedUrl, reason: `HTTP ${res.status}` });
        continue;
      }

      const html = await res.text();
      const normalizedText = normalizeGovernmentPageText(html);
      const contentHash = sha256(normalizedText);
      const existing = store.policySnapshots[feed.feedUrl];
      const nowIso = new Date().toISOString();

      if (!existing) {
        store.policySnapshots[feed.feedUrl] = {
          url: feed.feedUrl,
          sourceName: source.name,
          title: feed.name,
          contentHash,
          normalizedText,
          versionNumber: 1,
          capturedAt: nowIso,
        };
        snapshotsRecorded += 1;
        continue;
      }

      const diff = detectMeaningfulTextChange(existing.normalizedText, normalizedText);
      if (diff.changed) {
        let newChange: StoredPolicyChange = {
          id: crypto.randomUUID(),
          headline: `Detected update on ${source.name} — ${feed.name}`,
          category: feed.tier === "state" ? "State Nomination" : "Migration Policy",
          officialSource: source.name,
          officialReferenceUrl: feed.feedUrl,
          announcementDate: nowIso.slice(0, 10),
          publicationDate: nowIso.slice(0, 10),
          effectiveDate: "Not Yet Confirmed",
          previousRule: existing.normalizedText.slice(0, 350),
          newRule: normalizedText.slice(0, 350),
          affectedVisaSubclasses: [],
          affectedApplicants: "Not Yet Confirmed — human review required",
          transitionalArrangements: "Not Yet Confirmed",
          practicalImplications: `Automated snapshot hash changed (${Math.round(diff.changeRatio * 100)}% lexical delta). Verify directly on official portal.`,
          verificationSteps: [
            `Open official source page: ${feed.feedUrl}`,
            "Verify effective date and legislative instrument reference.",
          ],
          priority: "moderate",
          legalStatus: "unconfirmed",
          verificationStatus: "pending_human_review",
          lastCheckedAt: nowIso,
          createdAt: nowIso,
        };

        if (isGeminiConfigured()) {
          const aiDiff = await analyzePolicyDiffWithGemini({
            sourceName: source.name,
            url: feed.feedUrl,
            previousText: existing.normalizedText,
            currentText: normalizedText,
          });
          if (aiDiff && aiDiff.isMeaningfulPolicyChange) {
            newChange = {
              ...newChange,
              headline: aiDiff.headline,
              previousRule: aiDiff.previousRule,
              newRule: aiDiff.newRule,
              affectedVisaSubclasses: aiDiff.affectedVisaSubclasses,
              affectedApplicants: aiDiff.affectedApplicants,
              effectiveDate: aiDiff.effectiveDate || "Not Yet Confirmed",
              practicalImplications: aiDiff.practicalImplications,
              priority: aiDiff.priority,
              legalStatus: aiDiff.legalStatus,
              aiAnalysis: "AI-generated diff summary — flagged for mandatory human review before marking verified.",
              verificationStatus: "pending_human_review",
            };
          }
        }

        store.policyChanges.unshift(newChange);
        store.policySnapshots[feed.feedUrl] = {
          ...existing,
          contentHash,
          normalizedText,
          versionNumber: existing.versionNumber + 1,
          capturedAt: nowIso,
        };
        changesDetected += 1;
        snapshotsRecorded += 1;
      }
    } catch (err) {
      errors.push({
        url: feed.feedUrl,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  saveStore(store);
  return { pagesChecked, snapshotsRecorded, changesDetected, errors };
}
