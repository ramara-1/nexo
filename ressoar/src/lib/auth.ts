import { randomBytes, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sql } from "./db";

export const COOKIE_NAME = "ressoar_admin";

/** Admin passcode from Cursor app secrets / env. Never ship a fallback value. */
export function getAdminPasscodeFromEnv(): string | null {
  const value = process.env.ADMIN_PASSCODE?.trim() ?? "";
  return value.length > 0 ? value : null;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const expected = getAdminPasscodeFromEnv();
  if (!expected) return false;
  const a = Buffer.from(passcode, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    // Constant-ish work to avoid trivial length oracle on short codes
    timingSafeEqual(a.length > 0 ? a : Buffer.from([0]), a.length > 0 ? a : Buffer.from([0]));
    return false;
  }
  return timingSafeEqual(a, b);
}

async function getOrCreateSessionSecret(): Promise<Uint8Array> {
  const rows = await sql<{ session_secret: string }>(
    "select session_secret from app_secrets where id = 1",
  );
  if (rows[0]?.session_secret) {
    return new TextEncoder().encode(rows[0].session_secret);
  }
  const secret = randomBytes(32).toString("base64url");
  await sql(
    `insert into app_secrets (id, session_secret) values (1, $1)
     on conflict (id) do nothing`,
    [secret],
  );
  const again = await sql<{ session_secret: string }>(
    "select session_secret from app_secrets where id = 1",
  );
  return new TextEncoder().encode(again[0]!.session_secret);
}

export async function createSessionToken(): Promise<string> {
  const secret = await getOrCreateSessionSecret();
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .setSubject("ressoar-admin")
    .sign(secret);
}

export async function verifySessionToken(token: string): Promise<boolean> {
  try {
    const secret = await getOrCreateSessionSecret();
    const { payload } = await jwtVerify(token, secret);
    return payload.sub === "ressoar-admin" && payload.role === "admin";
  } catch {
    return false;
  }
}

export async function isAuthenticated(request: Request): Promise<boolean> {
  if (!getAdminPasscodeFromEnv()) return false;

  const header = request.headers.get("cookie") || "";
  const match = header.match(/(?:^|;\s*)ressoar_admin=([^;]+)/);
  const fromHeader = match?.[1] ? decodeURIComponent(match[1]) : "";
  if (fromHeader && (await verifySessionToken(fromHeader))) return true;

  try {
    const jar = await cookies();
    const token = jar.get(COOKIE_NAME)?.value;
    if (token && (await verifySessionToken(token))) return true;
  } catch {
    // cookies() may throw outside a request context
  }
  return false;
}

export function unauthorized(): NextResponse {
  return NextResponse.json(
    { error: "Não autorizado. Faça login no painel." },
    { status: 401 },
  );
}

export function passcodeNotConfigured(): NextResponse {
  return NextResponse.json(
    {
      error:
        "Senha do painel não configurada. Defina o segredo ADMIN_PASSCODE no Cursor.",
    },
    { status: 503 },
  );
}

export async function requireAdmin(request: Request): Promise<NextResponse | null> {
  if (!getAdminPasscodeFromEnv()) return passcodeNotConfigured();
  if (await isAuthenticated(request)) return null;
  return unauthorized();
}

export function sessionCookieOptions(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}
