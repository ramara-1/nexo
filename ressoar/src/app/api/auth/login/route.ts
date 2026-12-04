import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminPasscodeFromEnv,
  passcodeNotConfigured,
  sessionCookieOptions,
  verifyAdminPasscode,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!getAdminPasscodeFromEnv()) {
      return passcodeNotConfigured();
    }

    const body = (await request.json()) as { passcode?: string };
    const passcode = String(body.passcode ?? "");
    if (!passcode || passcode.length > 128) {
      return NextResponse.json({ error: "Senha inválida" }, { status: 400 });
    }
    if (!verifyAdminPasscode(passcode)) {
      return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
    }

    const token = await createSessionToken();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionCookieOptions(token));
    return response;
  } catch (error) {
    console.error("POST /api/auth/login", error);
    return NextResponse.json({ error: "Falha no login" }, { status: 500 });
  }
}
