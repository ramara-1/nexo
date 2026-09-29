import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const password = "nexo123";
const email = "ramara@nexo.social";
const handle = "ramara";

async function main() {
  const hash = await bcrypt.hash(password, 10);
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { handle }] },
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        email,
        handle,
        name: existing.name || "Ramara Matias",
        passwordHash: hash,
        onboardingDone: true,
      },
    });
    console.log("senha_ok", handle);
    return;
  }

  await prisma.user.create({
    data: {
      handle,
      name: "Ramara Matias",
      email,
      passwordHash: hash,
      bio: "Estou construindo o Nexo — um espaço para mostrar o que a gente gosta.",
      thinking: "Como fazer as pessoas se encontrarem pelo que amam.",
      doing: "Cuidando do Meu Espaço e da rede.",
      learning: "Produto, pessoas e persistência.",
      helpOffering: "Posso ouvir ideias e ajudar a organizar o próximo passo.",
      helpSeeking: "Pessoas que querem testar o Nexo com sinceridade.",
      avatarHue: 18,
      onboardingDone: true,
      spacePrivacy: JSON.stringify({
        bio: "public",
        thinking: "public",
        doing: "public",
        learning: "public",
        projects: "public",
        achievements: "public",
        ideas: "public",
        helpOffering: "public",
        helpSeeking: "followers",
      }),
    },
  });
  console.log("conta_criada", handle);
}

main()
  .catch((error) => {
    console.error("falhou", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
