import { NextResponse } from "next/server";
import { canManageSystem, getCurrentUser } from "@/lib/auth";
import { getApplicationSettings, updateApplicationSettings } from "@/lib/store";

export async function GET() {
  const settings = await getApplicationSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!canManageSystem(user)) {
    return NextResponse.json({ error: "Administrator role required to update platform settings." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
  }

  const updated = await updateApplicationSettings(body, user!.email);
  return NextResponse.json({ settings: updated });
}
