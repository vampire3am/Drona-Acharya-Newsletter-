import React from "react";
import type { Metadata } from "next";
import { NotificationsClient } from "@/components/NotificationsClient";

export const metadata: Metadata = {
  title: "Notifications & Alerts",
  robots: { index: false, follow: false },
};

export default function NotificationsPage() {
  return (
    <div className="space-y-8">
      <header className="modern-card p-5 sm:p-7">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">Wire Alerts</span>
        <h1 className="editorial-display mt-1 text-3xl font-bold text-[var(--ink)]">
          Notifications &amp; Alert Subscriptions
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Subscribe to Australian migration policy changes, specific visa subclasses, state
          nomination announcements, and custom keywords.
        </p>
      </header>
      <NotificationsClient />
    </div>
  );
}
