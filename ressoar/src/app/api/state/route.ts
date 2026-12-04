import { NextResponse } from "next/server";
import { getBootstrap } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getBootstrap();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/state", error);
    return NextResponse.json(
      { error: "Falha ao carregar dados" },
      { status: 500 },
    );
  }
}
