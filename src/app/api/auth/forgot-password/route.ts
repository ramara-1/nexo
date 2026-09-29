import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const RESPONSE = {
  message: "Se houver uma conta com esse e-mail, enviaremos um link para redefinir a senha.",
};

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");

  if (!apiKey || !emailFrom || !appUrl) {
    return NextResponse.json(
      { error: "A recuperação de senha ainda não está configurada. Tente novamente mais tarde." },
      { status: 503 },
    );
  }

  let body: { email?: string };
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json(RESPONSE);

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({ data: { tokenHash, userId: user.id, expiresAt } }),
    ]);

    const resetUrl = `${appUrl}/redefinir-senha?token=${encodeURIComponent(token)}`;
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [user.email],
        subject: "Redefina sua senha do Nexo",
        text: `Recebemos um pedido para redefinir sua senha do Nexo. Acesse este link em até 1 hora: ${resetUrl}\n\nSe você não fez esse pedido, ignore este e-mail.`,
        html: `<p>Recebemos um pedido para redefinir sua senha do Nexo.</p><p><a href="${resetUrl}">Criar uma nova senha</a></p><p>Este link expira em 1 hora. Se você não fez esse pedido, ignore este e-mail.</p>`,
      }),
    });

    if (!emailResponse.ok) {
      console.error("Falha ao enviar e-mail de recuperação:", await emailResponse.text());
      await prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
    }
  } catch (error) {
    console.error("Falha ao solicitar recuperação de senha:", error);
  }

  return NextResponse.json(RESPONSE);
}