import { NextResponse } from "next/server";
import { getProducts, replaceProducts, type Product } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getProducts());
  } catch (error) {
    console.error("GET /api/products", error);
    return NextResponse.json({ error: "Falha ao carregar produtos" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { products?: Product[] };
    if (!Array.isArray(body.products)) {
      return NextResponse.json({ error: "products inválido" }, { status: 400 });
    }
    await replaceProducts(body.products);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/products", error);
    return NextResponse.json({ error: "Falha ao salvar produtos" }, { status: 500 });
  }
}
