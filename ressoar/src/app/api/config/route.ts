import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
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
    const body = (await request.json()) as { config?: StoreConfig };
    if (!body.config || typeof body.config !== "object") {
      return NextResponse.json({ error: "config inválido" }, { status: 400 });
    }
    await replaceConfig(body.config);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/config", error);
    return NextResponse.json({ error: "Falha ao salvar config" }, { status: 500 });
  }
}
