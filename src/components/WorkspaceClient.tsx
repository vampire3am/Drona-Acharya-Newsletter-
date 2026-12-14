"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Calendar, Plus, Trash2 } from "lucide-react";
import type { StoredBookmark, StoredResearchNote, StoredWatchlistItem } from "@/lib/store";

export function WorkspaceClient({ defaultTab = "all" }: { defaultTab?: "all" | "saved" }) {
  const [bookmarks, setBookmarks] = useState<StoredBookmark[]>([]);
  const [watchlists, setWatchlists] = useState<StoredWatchlistItem[]>([]);
  const [notes, setNotes] = useState<StoredResearchNote[]>([]);

  const [watchType, setWatchType] = useState<"visa" | "occupation" | "state" | "keyword">("visa");
  const [watchKey, setWatchKey] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteDueDate, setNoteDueDate] = useState("");
  const [noteTeamShared, setNoteTeamShared] = useState(false);

  const fetchWorkspace = async () => {
    const res = await fetch("/api/workspace");
    if (res.ok) {
      const data = await res.json();
      setBookmarks(data.bookmarks || []);
      setWatchlists(data.watchlistItems || []);
      setNotes(data.researchNotes || []);
    }
  };

  useEffect(() => {
    fetchWorkspace();
  }, []);

  const addWatchItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!watchKey.trim()) return;
    await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "watchlist",
        itemType: watchType,
        itemKey: watchKey.trim(),
        label: `${watchType.toUpperCase()}: ${watchKey.trim()}`,
      }),
    });
    setWatchKey("");
    fetchWorkspace();
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "note",
        title: noteTitle.trim(),
        body: noteBody.trim(),
        dueDate: noteDueDate || undefined,
        isTeamShared: noteTeamShared,
      }),
    });
    setNoteTitle("");
    setNoteBody("");
    setNoteDueDate("");
    fetchWorkspace();
  };

  const removeItem = async (kind: string, id: string) => {
    await fetch(`/api/workspace?kind=${kind}&id=${id}`, { method: "DELETE" });
    fetchWorkspace();
  };

  return (
    <div className="space-y-8">
      <section className="modern-card p-5 sm:p-6">
        <span className="editorial-kicker text-[var(--accent-ochre)]">Personal Archive</span>
        <h2 className="editorial-headline mt-0.5 text-xl font-bold text-[var(--ink)]">
          Saved Articles &amp; Policy Dossiers ({bookmarks.length})
        </h2>

        {bookmarks.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--ink-muted)]">
            Use &ldquo;Save&rdquo; on any dispatch, visa subclass, or policy update to curate your
            research library.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--rule)]">
            {bookmarks.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="min-w-0">
                  <span className="mr-2 font-mono text-[10px] font-semibold uppercase text-[var(--accent-eucalyptus)]">
                    [{b.itemType}]
                  </span>
                  <a
                    href={b.url}
                    target={b.url.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--ink)] hover:underline"
                  >
                    {b.title}
                  </a>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <a
                    href={b.url}
                    target={b.url.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="text-[var(--accent-eucalyptus)]"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => removeItem("bookmark", b.id)}
                    aria-label="Remove bookmark"
                    className="text-[var(--ink-muted)] hover:text-[var(--accent-alert)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {defaultTab !== "saved" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <section className="modern-card p-5 lg:col-span-5">
            <h2 className="editorial-headline text-lg font-bold text-[var(--ink)]">
              Visa, Occupation &amp; State Watchlist
            </h2>
            <form onSubmit={addWatchItem} className="mt-4 flex gap-2">
              <select
                value={watchType}
                onChange={(e) => setWatchType(e.target.value as typeof watchType)}
                className="border border-[var(--rule)] bg-[var(--paper)] px-2 py-2 text-xs text-[var(--ink)]"
              >
                <option value="visa">Visa</option>
                <option value="occupation">Occupation</option>
                <option value="state">State</option>
                <option value="keyword">Keyword</option>
              </select>
              <input
                type="text"
                value={watchKey}
                onChange={(e) => setWatchKey(e.target.value)}
                placeholder="482, NSW, 261313..."
                className="flex-1 border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 bg-[var(--ink)] px-3 py-2 font-mono text-[11px] font-semibold uppercase text-[var(--paper)]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>

            <div className="mt-4 divide-y divide-[var(--rule)]">
              {watchlists.length === 0 ? (
                <p className="py-3 text-xs text-[var(--ink-muted)]">No watchlist items yet.</p>
              ) : (
                watchlists.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between py-2.5 font-mono text-xs"
                  >
                    <span className="font-semibold text-[var(--ink)]">{w.label}</span>
                    <button
                      type="button"
                      onClick={() => removeItem("watchlist", w.id)}
                      className="text-[var(--ink-muted)] hover:text-[var(--accent-alert)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="modern-card p-5 lg:col-span-7">
            <h2 className="editorial-headline text-lg font-bold text-[var(--ink)]">
              Practitioner Research Notes &amp; Deadlines
            </h2>

            <form
              onSubmit={addNote}
              className="mt-4 space-y-3 border-b border-[var(--rule)] pb-5"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note or legislative deadline title..."
                  className="border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)] sm:col-span-2"
                />
                <input
                  type="date"
                  value={noteDueDate}
                  onChange={(e) => setNoteDueDate(e.target.value)}
                  className="border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]"
                />
              </div>
              <textarea
                rows={2}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Legislative citations, verification steps, or internal team notes..."
                className="w-full border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={noteTeamShared}
                    onChange={(e) => setNoteTeamShared(e.target.checked)}
                    className="accent-[var(--accent-eucalyptus)]"
                  />
                  Internal team note
                </label>
                <button
                  type="submit"
                  className="bg-[var(--ink)] px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--paper)]"
                >
                  Save Note
                </button>
              </div>
            </form>

            <div className="mt-4 divide-y divide-[var(--rule)]">
              {notes.length === 0 ? (
                <p className="py-3 text-xs text-[var(--ink-muted)]">No research notes saved yet.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="py-3.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="editorial-headline text-base font-bold text-[var(--ink)]">
                          {n.title}
                        </h3>
                        <div className="mt-0.5 flex items-center gap-3 font-mono text-[10px] text-[var(--ink-muted)]">
                          {n.dueDate && (
                            <span className="inline-flex items-center gap-1 text-[var(--accent-eucalyptus)]">
                              <Calendar className="h-3 w-3" /> Due {n.dueDate}
                            </span>
                          )}
                          {n.isTeamShared && (
                            <span className="text-[var(--accent-ochre)]">TEAM SHARED</span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem("note", n.id)}
                        className="text-[var(--ink-muted)] hover:text-[var(--accent-alert)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {n.body && (
                      <p className="mt-1.5 whitespace-pre-wrap text-[var(--ink-secondary)]">
                        {n.body}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
