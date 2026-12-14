import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { canAccessAdmin, getCurrentUser } from "@/lib/auth";
import { loadStore, recordAuditLog, saveStore } from "@/lib/store";

const PolicyCreateSchema = z.object({
  headline: z.string().min(5),
  category: z.string().min(2),
  officialSource: z.string().min(2),
  officialReferenceUrl: z.string().url(),
  announcementDate: z.string().default("Not Yet Confirmed"),
  publicationDate: z.string().default("Not Yet Confirmed"),
  effectiveDate: z.string().default("Not Yet Confirmed"),
  previousRule: z.string().default("Unknown"),
  newRule: z.string().default("Not Yet Confirmed"),
  affectedVisaSubclasses: z.array(z.string()).default([]),
  affectedApplicants: z.string().default("Unknown"),
  transitionalArrangements: z.string().default("Not Yet Confirmed"),
  practicalImplications: z.string().default("Not Yet Confirmed"),
  priority: z.enum(["critical", "high", "moderate", "informational"]).default("moderate"),
  legalStatus: z
    .enum(["proposed", "announced", "enacted", "in_effect", "superseded", "withdrawn", "unconfirmed"])
    .default("announced"),
});

export async function GET() {
  const store = loadStore();
  return NextResponse.json({ policies: store.policyChanges });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!canAccessAdmin(user)) {
    return NextResponse.json({ error: "Editor or Admin role required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PolicyCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const store = loadStore();
  const record = {
    id: crypto.randomUUID(),
    ...parsed.data,
    verificationSteps: ["Verify official legislative instrument on legislation.gov.au"],
    verificationStatus: "verified" as const,
    lastCheckedAt: now,
    createdAt: now,
  };
  store.policyChanges.unshift(record);
  saveStore(store);

  await recordAuditLog({
    actorEmail: user!.email,
    action: "policy.created",
    resourceType: "policy_change",
    resourceId: record.id,
    details: { headline: record.headline },
  });

  return NextResponse.json({ policy: record }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!canAccessAdmin(user)) {
    return NextResponse.json({ error: "Editor or Admin role required." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  const store = loadStore();
  const idx = store.policyChanges.findIndex((p) => p.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Policy record not found." }, { status: 404 });
  }

  if (body.verificationStatus) {
    store.policyChanges[idx].verificationStatus = body.verificationStatus;
  }
  if (body.legalStatus) {
    store.policyChanges[idx].legalStatus = body.legalStatus;
  }
  store.policyChanges[idx].lastCheckedAt = new Date().toISOString();
  saveStore(store);

  await recordAuditLog({
    actorEmail: user!.email,
    action: "policy.reviewed",
    resourceType: "policy_change",
    resourceId: id,
    details: {
      verificationStatus: store.policyChanges[idx].verificationStatus,
      legalStatus: store.policyChanges[idx].legalStatus,
    },
  });

  return NextResponse.json({ policy: store.policyChanges[idx] });
}
