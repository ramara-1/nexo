"use client";

import Link from "next/link";
import { SpaceView } from "@/components/SpaceView";
import { useEffect, useState } from "react";

export default function EspacoPage() {
  const [handle, setHandle] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "out" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { signal: AbortSignal.timeout(20000) })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.user?.handle) {
          setStatus("out");
          return;
        }
        setHandle(data.user.handle);
        setStatus("ok");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") {
    return <p className="px-5 py-10 text-sm text-mute">Abrindo o seu espaço…</p>;
  }
  if (status === "out") {
    return (
      <p className="px-5 py-10 text-sm text-mute">
        Entre para ver o seu espaço.{" "}
        <Link href="/login" className="text-ember">
          Ir para o login
        </Link>
      </p>
    );
  }
  if (status === "error" || !handle) {
    return (
      <div className="px-5 py-10">
        <p className="text-sm text-mute">
          Não deu para abrir agora. Atualize a página ou tente de novo em instantes.
        </p>
        <button type="button" onClick={() => window.location.reload()} className="mt-3 text-sm text-ember">
          Tentar de novo
        </button>
      </div>
    );
  }
  return <SpaceView handle={handle} />;
}
