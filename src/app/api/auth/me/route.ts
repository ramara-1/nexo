import { NextResponse } from "next/server";
import { liveUser } from "@/lib/sessionUser";
import { starCounts } from "@/lib/stars";

export async function GET() {
  const user = await liveUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  try {
    const counts = await starCounts(user.id);
    return NextResponse.json({ user: { ...user, stars: counts.stars } });
  } catch {
    return NextResponse.json({ user: { ...user, stars: 0 } });
  }
}