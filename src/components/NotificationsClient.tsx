"use client";

import React, { useEffect, useState } from "react";
import { CheckCheck, Plus, Trash2 } from "lucide-react";
import type { StoredAlertRule, StoredNotification } from "@/lib/store";
import { formatRelativeTime } from "@/lib/utils";

export function NotificationsClient() {
  const [notifications, setNotifications] = useState<StoredNotification[]>([]);
  const [rules, setRules] = useState<StoredAlertRule[]>([]);
  const [name, setName] = useState("");
  const [topicType, setTopicType] = useState("migration_policy");
  const [matchValue, setMatchValue] = useState("");
  const [frequency, setFrequency] = useState<"immediate" | "daily" | "weekly">("immediate");

  const load = async () => {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications || []);
      setRules(data.alertRules || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !matchValue.trim()) return;
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        topicType,
        matchValue: matchValue.trim(),
        channels: ["in_app"],
        frequency,
      }),
    });
    setName("");
    setMatchValue("");
    load();
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    load();
  };

  const deleteRule = async (id: string) => {
    await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <section className="modern-card p-5 lg:col-span-5">
        <h2 className="editorial-headline text-lg font-bold text-[var(--ink)]">
          Alert Subscriptions
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Duplicate-protected triggers evaluated on every live ingestion cycle.
        </p>

        <form onSubmit={createRule} className="mt-4 space-y-3 text-xs">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Subscription label (e.g. Subclass 482 & NSW)"
            className="w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
          />
          <select
            value={topicType}
            onChange={(e) => setTopicType(e.target.value)}
            className="w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
          >
            <option value="migration_policy">Migration Policy Changes</option>
            <option value="pr_update">Permanent Residency Updates</option>
            <option value="visa">Specific Visa Subclass</option>
            <option value="state">State Nomination Jurisdiction</option>
            <option value="occupation">Occupation / ANZSCO Keyword</option>
            <option value="breaking">Breaking National News</option>
            <option value="weather">Weather &amp; Emergency Warnings</option>
            <option value="keyword">Custom Keyword</option>
          </select>
          <input
            type="text"
            value={matchValue}
            onChange={(e) => setMatchValue(e.target.value)}
            placeholder="Match term (e.g. 482, NSW, RBA, SkillSelect)"
            className="w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
          />
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as typeof frequency)}
            className="w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
          >
            <option value="immediate">Immediate High-Priority</option>
            <option value="daily">Daily Digest</option>
            <option value="weekly">Weekly Digest</option>
          </select>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 bg-[var(--ink)] py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)]"
          >
            <Plus className="h-3.5 w-3.5" /> Subscribe
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--rule)] pt-4">
          <h3 className="editorial-kicker text-[var(--ink-muted)]">
            Active Rules ({rules.length})
          </h3>
          <div className="mt-2 divide-y divide-[var(--rule)]">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-[var(--ink)]">{r.name}</div>
                  <div className="font-mono text-[10px] text-[var(--ink-muted)]">
                    {r.topicType.replace(/_/g, " ")} • &ldquo;{r.matchValue}&rdquo; • {r.frequency}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRule(r.id)}
                  className="text-[var(--ink-muted)] hover:text-[var(--accent-alert)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="modern-card p-5 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
          <h2 className="editorial-headline text-lg font-bold text-[var(--ink)]">
            Alert Dispatch Inbox ({notifications.length})
          </h2>
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--accent-eucalyptus)] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="py-6 text-xs text-[var(--ink-muted)]">
            No alerts triggered yet. Matching live dispatches will appear here automatically.
          </p>
        ) : (
          <div className="divide-y divide-[var(--rule)]">
            {notifications.map((n) => (
              <div key={n.id} className="py-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ink)]">{n.title}</span>
                  <span
                    suppressHydrationWarning
                    className="font-mono text-[10px] text-[var(--ink-muted)]"
                  >
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-[var(--ink-secondary)]">{n.body}</p>
                {n.linkUrl && (
                  <a
                    href={n.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block font-mono text-[11px] font-semibold text-[var(--accent-eucalyptus)] hover:underline"
                  >
                    Open source →
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
