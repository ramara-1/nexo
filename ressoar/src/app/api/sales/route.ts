import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSales, replaceSales, type Sale } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json(await getSales(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/sales", error);
    return NextResponse.json({ error: "Falha ao carregar vendas" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { sales?: Sale[] };
    if (!Array.isArray(body.sales)) {
      return NextResponse.json({ error: "sales inválido" }, { status: 400 });
    }
    if (body.sales.length > 5000) {
      return NextResponse.json({ error: "lista grande demais" }, { status: 400 });
    }
    await replaceSales(body.sales);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/sales", error);
    return NextResponse.json({ error: "Falha ao salvar vendas" }, { status: 500 });
  }
}
