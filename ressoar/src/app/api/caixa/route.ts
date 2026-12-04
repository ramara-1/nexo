import { NextResponse } from "next/server";
import { getCaixa, replaceCaixa, type Caixa } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getCaixa());
  } catch (error) {
    console.error("GET /api/caixa", error);
    return NextResponse.json({ error: "Falha ao carregar caixa" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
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
