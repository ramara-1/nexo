import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getBootstrap } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const data = await getBootstrap();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/state", error);
    return NextResponse.json(
      { error: "Falha ao carregar dados" },
      { status: 500 },
    );
  }
}
