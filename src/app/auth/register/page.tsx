"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [requestedRole, setRequestedRole] = useState("migration_professional");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, requestedRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="modern-card p-6 sm:p-8">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">Subscription</span>
        <h1 className="editorial-display mt-1 text-2xl font-bold text-[var(--ink)]">
          Create Account
        </h1>
        <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
          The first account registered on a fresh deployment is provisioned as{" "}
          <strong className="text-[var(--ink)]">Super Administrator</strong> for initial setup.
        </p>

        {error && (
          <div className="mt-4 border border-[var(--accent-alert)] bg-[var(--accent-alert-soft)] p-3 text-xs font-semibold text-[var(--accent-alert)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
          <label className="block">
            <span className="editorial-kicker text-[var(--ink-muted)]">Full Name</span>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
            />
          </label>
          <label className="block">
            <span className="editorial-kicker text-[var(--ink-muted)]">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
            />
          </label>
          <label className="block">
            <span className="editorial-kicker text-[var(--ink-muted)]">
              Password (min. 8 characters)
            </span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
            />
          </label>
          <label className="block">
            <span className="editorial-kicker text-[var(--ink-muted)]">Profile Role</span>
            <select
              value={requestedRole}
              onChange={(e) => setRequestedRole(e.target.value)}
              className="mt-1.5 w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
            >
              <option value="migration_professional">Migration Professional / Agent</option>
              <option value="research_analyst">Research Analyst</option>
              <option value="registered_user">Registered Reader</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[var(--ink)] py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)] disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>

        <p className="mt-5 border-t border-[var(--rule)] pt-4 text-center text-xs text-[var(--ink-muted)]">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-[var(--accent-eucalyptus)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
