import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { latestSpaceCards } from "@/lib/spaceCard";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const handle = searchParams.get("handle")?.toLowerCase();
  const session = await readSession();
  let authorId = session?.id ?? "";
  if (handle) {
    const user = await prisma.user.findUnique({
      where: { handle },
      select: { id: true },
    });
    if (!user) return NextResponse.json({ cards: [] });
    authorId = user.id;
  }
  if (!authorId) return NextResponse.json({ cards: [] });
  try {
    const cards = await latestSpaceCards(authorId);
    return NextResponse.json({ cards });
  } catch {
    return NextResponse.json({ cards: [] });
  }
}
