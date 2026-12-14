"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message || data.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="modern-card p-6 sm:p-8">
        <span className="editorial-kicker text-[var(--accent-eucalyptus)]">Account Recovery</span>
        <h1 className="editorial-display mt-1 text-2xl font-bold text-[var(--ink)]">
          Reset Password
        </h1>
        <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
          Enter your registered email address to request a password reset link.
        </p>

        {message && (
          <div className="mt-4 border border-[var(--accent-eucalyptus)] bg-[var(--accent-eucalyptus-soft)] p-3 text-xs text-[var(--accent-eucalyptus)]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)]"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[var(--ink)] py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--paper)]"
          >
            {loading ? "Submitting..." : "Request Reset"}
          </button>
        </form>

        <div className="mt-5 border-t border-[var(--rule)] pt-4 text-center text-xs">
          <Link
            href="/auth/login"
            className="font-semibold text-[var(--accent-eucalyptus)] hover:underline"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
