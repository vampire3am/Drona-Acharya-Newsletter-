import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getApplicationSettings } from "@/lib/store";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getApplicationSettings()]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="modern-card p-6 sm:p-8">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">Reader Account</span>
        <h1 className="editorial-display mt-1 text-3xl font-bold text-[var(--ink)]">
          Account &amp; Preferences
        </h1>

        <div className="mt-6 text-xs">
          {user ? (
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="border-t border-[var(--rule)] pt-3">
                <dt className="editorial-kicker text-[var(--ink-muted)]">Signed-in Reader</dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--ink)]">{user.name}</dd>
              </div>
              <div className="border-t border-[var(--rule)] pt-3">
                <dt className="editorial-kicker text-[var(--ink-muted)]">Email</dt>
                <dd className="mt-1 font-mono text-sm text-[var(--ink)]">{user.email}</dd>
              </div>
              <div className="border-t border-[var(--rule)] pt-3">
                <dt className="editorial-kicker text-[var(--ink-muted)]">RBAC Role</dt>
                <dd className="mt-1 font-mono text-sm font-semibold uppercase text-[var(--accent-eucalyptus)]">
                  {user.role.replace(/_/g, " ")}
                </dd>
              </div>
              <div className="border-t border-[var(--rule)] pt-3">
                <dt className="editorial-kicker text-[var(--ink-muted)]">Publication</dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--ink)]">{settings.appName}</dd>
              </div>
            </dl>
          ) : (
            <div className="border-t border-[var(--rule)] pt-4">
              <p className="text-sm text-[var(--ink-secondary)]">
                You are browsing as a Guest. Sign in or register to persist watchlists, alert rules,
                and research notes across sessions.
              </p>
              <div className="mt-4 flex gap-3">
                <Link
                  href="/auth/login"
                  className="bg-[var(--ink)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)]"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register"
                  className="border border-[var(--rule-strong)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]"
                >
                  Create Account
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
