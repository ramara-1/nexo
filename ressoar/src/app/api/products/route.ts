import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getProducts, replaceProducts, type Product } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json(await getProducts(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/products", error);
    return NextResponse.json({ error: "Falha ao carregar produtos" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { products?: Product[] };
    if (!Array.isArray(body.products)) {
      return NextResponse.json({ error: "products inválido" }, { status: 400 });
    }
    if (body.products.length > 500) {
      return NextResponse.json({ error: "catálogo grande demais" }, { status: 400 });
    }
    await replaceProducts(body.products);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PUT /api/products", error);
    return NextResponse.json({ error: "Falha ao salvar produtos" }, { status: 500 });
  }
}
