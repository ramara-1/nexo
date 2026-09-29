import Link from "next/link";
import { PasswordRecoveryForm } from "@/components/PasswordRecoveryForm";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-6 py-16">
      <Link href="/" className="flex items-center gap-2 font-semibold">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-ember text-white">✦</span>
        Nexo
      </Link>
      <div className="card mt-8 p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Crie uma nova senha</h1>
        <p className="mt-2 text-mute">Escolha uma senha com pelo menos 8 caracteres.</p>
        <PasswordRecoveryForm mode="reset" token={token} />
      </div>
    </div>
  );
}