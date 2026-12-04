import { NextResponse } from "next/server";
import { ensureDefaultPasscode, isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureDefaultPasscode();
    const authenticated = await isAuthenticated(request);
    return NextResponse.json(
      { authenticated },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("GET /api/auth/status", error);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
