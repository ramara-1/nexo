import { NextResponse } from "next/server";
import { getSales, replaceSales, type Sale } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getSales());
  } catch (error) {
    console.error("GET /api/sales", error);
    return NextResponse.json({ error: "Falha ao carregar vendas" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { sales?: Sale[] };
    if (!Array.isArray(body.sales)) {
      return NextResponse.json({ error: "sales inválido" }, { status: 400 });
    }
    await replaceSales(body.sales);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/sales", error);
    return NextResponse.json({ error: "Falha ao salvar vendas" }, { status: 500 });
  }
}
