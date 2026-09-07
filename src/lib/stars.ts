import { prisma } from "@/lib/prisma";

export async function starCounts(userId: string) {
  const [followers, following] = await Promise.all([
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.follow.count({ where: { followerId: userId } }),
  ]);
  return { stars: followers, followers, following };
}

export function formatStars(n: number) {
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const mil = n / 1000;
    const text = mil >= 10 || n % 1000 === 0 ? String(Math.round(mil)) : mil.toFixed(1).replace(".", ",");
    return `${text} mil`;
  }
  const mi = n / 1_000_000;
  const text = mi >= 10 || n % 1_000_000 === 0 ? String(Math.round(mi)) : mi.toFixed(1).replace(".", ",");
  return `${text} mi`;
}
