import { NextResponse } from "next/server";
import {
  createPasscodeHash,
  getPasscodeHash,
  requireAdmin,
  setPasscodeHash,
  verifyPasscode,
} from "@/lib/auth";
import { getConfig, replaceConfig, type StoreConfig } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json(await getConfig(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/config", error);
    return NextResponse.json({ error: "Falha ao carregar config" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as {
      config?: StoreConfig;
      currentPasscode?: string;
      newPasscode?: string;
    };
    if (!body.config || typeof body.config !== "object") {
      return NextResponse.json({ error: "config inválido" }, { status: 400 });
    }
    await replaceConfig(body.config);

    if (body.newPasscode) {
      const next = String(body.newPasscode);
      if (next.length < 4 || next.length > 128) {
        return NextResponse.json(
          { error: "Nova senha deve ter entre 4 e 128 caracteres" },
          { status: 400 },
        );
      }
      const hash = await getPasscodeHash();
      if (!verifyPasscode(String(body.currentPasscode ?? ""), hash)) {
        return NextResponse.json({ error: "Senha atual incorreta" }, { status: 401 });
      }
      await setPasscodeHash(createPasscodeHash(next));
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/config", error);
    return NextResponse.json({ error: "Falha ao salvar config" }, { status: 500 });
  }
}
