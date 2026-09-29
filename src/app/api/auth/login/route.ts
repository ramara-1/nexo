import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSession } from "@/lib/auth";
import { publicUser } from "@/lib/serialize";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
  };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const login = email.replace(/^@/, "");

  let user;
  try {
    user = login.includes("@")
      ? await prisma.user.findUnique({ where: { email: login } })
      : await prisma.user.findUnique({ where: { handle: login } });
  } catch (error) {
    console.error("Login indisponível: banco de dados não respondeu", error);
    return NextResponse.json(
      { error: "O banco de dados está indisponível. Tente novamente em alguns instantes." },
      { status: 503 },
    );
  }
  if (!user) {
    return NextResponse.json(
      {
        error:
          "Conta não encontrada neste banco. Use ramara@nexo.social ou marina@nexo.social, senha nexo123. Ou crie a conta de novo em Cadastro.",
      },
      { status: 401 },
    );
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json(
      {
        error:
          "Senha incorreta. Depois que o banco caiu, a senha das contas de demo voltou a ser nexo123.",
      },
      { status: 401 },
    );
  }

  const token = await signSession({
    id: user.id,
    handle: user.handle,
    name: user.name,
  });
  await setSessionCookie(token);

  return NextResponse.json({ user: publicUser(user) });
}
