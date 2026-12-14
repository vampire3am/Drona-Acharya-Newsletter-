import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { loadStore, saveStore } from "@/lib/store";

const RuleSchema = z.object({
  name: z.string().min(2).max(120),
  topicType: z.string().min(2),
  matchValue: z.string().min(1).max(160),
  channels: z.array(z.enum(["in_app", "email", "push"])).default(["in_app"]),
  frequency: z.enum(["immediate", "daily", "weekly"]).default("immediate"),
});

export async function GET() {
  const user = await getCurrentUser();
  const ownerId = user?.id || "guest-workspace";
  const store = loadStore();

  return NextResponse.json({
    notifications: store.notifications.filter((n) => n.userId === ownerId).slice(0, 50),
    alertRules: store.alertRules.filter((r) => r.userId === ownerId),
    unreadCount: store.notifications.filter((n) => n.userId === ownerId && !n.isRead).length,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const ownerId = user?.id || "guest-workspace";
  const body = await request.json().catch(() => null);
  const store = loadStore();

  if (body?.action === "mark_all_read") {
    for (const n of store.notifications) {
      if (n.userId === ownerId) n.isRead = true;
    }
    saveStore(store);
    return NextResponse.json({ ok: true });
  }

  const parsed = RuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid rule" }, { status: 400 });
  }

  const rule = {
    id: crypto.randomUUID(),
    userId: ownerId,
    ...parsed.data,
    isEnabled: true,
    createdAt: new Date().toISOString(),
  };
  store.alertRules.unshift(rule);
  saveStore(store);
  return NextResponse.json({ alertRule: rule }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  const ownerId = user?.id || "guest-workspace";
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const store = loadStore();
  store.alertRules = store.alertRules.filter((r) => !(r.id === id && r.userId === ownerId));
  saveStore(store);
  return NextResponse.json({ ok: true });
}
