import bcrypt from "bcryptjs";
import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { loadStore, recordAuditLog, saveStore, type StoredUser, type UserRoleSlug } from "./store";

export const SESSION_COOKIE_NAME = "sn_session";

const ROLE_RANK: Record<UserRoleSlug, number> = {
  super_admin: 100,
  admin: 80,
  editor: 60,
  migration_professional: 40,
  research_analyst: 30,
  registered_user: 20,
  guest: 10,
};

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRoleSlug;
}

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET?.trim() || "dev-fallback-change-in-production-samirs-newsletter-32b";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.name !== "string") {
      return null;
    }
    const role = (payload.role as UserRoleSlug) || "registered_user";
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: SessionUser): Promise<string> {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export function hasMinimumRole(user: SessionUser | null, minimumRole: UserRoleSlug): boolean {
  if (!user) return minimumRole === "guest";
  return (ROLE_RANK[user.role] ?? 0) >= (ROLE_RANK[minimumRole] ?? 100);
}

export function canAccessAdmin(user: SessionUser | null): boolean {
  return hasMinimumRole(user, "editor");
}

export function canManageSystem(user: SessionUser | null): boolean {
  return hasMinimumRole(user, "admin");
}

export async function registerUser(input: {
  email: string;
  name: string;
  password: string;
  requestedRole?: UserRoleSlug;
}): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  if (!email || !email.includes("@")) {
    return { ok: false, error: "Valid email address is required." };
  }
  if (name.length < 2) {
    return { ok: false, error: "Full name must be at least 2 characters." };
  }
  if (input.password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const passwordHash = await hashPassword(input.password);
  const db = getDb();

  if (db) {
    try {
      const existing = await db.query.users.findFirst({
        where: eq(schema.users.email, email),
      });
      if (existing) {
        return { ok: false, error: "An account with this email already exists." };
      }
      const allUsers = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
      const isFirstUser = allUsers.length === 0;
      const assignedRole: UserRoleSlug = isFirstUser
        ? "super_admin"
        : input.requestedRole === "migration_professional" || input.requestedRole === "research_analyst"
          ? input.requestedRole
          : "registered_user";

      const [created] = await db
        .insert(schema.users)
        .values({
          email,
          name,
          passwordHash,
          isActive: true,
        })
        .returning();

      const roleRow = await db.query.roles.findFirst({
        where: eq(schema.roles.slug, assignedRole),
      });
      if (roleRow) {
        await db.insert(schema.userRoles).values({
          userId: created.id,
          roleId: roleRow.id,
        });
      }

      const sessionUser: SessionUser = {
        id: created.id,
        email: created.email,
        name: created.name,
        role: assignedRole,
      };
      await recordAuditLog({
        actorEmail: email,
        action: "auth.register",
        resourceType: "user",
        resourceId: created.id,
        details: { role: assignedRole },
      });
      return { ok: true, user: sessionUser };
    } catch {
      // Fall through to local store if DB not yet migrated
    }
  }

  const store = loadStore();
  if (store.users.some((u) => u.email === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }
  const isFirstUser = store.users.length === 0;
  const assignedRole: UserRoleSlug = isFirstUser
    ? "super_admin"
    : input.requestedRole === "migration_professional" || input.requestedRole === "research_analyst"
      ? input.requestedRole
      : "registered_user";

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    email,
    name,
    passwordHash,
    role: assignedRole,
    isActive: true,
    emailVerified: false,
    mfaEnabled: false,
    createdAt: new Date().toISOString(),
  };
  store.users.push(newUser);
  saveStore(store);

  await recordAuditLog({
    actorEmail: email,
    action: "auth.register",
    resourceType: "user",
    resourceId: newUser.id,
    details: { role: assignedRole },
  });

  return {
    ok: true,
    user: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role },
  };
}

export async function authenticateUser(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const db = getDb();

  if (db) {
    try {
      const user = await db.query.users.findFirst({
        where: eq(schema.users.email, email),
      });
      if (user && user.passwordHash && user.isActive) {
        const valid = await verifyPassword(input.password, user.passwordHash);
        if (!valid) return { ok: false, error: "Invalid email or password." };

        const rolesAssigned = await db
          .select({ slug: schema.roles.slug })
          .from(schema.userRoles)
          .innerJoin(schema.roles, eq(schema.userRoles.roleId, schema.roles.id))
          .where(eq(schema.userRoles.userId, user.id));

        const topRole = (rolesAssigned[0]?.slug as UserRoleSlug) ?? "registered_user";
        await db
          .update(schema.users)
          .set({ lastLoginAt: new Date() })
          .where(eq(schema.users.id, user.id));

        return {
          ok: true,
          user: { id: user.id, email: user.email, name: user.name, role: topRole },
        };
      }
    } catch {
      // Fallback to local store
    }
  }

  const store = loadStore();
  const user = store.users.find((u) => u.email === email && u.isActive);
  if (!user) {
    return { ok: false, error: "Invalid email or password." };
  }
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    return { ok: false, error: "Invalid email or password." };
  }
  user.lastLoginAt = new Date().toISOString();
  saveStore(store);

  await recordAuditLog({
    actorEmail: email,
    action: "auth.login",
    resourceType: "user",
    resourceId: user.id,
  });

  return {
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  };
}
