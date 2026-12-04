import { NextResponse } from "next/server";
import {
  createPasscodeHash,
  createSessionToken,
  ensureDefaultPasscode,
  getPasscodeHash,
  sessionCookieOptions,
  setPasscodeHash,
  verifyPasscode,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await ensureDefaultPasscode();
    const body = (await request.json()) as { passcode?: string };
    const passcode = String(body.passcode ?? "");
    if (!passcode || passcode.length > 128) {
      return NextResponse.json({ error: "Senha inválida" }, { status: 400 });
    }

    let hash = await getPasscodeHash();
    if (!hash) {
      hash = createPasscodeHash(passcode);
      await setPasscodeHash(hash);
    } else if (!verifyPasscode(passcode, hash)) {
      return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
    }

    const token = await createSessionToken();
    const response = NextResponse.json({ ok: true });
    const opts = sessionCookieOptions(token);
    response.cookies.set(opts);
    return response;
  } catch (error) {
    console.error("POST /api/auth/login", error);
    return NextResponse.json({ error: "Falha no login" }, { status: 500 });
  }
}
