import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sql } from "./db";

export const COOKIE_NAME = "ressoar_admin";
const DEFAULT_PASSCODE = "ressoar";

function hashPasscode(passcode: string, salt: Buffer): string {
  const derived = scryptSync(passcode, salt, 32);
  return `scrypt$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export function createPasscodeHash(passcode: string): string {
  return hashPasscode(passcode, randomBytes(16));
}

export function verifyPasscode(passcode: string, stored: string | null | undefined): boolean {
  if (!stored) {
    return passcode === DEFAULT_PASSCODE;
  }
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "base64");
  const expected = Buffer.from(parts[2], "base64");
  const actual = scryptSync(passcode, salt, 32);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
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

export async function getPasscodeHash(): Promise<string | null> {
  const rows = await sql<{ passcode_hash: string | null }>(
    "select passcode_hash from store_config where id = 1",
  );
  return rows[0]?.passcode_hash ?? null;
}

export async function setPasscodeHash(hash: string): Promise<void> {
  await sql(
    `update store_config set passcode_hash = $1, updated_at = now() where id = 1`,
    [hash],
  );
}

export async function ensureDefaultPasscode(): Promise<void> {
  const current = await getPasscodeHash();
  if (current) return;
  await setPasscodeHash(createPasscodeHash(DEFAULT_PASSCODE));
}

export async function createSessionToken(): Promise<string> {
  const secret = await getOrCreateSessionSecret();
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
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

export async function requireAdmin(request: Request): Promise<NextResponse | null> {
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
    maxAge: 60 * 60 * 24 * 7,
  };
}

export function fingerprintPasscode(passcode: string): string {
  return createHash("sha256").update(passcode).digest("hex").slice(0, 12);
}
