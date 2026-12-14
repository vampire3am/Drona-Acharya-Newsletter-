"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Play,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
} from "lucide-react";
import type { DefaultBrandingSettings, SourceSeed } from "@/lib/catalog";
import type {
  StoredAiUsage,
  StoredAuditLog,
  StoredIngestionJob,
  StoredPolicyChange,
  StoredSourceHealth,
  UserRoleSlug,
} from "@/lib/store";
import { formatAuDateTime } from "@/lib/utils";

interface AdminOverviewData {
  database: { mode: string; configured: boolean };
  geminiConfigured: boolean;
  settings: DefaultBrandingSettings;
  stats: {
    totalUsers: number;
    totalArticles: number;
    totalMigrationArticles: number;
    totalSources: number;
    enabledSources: number;
    totalPolicies: number;
    pendingPolicyReviews: number;
    totalTokensToday: number;
    lastSuccessfulSyncAt: string | null;
  };
  users: Array<{
    id: string;
    email: string;
    name: string;
    role: UserRoleSlug;
    isActive: boolean;
    createdAt: string;
  }>;
  ingestionJobs: StoredIngestionJob[];
  aiUsage: StoredAiUsage[];
  auditLogs: StoredAuditLog[];
  sources: Array<SourceSeed & { health: StoredSourceHealth | null }>;
  policies: StoredPolicyChange[];
}

