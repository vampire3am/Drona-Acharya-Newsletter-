import { NextResponse } from "next/server";
import { z } from "zod";
import { canManageSystem, getCurrentUser } from "@/lib/auth";
import { loadStore, recordAuditLog, saveStore } from "@/lib/store";
import { validateExternalSourceUrl } from "@/lib/security";
import { slugify } from "@/lib/utils";

const AddSourceSchema = z.object({
  name: z.string().min(2).max(150),
  baseUrl: z.string().url(),
  feedUrl: z.string().url().optional(),
  sourceType: z.enum([
    "official_government",
    "state_government",
    "regulator",
    "national_news",
    "sports",
    "international_gov",
  ]),
  isOfficial: z.boolean().default(false),
  defaultCategorySlug: z.string().default("breaking-news"),
  pollingIntervalMinutes: z.number().int().min(5).max(1440).default(15),
  accessNotes: z.string().default("Added via Administration Panel"),
});

export async function GET() {
  const store = loadStore();
  return NextResponse.json({
    sources: store.sources.map((s) => ({
      ...s,
      health: store.sourceHealth[s.slug] ?? null,
    })),
    lastSuccessfulSyncAt: store.lastSuccessfulSyncAt ?? null,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!canManageSystem(user)) {
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);

  // Live source connectivity test action
  if (body?.action === "test" && typeof body.url === "string") {
    const store = loadStore();
    const allowedDomains = store.sources.map((s) => s.domain);
    const parsedHost = (() => {
      try {
        return new URL(body.url).hostname;
      } catch {
        return "";
      }
    })();
    const check = validateExternalSourceUrl(body.url, [...allowedDomains, parsedHost].filter(Boolean));
    if (!check.ok) {
      return NextResponse.json({ ok: false, error: check.reason }, { status: 400 });
    }
    const start = Date.now();
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(body.url, {
        signal: controller.signal,
        headers: { "User-Agent": "SamirsNewsletter-SourceTester/1.0" },
        cache: "no-store",
      });
      clearTimeout(t);
      return NextResponse.json({
        ok: res.ok,
        status: res.status,
        contentType: res.headers.get("content-type"),
        latencyMs: Date.now() - start,
      });
    } catch (err) {
      return NextResponse.json({
        ok: false,
        error: err instanceof Error ? err.message : "Network error",
        latencyMs: Date.now() - start,
      });
    }
  }

  // Toggle source enabled state
  if (body?.action === "toggle" && typeof body.slug === "string") {
    const store = loadStore();
    const src = store.sources.find((s) => s.slug === body.slug);
    if (!src) return NextResponse.json({ error: "Source not found" }, { status: 404 });
    src.isEnabled = !src.isEnabled;
    saveStore(store);
    await recordAuditLog({
      actorEmail: user!.email,
      action: "source.toggled",
      resourceType: "source",
      resourceId: src.slug,
      details: { isEnabled: src.isEnabled },
    });
    return NextResponse.json({ source: src });
  }

  // Add new configurable source
  const parsed = AddSourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid source" }, { status: 400 });
  }

  const domain = new URL(parsed.data.baseUrl).hostname.replace(/^www\./, "");
  const check = validateExternalSourceUrl(parsed.data.baseUrl, [domain]);
  if (!check.ok) {
    return NextResponse.json({ error: check.reason }, { status: 400 });
  }

  const store = loadStore();
  const slug = slugify(parsed.data.name);
  if (store.sources.some((s) => s.slug === slug)) {
    return NextResponse.json({ error: "A source with this name already exists." }, { status: 409 });
  }

  const newSource = {
    slug,
    name: parsed.data.name,
    domain,
    baseUrl: parsed.data.baseUrl,
    sourceType: parsed.data.sourceType,
    reliabilityTier: parsed.data.isOfficial
      ? ("primary_official" as const)
      : ("authoritative_media" as const),
    isOfficial: parsed.data.isOfficial,
    isEnabled: true,
    pollingIntervalMinutes: parsed.data.pollingIntervalMinutes,
    accessNotes: parsed.data.accessNotes,
    feeds: parsed.data.feedUrl
      ? [
          {
            name: `${parsed.data.name} Primary Feed`,
            feedUrl: parsed.data.feedUrl,
            method: "rss" as const,
            defaultCategorySlug: parsed.data.defaultCategorySlug,
            tier: "general" as const,
            isEnabled: true,
          },
        ]
      : [],
  };

  store.sources.push(newSource);
  saveStore(store);
  await recordAuditLog({
    actorEmail: user!.email,
    action: "source.created",
    resourceType: "source",
    resourceId: slug,
    details: { domain },
  });

  return NextResponse.json({ source: newSource }, { status: 201 });
}
