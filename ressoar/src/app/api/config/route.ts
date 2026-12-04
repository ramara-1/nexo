import { NextResponse } from "next/server";
import { getConfig, replaceConfig, type StoreConfig } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getConfig());
  } catch (error) {
    console.error("GET /api/config", error);
    return NextResponse.json({ error: "Falha ao carregar config" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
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
