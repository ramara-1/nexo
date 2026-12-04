import { NextResponse } from "next/server";
import { getConfig } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getConfig();
    return NextResponse.json(
      {
        storeName: config.storeName,
        whatsapp: config.whatsapp,
        defaultDeliveryFee: config.defaultDeliveryFee,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/public-config", error);
    return NextResponse.json({ error: "Falha ao carregar config" }, { status: 500 });
  }
}
