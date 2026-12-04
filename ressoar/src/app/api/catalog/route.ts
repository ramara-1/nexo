import { NextResponse } from "next/server";
import { getProducts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await getProducts();
    const publicProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      volume: p.volume,
      notes: p.notes,
      price: p.price,
      stock: p.stock,
      image: p.image?.startsWith("data:image/") ? p.image : "",
      gradient: p.gradient,
    }));
    return NextResponse.json(publicProducts, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("GET /api/catalog", error);
    return NextResponse.json({ error: "Falha ao carregar catálogo" }, { status: 500 });
  }
}
