import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  let body: { token?: string; password?: string };
  try {
    body = (await request.json()) as { token?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 });
  }

  const token = body.token ?? "";
  const password = body.password ?? "";
  if (password.length < 8) {
    return NextResponse.json(
      { error: "A senha precisa ter pelo menos 8 caracteres." },
      { status: 400 },
    );
  }
  if (token.length < 40 || token.length > 100) {
    return NextResponse.json({ error: "Este link é inválido ou expirou." }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { userId: true, expiresAt: true },
  });
  if (!resetToken || resetToken.expiresAt <= new Date()) {
    return NextResponse.json({ error: "Este link é inválido ou expirou." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date();
  const updated = await prisma.$transaction(async (transaction) => {
    const claimed = await transaction.passwordResetToken.deleteMany({
      where: { tokenHash, expiresAt: { gt: now } },
    });
    if (claimed.count !== 1) return false;

    await transaction.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash },
    });
    await transaction.passwordResetToken.deleteMany({ where: { userId: resetToken.userId } });
    return true;
  });

  if (!updated) {
    return NextResponse.json({ error: "Este link é inválido ou expirou." }, { status: 400 });
  }
  return NextResponse.json({ message: "Senha atualizada. Você já pode entrar no Nexo." });
}