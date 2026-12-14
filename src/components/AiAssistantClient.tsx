"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Download, Globe, Send, Sparkles } from "lucide-react";
import type { StoredConversation } from "@/lib/store";

const SAMPLE_QUESTIONS = [
  "Compare Australian visa Subclass 189, 190, and 491 pathways.",
  "What are the three streams of the Skills in Demand Subclass 482 visa?",
  "Which Australian states offer offshore nomination options and what are their rules?",
  "Compare Australia and Canada skilled migration pathways using official criteria.",
  "What changed in Australian migration policy and tribunal review (ART)?",
  "Summarise today's top Australian news and economic developments.",
];

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ title: string; url: string; source: string; date?: string }>;
  modelUsed?: string;
}

export function AiAssistantClient() {
  const [question, setQuestion] = useState("");
  const [useWebGrounding, setUseWebGrounding] = useState(true);
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [history, setHistory] = useState<StoredConversation[]>([]);

  const loadHistory = async () => {
    const res = await fetch("/api/assistant");
    if (res.ok) {
      const data = await res.json();
      setHistory(data.conversations || []);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const askQuestion = async (text: string) => {
    if (!text.trim() || loading) return;
    const prompt = text.trim();
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", content: prompt }]);
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, conversationId, useWebGrounding }),
      });
      const data = await res.json();
      if (res.ok) {
        setConversationId(data.conversationId);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.answer,
            citations: data.citations || [],
            modelUsed: data.modelUsed,
          },
        ]);
        loadHistory();
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `Error: ${data.error || "Unable to complete request."}` },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Network error while contacting the AI Research Desk." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const md = messages
      .map((m) => {
        const cites =
          m.citations && m.citations.length > 0
            ? "\n\nSources:\n" +
              m.citations.map((c) => `- ${c.title} (${c.source}): ${c.url}`).join("\n")
            : "";
        return `### ${m.role === "user" ? "Inquiry" : "Samir's Newsletter AI Research"}\n\n${m.content}${cites}`;
      })
      .join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `samirs-newsletter-research-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Saved History */}
      <aside className="modern-card p-5 lg:col-span-3">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Saved Research
          </h2>
          <button
            type="button"
            onClick={() => {
              setConversationId(undefined);
              setMessages([]);
            }}
            className="rounded-full bg-[var(--ink)] px-3 py-1 text-[11px] font-semibold text-[var(--paper)]"
          >
            + New
          </button>
        </div>

        <div className="space-y-1">
          {history.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              Your research sessions will be saved here automatically.
            </p>
          ) : (
            history.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setConversationId(c.id);
                  setMessages(
                    c.messages.map((m) => ({
                      role: m.role,
                      content: m.content,
                      citations: m.citations,
                      modelUsed: m.modelUsed,
                    }))
                  );
                }}
                className={`block w-full rounded-xl px-3 py-2.5 text-left text-xs transition ${
                  conversationId === c.id
                    ? "bg-[var(--accent-eucalyptus-soft)] font-semibold text-[var(--accent-eucalyptus)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--paper-subtle)]"
                }`}
              >
                <div className="truncate">{c.title}</div>
                <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">
                  {c.messages.length} messages
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Conversational Research Canvas */}
      <div className="modern-card flex flex-col overflow-hidden lg:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-eucalyptus-soft)] text-[var(--accent-eucalyptus)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h1 className="editorial-headline text-lg font-semibold text-[var(--ink)]">
                AI Migration &amp; Policy Research Assistant
              </h1>
              <p className="text-xs text-[var(--ink-muted)]">
                Powered by Google Gemini · Prioritises official Australian .gov.au sources
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--rule)] px-3 py-1.5 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={useWebGrounding}
                onChange={(e) => setUseWebGrounding(e.target.checked)}
                className="accent-[var(--accent-eucalyptus)]"
              />
              <Globe className="h-3.5 w-3.5 text-[var(--accent-eucalyptus)]" />
              Web Grounding
            </label>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
            )}
          </div>
        </div>

        <div className="min-h-[420px] flex-1 space-y-5 overflow-y-auto p-6">
          {messages.length === 0 ? (
            <div className="space-y-5">
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                Ask about Australian visa subclasses, Skills in Demand 482, state nomination
                eligibility, legislation updates, or national news. Every response cites matching
                official sources.
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-3.5 text-left text-xs font-medium leading-relaxed text-[var(--ink)] transition hover:border-[var(--accent-eucalyptus)] hover:bg-[var(--sheet)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={
                  m.role === "user"
                    ? "ml-auto max-w-2xl rounded-2xl bg-[var(--ink)] px-5 py-3.5 text-sm text-[var(--paper)]"
                    : "rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-5 text-sm text-[var(--ink-secondary)]"
                }
              >
                <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-4 border-t border-[var(--rule)] pt-3">
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Source Citations ({m.citations.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {m.citations.map((c, ci) => (
                        <a
                          key={`${c.url}-${ci}`}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--rule)] bg-[var(--sheet)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:border-[var(--accent-eucalyptus)] hover:text-[var(--accent-eucalyptus)]"
                        >
                          <span className="max-w-[200px] truncate">{c.title}</span>
                          <ArrowUpRight className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {m.modelUsed && (
                  <div className="mt-2 font-mono text-[10px] text-[var(--ink-muted)]">
                    Model: {m.modelUsed}
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-eucalyptus)]">
              <span className="h-2 w-2 animate-ping rounded-full bg-[var(--accent-eucalyptus)]" />
              Searching official Australian intelligence database...
            </div>
          )}
        </div>

        <div className="border-t border-[var(--rule)] bg-[var(--paper-subtle)] p-4 sm:px-6">
          <p className="mb-2.5 text-[11px] text-[var(--ink-muted)]">
            AI research assistance only — not individualised registered migration agent or legal
            advice.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(question);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about visas, policy changes, states, or Australian news..."
              className="flex-1 rounded-full border border-[var(--rule)] bg-[var(--sheet)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent-eucalyptus)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-eucalyptus)] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" /> Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
