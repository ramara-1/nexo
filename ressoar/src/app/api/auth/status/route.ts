import { NextResponse } from "next/server";
import { getAdminPasscodeFromEnv, isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const configured = Boolean(getAdminPasscodeFromEnv());
    const authenticated = configured ? await isAuthenticated(request) : false;
    return NextResponse.json(
      { authenticated, configured },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("GET /api/auth/status", error);
    return NextResponse.json(
      { authenticated: false, configured: false },
      { status: 500 },
    );
  }
}
