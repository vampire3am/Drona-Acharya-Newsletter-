import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateUser, setSessionCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/security";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and password are required." }, { status: 400 });
    }

    const result = await authenticateUser(parsed.data);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    await setSessionCookie(result.user);
    return NextResponse.json({ user: result.user });
  } catch {
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