export function AdminDashboardClient() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<
    "overview" | "branding" | "sources" | "policies" | "users" | "logs"
  >("overview");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [formSettings, setFormSettings] = useState<DefaultBrandingSettings | null>(null);
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceBaseUrl, setNewSourceBaseUrl] = useState("");
  const [newSourceFeedUrl, setNewSourceFeedUrl] = useState("");
  const [newSourceOfficial, setNewSourceOfficial] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.status === 403) {
      setError(
        "Administrator or Editor authentication is required. Register or sign in with an Administrator account (the first registered account automatically receives Super Administrator privileges)."
      );
      return;
    }
    if (!res.ok) {
      setError("Unable to load administration telemetry.");
      return;
    }
    const payload = (await res.json()) as AdminOverviewData;
    setData(payload);
    setFormSettings(payload.settings);
    setError(null);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const triggerIngestion = async () => {
    setBusy("ingestion");
    try {
      const res = await fetch("/api/ingestion/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: "all", enrichWithAi: true }),
      });
      const out = await res.json();
      if (res.ok) {
        notify(
          `Live sync complete: ${out.job.articlesIngested} new articles ingested, ${out.job.duplicatesSkipped} duplicates skipped.`
        );
        load();
      } else {
        notify(out.error || "Sync failed");
      }
    } finally {
      setBusy(null);
    }
  };

  const triggerPolicyMonitor = async () => {
    setBusy("policy");
    try {
      const res = await fetch("/api/policy-monitor/run", { method: "POST" });
      const out = await res.json();
      if (res.ok) {
        notify(
          `Policy monitor checked ${out.pagesChecked} official pages (${out.changesDetected} changes detected).`
        );
        load();
      } else {
        notify(out.error || "Policy monitor failed");
      }
    } finally {
      setBusy(null);
    }
  };

  const saveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSettings) return;
    setBusy("settings");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formSettings),
      });
      if (res.ok) {
        notify("Branding, logo, colours, and Gemini AI configuration saved.");
        load();
      } else {
        const d = await res.json();
        notify(d.error || "Failed to save settings");
      }
    } finally {
      setBusy(null);
    }
  };

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceName.trim() || !newSourceBaseUrl.trim()) return;
    setBusy("add-source");
    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSourceName.trim(),
          baseUrl: newSourceBaseUrl.trim(),
          feedUrl: newSourceFeedUrl.trim() || undefined,
          sourceType: newSourceOfficial ? "official_government" : "national_news",
          isOfficial: newSourceOfficial,
        }),
      });
      const out = await res.json();
      if (res.ok) {
        setNewSourceName("");
        setNewSourceBaseUrl("");
        setNewSourceFeedUrl("");
        notify(`Source "${out.source.name}" added without code changes.`);
        load();
      } else {
        notify(out.error || "Could not add source");
      }
    } finally {
      setBusy(null);
    }
  };

  const toggleSource = async (slug: string) => {
    await fetch("/api/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", slug }),
    });
    load();
  };

  const testSourceUrl = async (url: string) => {
    setBusy(`test:${url}`);
    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", url }),
      });
      const out = await res.json();
      notify(
        out.ok
          ? `Reachable (${out.status}) in ${out.latencyMs}ms — ${out.contentType || "OK"}`
          : `Source test failed: ${out.error || out.status}`
      );
    } finally {
      setBusy(null);
    }
  };

  const approvePolicy = async (id: string) => {
    await fetch("/api/policies", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, verificationStatus: "verified" }),
    });
    notify("Policy record marked human-verified.");
    load();
  };

  const updateUserRole = async (userId: string, role: UserRoleSlug) => {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    notify("User role updated.");
    load();
  };

  if (error) {
    return (
      <div className="modern-card p-6">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-ochre)]">
          <ShieldCheck className="h-4 w-4" /> Restricted Administration Desk
        </div>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">{error}</p>
        <div className="mt-4 flex gap-3">
          <a
            href="/auth/login"
            className="bg-[var(--ink)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)]"
          >
            Sign In
          </a>
          <a
            href="/auth/register"
            className="border border-[var(--rule-strong)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]"
          >
            Register First Super Admin
          </a>
        </div>
      </div>
    );
  }

  if (!data || !formSettings) {
    return <div className="p-8 font-mono text-xs text-[var(--ink-muted)]">Loading administration ledger...</div>;
  }

  return (
    <div className="space-y-8">
      {toast && (
        <div className="border border-[var(--accent-eucalyptus)] bg-[var(--accent-eucalyptus-soft)] px-4 py-3 font-mono text-xs font-semibold text-[var(--accent-eucalyptus)]">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 modern-card p-5 sm:p-6">
        <div>
          <span className="editorial-kicker text-[var(--accent-eucalyptus)]">
            Operations &amp; Editorial Control
          </span>
          <h1 className="editorial-display mt-1 text-3xl font-bold text-[var(--ink)]">
            Administration Panel
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Configure publication branding, Gemini AI models, official news sources, policy
            approvals, RBAC roles, and system telemetry.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={triggerIngestion}
            disabled={busy === "ingestion"}
            className="inline-flex items-center gap-1.5 bg-[var(--accent-eucalyptus)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy === "ingestion" ? "animate-spin" : ""}`} />
            {busy === "ingestion" ? "Syncing..." : "Run RSS Sync"}
          </button>
          <button
            type="button"
            onClick={triggerPolicyMonitor}
            disabled={busy === "policy"}
            className="inline-flex items-center gap-1.5 bg-[var(--ink)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {busy === "policy" ? "Checking..." : "Policy Monitor"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-5 border-b border-[var(--rule)] pb-2.5">
        {[
          { id: "overview", label: "Overview" },
          { id: "branding", label: "Branding & AI" },
          { id: "sources", label: `Sources (${data.stats.totalSources})` },
          { id: "policies", label: `Approvals (${data.stats.pendingPolicyReviews})` },
          { id: "users", label: `Users (${data.stats.totalUsers})` },
          { id: "logs", label: "Jobs & Audit" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`font-mono text-xs uppercase tracking-wider transition ${
              tab === t.id
                ? "font-semibold text-[var(--ink)] underline decoration-[var(--accent-eucalyptus)] decoration-2 underline-offset-[11px]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 border-y border-[var(--rule)] bg-[var(--sheet)] sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-b border-[var(--rule)] p-5 sm:border-r lg:border-b-0">
            <span className="editorial-kicker text-[var(--ink-muted)]">Database</span>
            <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">
              {data.database.configured ? "Neon PostgreSQL Active" : "Local Fallback"}
            </div>
          </div>
          <div className="border-b border-[var(--rule)] p-5 lg:border-b-0 lg:border-r">
            <span className="editorial-kicker text-[var(--ink-muted)]">Gemini AI</span>
            <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">
              {data.geminiConfigured ? data.settings.geminiModel : "Key Missing"}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
              {data.stats.totalTokensToday.toLocaleString()} /{" "}
              {data.settings.dailyAiTokenBudget.toLocaleString()} tokens today
            </div>
          </div>
          <div className="border-b border-[var(--rule)] p-5 sm:border-b-0 sm:border-r">
            <span className="editorial-kicker text-[var(--ink-muted)]">Ingested Archive</span>
            <div className="editorial-display mt-1 text-2xl font-bold text-[var(--ink)]">
              {data.stats.totalArticles}
            </div>
            <div className="font-mono text-[11px] text-[var(--accent-eucalyptus)]">
              {data.stats.totalMigrationArticles} migration-tagged
            </div>
          </div>
          <div className="p-5">
            <span className="editorial-kicker text-[var(--ink-muted)]">Registered Users</span>
            <div className="editorial-display mt-1 text-2xl font-bold text-[var(--ink)]">
              {data.stats.totalUsers}
            </div>
            <div suppressHydrationWarning className="font-mono text-[10px] text-[var(--ink-muted)]">
              Sync:{" "}
              {data.stats.lastSuccessfulSyncAt
                ? formatAuDateTime(data.stats.lastSuccessfulSyncAt)
                : "Pending"}
            </div>
          </div>
        </div>
      )}

      {tab === "branding" && (
        <form
          onSubmit={saveBranding}
          className="space-y-5 border-t border-[var(--rule)] bg-[var(--sheet)] p-6"
        >
          <h2 className="editorial-headline text-xl font-bold">
            Branding, Colours &amp; Gemini Model Configuration
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="editorial-kicker text-[var(--ink-muted)]">Publication Name</span>
              <input
                type="text"
                value={formSettings.appName}
                onChange={(e) => setFormSettings({ ...formSettings, appName: e.target.value })}
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs">
              <span className="editorial-kicker text-[var(--ink-muted)]">Organisation</span>
              <input
                type="text"
                value={formSettings.organisationName}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, organisationName: e.target.value })
                }
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs sm:col-span-2">
              <span className="editorial-kicker text-[var(--ink-muted)]">Masthead Tagline</span>
              <input
                type="text"
                value={formSettings.tagline}
                onChange={(e) => setFormSettings({ ...formSettings, tagline: e.target.value })}
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs">
              <span className="editorial-kicker text-[var(--ink-muted)]">Logo URL</span>
              <input
                type="text"
                value={formSettings.logoUrl}
                onChange={(e) => setFormSettings({ ...formSettings, logoUrl: e.target.value })}
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs">
              <span className="editorial-kicker text-[var(--ink-muted)]">Gemini Model</span>
              <input
                type="text"
                value={formSettings.geminiModel}
                onChange={(e) => setFormSettings({ ...formSettings, geminiModel: e.target.value })}
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 font-mono text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs">
              <span className="editorial-kicker text-[var(--ink-muted)]">Embedding Model</span>
              <input
                type="text"
                value={formSettings.geminiEmbeddingModel}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, geminiEmbeddingModel: e.target.value })
                }
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 font-mono text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs">
              <span className="editorial-kicker text-[var(--ink-muted)]">Daily Token Budget</span>
              <input
                type="number"
                value={formSettings.dailyAiTokenBudget}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, dailyAiTokenBudget: Number(e.target.value) })
                }
                className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 font-mono text-[var(--ink)]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={busy === "settings"}
            className="inline-flex items-center gap-1.5 bg-[var(--ink)] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)]"
          >
            <Save className="h-3.5 w-3.5" /> Save Settings
          </button>
        </form>
      )}

      {tab === "sources" && (
        <div className="space-y-6">
          <form
            onSubmit={addSource}
            className="grid grid-cols-1 gap-3 border-y border-[var(--rule)] bg-[var(--sheet)] p-4 text-xs md:grid-cols-5"
          >
            <input
              type="text"
              value={newSourceName}
              onChange={(e) => setNewSourceName(e.target.value)}
              placeholder="Source name"
              className="border border-[var(--rule)] bg-[var(--paper)] px-3 py-2"
            />
            <input
              type="url"
              value={newSourceBaseUrl}
              onChange={(e) => setNewSourceBaseUrl(e.target.value)}
              placeholder="https://example.gov.au"
              className="border border-[var(--rule)] bg-[var(--paper)] px-3 py-2"
            />
            <input
              type="url"
              value={newSourceFeedUrl}
              onChange={(e) => setNewSourceFeedUrl(e.target.value)}
              placeholder="RSS URL (optional)"
              className="border border-[var(--rule)] bg-[var(--paper)] px-3 py-2"
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={newSourceOfficial}
                onChange={(e) => setNewSourceOfficial(e.target.checked)}
                className="accent-[var(--accent-eucalyptus)]"
              />
              Official Gov
            </label>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 bg-[var(--ink)] px-3 py-2 font-mono text-xs font-semibold uppercase text-[var(--paper)]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Source
            </button>
          </form>

          <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] bg-[var(--sheet)]">
            {data.sources.map((s) => (
              <div
                key={s.slug}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[var(--ink)]">
                    {s.name}{" "}
                    <span className="font-mono text-[11px] font-normal text-[var(--ink-muted)]">
                      ({s.domain})
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{s.accessNotes}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => testSourceUrl(s.feeds[0]?.feedUrl || s.baseUrl)}
                    className="border border-[var(--rule)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase hover:border-[var(--rule-strong)]"
                  >
                    Test Live
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSource(s.slug)}
                    className={`border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase ${
                      s.isEnabled
                        ? "border-[var(--accent-eucalyptus)] text-[var(--accent-eucalyptus)]"
                        : "border-[var(--rule)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {s.isEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "policies" && (
        <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] bg-[var(--sheet)]">
          {data.policies.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs"
            >
              <div>
                <div className="editorial-headline text-base font-bold text-[var(--ink)]">
                  {p.headline}
                </div>
                <div className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {p.officialSource} • {p.legalStatus} • {p.verificationStatus}
                </div>
              </div>
              {p.verificationStatus !== "verified" ? (
                <button
                  type="button"
                  onClick={() => approvePolicy(p.id)}
                  className="inline-flex items-center gap-1 bg-[var(--accent-eucalyptus)] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--accent-eucalyptus)]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] bg-[var(--sheet)]">
          {data.users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
            >
              <div>
                <div className="font-semibold text-[var(--ink)]">{u.name}</div>
                <div className="font-mono text-[11px] text-[var(--ink-muted)]">{u.email}</div>
              </div>
              <select
                value={u.role}
                onChange={(e) => updateUserRole(u.id, e.target.value as UserRoleSlug)}
                className="border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 font-mono text-xs"
              >
                <option value="super_admin">Super Administrator</option>
                <option value="admin">Administrator</option>
                <option value="editor">Editor</option>
                <option value="migration_professional">Migration Professional</option>
                <option value="research_analyst">Research Analyst</option>
                <option value="registered_user">Registered User</option>
                <option value="guest">Guest</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {tab === "logs" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="modern-card bg-[var(--sheet)] p-5 text-xs">
            <h3 className="editorial-headline mb-3 text-lg font-bold">Recent Ingestion Jobs</h3>
            {data.ingestionJobs.length === 0 ? (
              <p className="text-[var(--ink-muted)]">No ingestion jobs logged yet.</p>
            ) : (
              <div className="divide-y divide-[var(--rule)]">
                {data.ingestionJobs.map((j) => (
                  <div key={j.id} className="py-2.5">
                    <div className="font-mono font-semibold uppercase">
                      {j.tier} • {j.status}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      Sources: {j.sourcesProcessed} | New: {j.articlesIngested} | Dupes:{" "}
                      {j.duplicatesSkipped}
                    </div>
                    <div
                      suppressHydrationWarning
                      className="font-mono text-[10px] text-[var(--ink-muted)]"
                    >
                      {formatAuDateTime(j.startedAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modern-card bg-[var(--sheet)] p-5 text-xs">
            <h3 className="editorial-headline mb-3 text-lg font-bold">Security Audit Trail</h3>
            {data.auditLogs.length === 0 ? (
              <p className="text-[var(--ink-muted)]">No audit events recorded yet.</p>
            ) : (
              <div className="divide-y divide-[var(--rule)]">
                {data.auditLogs.map((l) => (
                  <div key={l.id} className="py-2.5">
                    <div className="font-mono font-semibold">{l.action}</div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      Actor: {l.actorEmail || "system"} • {l.resourceType}
                    </div>
                    <div
                      suppressHydrationWarning
                      className="font-mono text-[10px] text-[var(--ink-muted)]"
                    >
                      {formatAuDateTime(l.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
