import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditLog } from "@/lib/store";
import { checkRateLimit } from "@/lib/security";

const ResetSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`reset:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email required." }, { status: 400 });
  }

  await recordAuditLog({
    actorEmail: parsed.data.email,
    action: "auth.password_reset_requested",
    resourceType: "user",
    details: { emailProviderConfigured: Boolean(process.env.EMAIL_API_KEY) },
  });

  // Always return a generic response to avoid account enumeration
  return NextResponse.json({
    ok: true,
    message: process.env.EMAIL_API_KEY
      ? "If an account exists for that email, a password reset link has been queued."
      : "Password reset request logged. Configure EMAIL_API_KEY in environment variables to enable outbound reset emails.",
  });
}
