import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isSpaceCard } from "@/lib/catalog";

export async function setPostSpaceCard(postId: string, spaceCard: string) {
  if (!isSpaceCard(spaceCard)) return;
  await prisma.$executeRaw`
    UPDATE "Post" SET "spaceCard" = ${spaceCard} WHERE id = ${postId}
  `;
}

export async function spaceCardsForPosts(ids: string[]) {
  const map: Record<string, string> = {};
  if (ids.length === 0) return map;
  const rows = await prisma.$queryRaw<{ id: string; spaceCard: string | null }[]>`
    SELECT id, "spaceCard" FROM "Post"
    WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}`))})
  `;
  for (const row of rows) {
    if (row.spaceCard) map[row.id] = row.spaceCard;
  }
  return map;
}

export async function latestSpaceCards(authorId: string) {
  return prisma.$queryRaw<
    { id: string; spaceCard: string; mediaUrl: string; mediaKind: string }[]
  >`
    SELECT DISTINCT ON ("spaceCard") id, "spaceCard", "mediaUrl", "mediaKind"
    FROM "Post"
    WHERE "authorId" = ${authorId}
      AND "spaceCard" IS NOT NULL
      AND "mediaUrl" IS NOT NULL
    ORDER BY "spaceCard", "createdAt" DESC
  `;
}
