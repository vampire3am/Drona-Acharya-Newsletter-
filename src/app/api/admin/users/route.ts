import { NextResponse } from "next/server";
import { canManageSystem, getCurrentUser } from "@/lib/auth";
import { loadStore, recordAuditLog, saveStore, type UserRoleSlug } from "@/lib/store";

const ALLOWED_ROLES: UserRoleSlug[] = [
  "super_admin",
  "admin",
  "editor",
  "migration_professional",
  "research_analyst",
  "registered_user",
  "guest",
];

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!canManageSystem(user)) {
    return NextResponse.json({ error: "Administrator role required." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const targetId = typeof body.userId === "string" ? body.userId : "";
  const store = loadStore();
  const target = store.users.find((u) => u.id === targetId);
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (body.role && ALLOWED_ROLES.includes(body.role)) {
    target.role = body.role;
  }
  if (typeof body.isActive === "boolean") {
    target.isActive = body.isActive;
  }
  saveStore(store);

  await recordAuditLog({
    actorEmail: user!.email,
    action: "admin.user_updated",
    resourceType: "user",
    resourceId: target.id,
    details: { role: target.role, isActive: target.isActive },
  });

  return NextResponse.json({
    user: {
      id: target.id,
      email: target.email,
      name: target.name,
      role: target.role,
      isActive: target.isActive,
    },
  });
}
