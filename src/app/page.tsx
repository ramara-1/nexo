import Link from "next/link";
import { redirect } from "next/navigation";
import { MeuEspacoCover } from "@/components/MeuEspacoCover";
import { liveUser } from "@/lib/sessionUser";

export default async function LandingPage() {
  if (await liveUser()) redirect("/home");

  return (
    <div className="min-h-full bg-[#f4f3f8]">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col px-4 py-6 md:px-8 md:py-10">
        <header className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-lg font-semibold">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ember text-white">✦</span>
            Nexo
          </span>
          <Link href="/login" className="text-sm text-mute hover:text-cream">
            Entrar
          </Link>
        </header>

        <main className="mt-6 flex flex-1 flex-col items-center">
          <MeuEspacoCover className="w-full max-w-4xl rounded-[28px] border border-line bg-white shadow-sm" />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/cadastro" className="rounded-full bg-ember px-6 py-3 font-medium text-white">
              Começar
            </Link>
            <Link href="/login" className="rounded-full border border-line bg-white px-6 py-3">
              Já tenho conta
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
