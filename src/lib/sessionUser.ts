import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/auth";
import { publicUser, type PublicUser } from "@/lib/serialize";

function fromSession(session: { id: string; handle: string; name: string }): PublicUser {
  return {
    id: session.id,
    handle: session.handle,
    name: session.name,
    avatarHue: 18,
    avatarUrl: null,
    onboardingDone: true,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function liveUser(): Promise<PublicUser | null> {
  const session = await readSession();
  if (!session) return null;
  try {
    const user = await withTimeout(
      prisma.user.findUnique({ where: { id: session.id } }),
      4000,
    );
    if (!user) return fromSession(session);
    return publicUser({ ...user, onboardingDone: user.onboardingDone });
  } catch {
    return fromSession(session);
  }
}
