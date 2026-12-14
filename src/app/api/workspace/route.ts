import { NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { loadStore, saveStore } from "@/lib/store";

function resolveOwnerId(userId?: string | null): string {
  return userId || "guest-workspace";
}

export async function GET() {
  const user = await getCurrentUser();
  const ownerId = resolveOwnerId(user?.id);
  const store = loadStore();

  return NextResponse.json({
    authenticated: Boolean(user),
    bookmarks: store.bookmarks.filter((b) => b.userId === ownerId),
    watchlistItems: store.watchlistItems.filter((w) => w.userId === ownerId),
    researchNotes: store.researchNotes.filter(
      (n) => n.userId === ownerId || n.isTeamShared
    ),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const ownerId = resolveOwnerId(user?.id);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.kind !== "string") {
    return NextResponse.json({ error: "Invalid workspace payload." }, { status: 400 });
  }

  const store = loadStore();
  const now = new Date().toISOString();

  if (body.kind === "bookmark") {
    const existingIdx = store.bookmarks.findIndex(
      (b) => b.userId === ownerId && b.itemType === body.itemType && b.itemId === body.itemId
    );
    if (existingIdx >= 0) {
      store.bookmarks.splice(existingIdx, 1);
      saveStore(store);
      return NextResponse.json({ removed: true });
    }
    const item = {
      id: crypto.randomUUID(),
      userId: ownerId,
      itemType: body.itemType || "article",
      itemId: String(body.itemId),
      title: String(body.title || "Saved item"),
      url: String(body.url || "/"),
      notes: typeof body.notes === "string" ? body.notes : undefined,
      createdAt: now,
    };
    store.bookmarks.unshift(item);
    saveStore(store);
    return NextResponse.json({ bookmark: item }, { status: 201 });
  }

  if (body.kind === "watchlist") {
    const item = {
      id: crypto.randomUUID(),
      userId: ownerId,
      itemType: body.itemType || "visa",
      itemKey: String(body.itemKey || ""),
      label: String(body.label || body.itemKey || "Watch item"),
      createdAt: now,
    };
    if (!store.watchlistItems.some((w) => w.userId === ownerId && w.itemKey === item.itemKey)) {
      store.watchlistItems.unshift(item);
      saveStore(store);
    }
    return NextResponse.json({ watchlistItem: item }, { status: 201 });
  }

  if (body.kind === "note") {
    const note = {
      id: crypto.randomUUID(),
      userId: ownerId,
      title: String(body.title || "Untitled Research Note"),
      body: String(body.body || ""),
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
      isTeamShared: Boolean(body.isTeamShared),
      dueDate: typeof body.dueDate === "string" ? body.dueDate : undefined,
      createdAt: now,
      updatedAt: now,
    };
    store.researchNotes.unshift(note);
    saveStore(store);
    return NextResponse.json({ note }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported workspace item kind." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  const ownerId = resolveOwnerId(user?.id);
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!kind || !id) {
    return NextResponse.json({ error: "kind and id required" }, { status: 400 });
  }

  const store = loadStore();
  if (kind === "bookmark") {
    store.bookmarks = store.bookmarks.filter((b) => !(b.id === id && b.userId === ownerId));
  } else if (kind === "watchlist") {
    store.watchlistItems = store.watchlistItems.filter((w) => !(w.id === id && w.userId === ownerId));
  } else if (kind === "note") {
    store.researchNotes = store.researchNotes.filter((n) => !(n.id === id && n.userId === ownerId));
  }
  saveStore(store);
  return NextResponse.json({ ok: true });
}
