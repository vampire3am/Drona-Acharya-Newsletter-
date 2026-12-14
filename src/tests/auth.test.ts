import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canManageSystem,
  createSessionToken,
  hashPassword,
  hasMinimumRole,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

describe("Authentication, Sessions & Server-Side RBAC", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("StrongPass!2026");
    expect(hash).not.toBe("StrongPass!2026");
    expect(await verifyPassword("StrongPass!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("issues and verifies signed JWT session tokens and rejects tampered tokens", async () => {
    const token = await createSessionToken({
      id: "user-1",
      email: "admin@samirsnewsletter.com.au",
      name: "Samir Admin",
      role: "super_admin",
    });

    const decoded = await verifySessionToken(token);
    expect(decoded).toEqual({
      id: "user-1",
      email: "admin@samirsnewsletter.com.au",
      name: "Samir Admin",
      role: "super_admin",
    });

    const tampered = await verifySessionToken(`${token}corrupted`);
    expect(tampered).toBeNull();
  });

  it("enforces hierarchical 7-tier RBAC permissions", () => {
    const superAdmin = { id: "1", email: "a@x.au", name: "SA", role: "super_admin" as const };
    const editor = { id: "2", email: "e@x.au", name: "Ed", role: "editor" as const };
    const reader = { id: "3", email: "r@x.au", name: "Rd", role: "registered_user" as const };

    expect(canManageSystem(superAdmin)).toBe(true);
    expect(canAccessAdmin(editor)).toBe(true);
    expect(canManageSystem(editor)).toBe(false);
    expect(canAccessAdmin(reader)).toBe(false);
    expect(hasMinimumRole(reader, "registered_user")).toBe(true);
    expect(hasMinimumRole(null, "guest")).toBe(true);
    expect(hasMinimumRole(null, "registered_user")).toBe(false);
  });
});
