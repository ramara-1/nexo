import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { liveUser } from "@/lib/sessionUser";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ "senha-atualizada"?: string }>;
}) {
  if (await liveUser()) redirect("/home");
  const params = await searchParams;

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-6 py-16">
      <Link href="/" className="flex items-center gap-2 font-semibold">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-ember text-white">✦</span>
        Nexo
      </Link>
      <div className="card mt-8 p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Bem-vindo de volta</h1>
        <p className="mt-2 text-mute">Retome a ideia, o projeto, a ajuda.</p>
        {params["senha-atualizada"] === "1" ? (
          <p role="status" className="mt-3 text-sm text-ok">
            Senha atualizada. Entre com sua nova senha.
          </p>
        ) : null}
        <p className="mt-3 text-sm text-mute">
          Use sua conta do Nexo ou crie uma nova para começar.
        </p>
        <AuthForm mode="login" />
        <p className="mt-4 text-center text-sm">
          <Link href="/esqueci-senha" className="font-medium text-ember">
            Esqueceu sua senha?
          </Link>
        </p>
      </div>
      <p className="mt-6 text-sm text-mute">
        Novo por aqui?{" "}
        <Link href="/cadastro" className="font-medium text-ember">
          Criar conta
        </Link>
      </p>
    </div>
  );
}
