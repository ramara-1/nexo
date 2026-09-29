"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "request" | "reset";

export function PasswordRecoveryForm({ mode, token = "" }: { mode: Mode; token?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRequest = mode === "request";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!isRequest && password !== confirmation) {
      setError("As senhas não conferem.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(
        isRequest ? "/api/auth/forgot-password" : "/api/auth/reset-password",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(isRequest ? { email } : { token, password }),
        },
      );
      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) throw new Error(data.error ?? "Não foi possível concluir o pedido.");

      if (isRequest) {
        setMessage(data.message ?? "Se houver uma conta com esse e-mail, enviaremos um link.");
      } else {
        router.replace("/login?senha-atualizada=1");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
      {isRequest ? (
        <label className="block">
          <span className="mb-1 block text-xs uppercase tracking-wider text-mute">E-mail da conta</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-cream outline-none placeholder:text-mute/70 focus:border-ember"
            placeholder="voce@exemplo.com"
          />
        </label>
      ) : (
        <>
          {!token ? <p className="text-sm text-ember">O link está incompleto. Solicite outro.</p> : null}
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-mute">Nova senha</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-cream outline-none focus:border-ember"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-mute">Confirme a nova senha</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-cream outline-none focus:border-ember"
            />
          </label>
        </>
      )}

      {error ? <p role="alert" className="text-sm text-ember">{error}</p> : null}
      {message ? <p role="status" className="text-sm text-ok">{message}</p> : null}
      <button
        type="submit"
        disabled={busy || (!isRequest && !token)}
        className="rounded-full bg-ember py-3 font-medium text-white disabled:opacity-50"
      >
        {busy ? "Aguarde…" : isRequest ? "Enviar link de recuperação" : "Salvar nova senha"}
      </button>
      <Link href="/login" className="text-center text-sm font-medium text-mute hover:text-cream">
        Voltar para entrar
      </Link>
    </form>
  );
}