"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from "lucide-react";
import { ALL_NAV_MODULES, type DefaultBrandingSettings } from "@/lib/catalog";
import type { SessionUser } from "@/lib/auth";
import { BrandLogo } from "./BrandLogo";
import { useTheme } from "./ThemeProvider";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  "Core",
  "Migration & Visas",
  "National & Government",
  "Economy & Business",
  "Society & Science",
  "Lifestyle & Sport",
  "Workspace & Admin",
] as const;

interface AppShellProps {
  settings: DefaultBrandingSettings;
  user: SessionUser | null;
  children: React.ReactNode;
}

export function AppShell({ settings, user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const groupedModules = useMemo(() => {
    return NAV_GROUPS.map((group) => ({
      group,
      items: ALL_NAV_MODULES.filter((m) => m.group === group),
    }));
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setDirectoryOpen(false);
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
    router.push("/");
  };

  const primaryNav = [
    { label: "Today", href: "/" },
    { label: "Migration", href: "/migration" },
    { label: "PR", href: "/permanent-residency" },
    { label: "Visas", href: "/visas" },
    { label: "States", href: "/states" },
    { label: "Occupations", href: "/occupations" },
    { label: "Reports", href: "/reports" },
  ];

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--paper)] text-[var(--ink)]">
      {/* Sleek Modern Single-Tier Header */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--rule)] bg-[var(--sheet)]/95">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <BrandLogo
            appName={settings.appName}
            tagline={settings.tagline}
            logoUrl={settings.logoUrl}
            compact
          />

          {/* Center: Focused Clean Navigation (Desktop) */}
          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {primaryNav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition",
                    active
                      ? "bg-[var(--ink)] text-[var(--paper)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setDirectoryOpen((v) => !v)}
              className="inline-flex whitespace-nowrap items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)]"
            >
              Sections
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  directoryOpen && "rotate-180"
                )}
              />
            </button>
          </nav>

          {/* Right: Refined Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search platform"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)]"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/assistant"
              className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[var(--accent-eucalyptus)] px-3.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Research</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)] sm:inline-flex"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--accent-ochre)]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/notifications"
              aria-label="Notifications"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)] md:inline-flex"
            >
              <Bell className="h-4 w-4" />
            </Link>

            {user ? (
              <div className="hidden items-center gap-1.5 md:flex">
                {(user.role === "super_admin" ||
                  user.role === "admin" ||
                  user.role === "editor") && (
                  <Link
                    href="/admin"
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--accent-eucalyptus-soft)] px-3 text-xs font-semibold text-[var(--accent-eucalyptus)]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin
                  </Link>
                )}
                <Link
                  href="/settings"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--rule)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[84px] truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="hidden h-9 shrink-0 whitespace-nowrap items-center rounded-full border border-[var(--rule)] px-3.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--paper-subtle)] md:inline-flex"
              >
                Sign in
              </Link>
            )}

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setDirectoryOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)] transition hover:bg-[var(--paper-subtle)] lg:hidden"
            >
              {directoryOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Clean Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[var(--rule)] bg-[var(--paper)] px-4 py-3 sm:px-6 lg:px-8">
            <form
              onSubmit={handleGlobalSearch}
              className="mx-auto flex max-w-2xl items-center gap-2"
              role="search"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Australian news, Subclass 482, NSW nomination, ANZSCO codes..."
                  aria-label="Global intelligence search"
                  className="h-10 w-full rounded-full border border-[var(--rule)] bg-[var(--sheet)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder-[var(--ink-muted)] focus:border-[var(--accent-eucalyptus)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-10 rounded-full bg-[var(--ink)] px-5 text-xs font-semibold text-[var(--paper)] transition hover:opacity-90"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Clean Categorized 43-Section Directory Modal/Drawer */}
      {directoryOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/35"
            onClick={() => setDirectoryOpen(false)}
          />
          <nav
            aria-label="Complete 43-module directory"
            className="relative z-10 flex h-full w-full max-w-3xl flex-col overflow-y-auto bg-[var(--sheet)] p-6 text-[var(--ink)] shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[var(--rule)] pb-4">
              <div>
                <h2 className="editorial-headline text-2xl font-semibold">
                  Explore All 43 Sections
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Migration intelligence, national news desks, tools, and workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirectoryOpen(false)}
                aria-label="Close mobile menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rule)] text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile Quick Account & Theme Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--paper-subtle)] p-3 md:hidden">
              <div className="flex items-center gap-2">
                {user ? (
                  <>
                    <Link
                      href="/settings"
                      onClick={() => setDirectoryOpen(false)}
                      className="rounded-full bg-[var(--sheet)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
                    >
                      {user.name}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-xs text-[var(--ink-muted)]"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <Link
                    href="/auth/login"
                    onClick={() => setDirectoryOpen(false)}
                    className="rounded-full bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--paper)]"
                  >
                    Sign in
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sheet)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
              {groupedModules.map(({ group, items }) => (
                <div key={group}>
                  <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {group}
                  </h3>
                  <ul className="space-y-1">
                    {items.map((mod) => {
                      const active = pathname === mod.href;
                      return (
                        <li key={mod.slug}>
                          <Link
                            href={mod.href}
                            onClick={() => setDirectoryOpen(false)}
                            className={cn(
                              "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition",
                              active
                                ? "bg-[var(--accent-eucalyptus-soft)] font-semibold text-[var(--accent-eucalyptus)]"
                                : "text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)]"
                            )}
                          >
                            <span>{mod.name}</span>
                            {mod.isPriority && !active && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-eucalyptus)]" />
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </nav>
        </div>
      )}

      {/* Breathable Modern Content Canvas */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8"
      >
        {children}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="no-print mt-16 border-t border-[var(--rule)] bg-[var(--sheet)]">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-12 text-xs text-[var(--ink-secondary)] sm:px-6 md:grid-cols-12 lg:px-8">
          <div className="md:col-span-4">
            <BrandLogo appName={settings.appName} logoUrl={settings.logoUrl} compact />
            <p className="mt-3 max-w-sm leading-relaxed text-[var(--ink-muted)]">
              Source-backed Australian news, migration policy intelligence, visa and state
              nomination tracking, and grounded Gemini AI research.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 md:col-span-4">
            {[
              { label: "Migration Centre", href: "/migration" },
              { label: "Permanent Residency", href: "/permanent-residency" },
              { label: "Visa Database", href: "/visas" },
              { label: "State Nomination", href: "/states" },
              { label: "Occupation & Skills", href: "/occupations" },
              { label: "Law & Legislation", href: "/legislation" },
              { label: "International Compare", href: "/international" },
              { label: "Official Sources", href: "/sources" },
              { label: "AI Research Desk", href: "/assistant" },
              { label: "Administration", href: "/admin" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[var(--ink-secondary)] transition hover:text-[var(--ink)]"
              >
                {l.label}
              </Link>
            ))}
          </div>

          <div className="rounded-2xl bg-[var(--paper-subtle)] p-4 text-[11px] leading-relaxed text-[var(--ink-muted)] md:col-span-4">
            <p className="font-semibold text-[var(--ink)]">Research &amp; Legal Notice</p>
            <p className="mt-1">
              Intelligence and AI summaries on {settings.appName} are for research assistance only
              and do not constitute individualised migration or legal advice. Always verify current
              criteria directly on{" "}
              <a
                href="https://immi.homeaffairs.gov.au"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[var(--ink)] underline"
              >
                immi.homeaffairs.gov.au
              </a>{" "}
              and{" "}
              <a
                href="https://www.legislation.gov.au"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[var(--ink)] underline"
              >
                legislation.gov.au
              </a>
              .
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
