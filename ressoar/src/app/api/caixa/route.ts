import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getCaixa, replaceCaixa, type Caixa } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json(await getCaixa(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/caixa", error);
    return NextResponse.json({ error: "Falha ao carregar caixa" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { caixa?: Caixa };
    if (!body.caixa || typeof body.caixa !== "object") {
      return NextResponse.json({ error: "caixa inválido" }, { status: 400 });
    }
    await replaceCaixa(body.caixa);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/caixa", error);
    return NextResponse.json({ error: "Falha ao salvar caixa" }, { status: 500 });
  }
}
