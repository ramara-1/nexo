"use client";

import { useEffect, useState } from "react";
import { CardPicker } from "@/components/CardPicker";
import { MediaAttach } from "@/components/MediaAttach";
import { addMediaToForm, readApiError } from "@/lib/clientUpload";
import { mediaSizeError } from "@/lib/mediaKind";
import { isSpaceCard, type SpaceCardId } from "@/lib/catalog";
import type { FeedPost } from "@/lib/serialize";

export function QuickPost({
  onCreated,
}: {
  onCreated: (post: FeedPost) => void;
}) {
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [spaceCard, setSpaceCard] = useState<SpaceCardId | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canShare = Boolean(body.trim() || file) && (!file || Boolean(spaceCard));

  useEffect(() => {
    function pick(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      if (isSpaceCard(id)) setSpaceCard(id);
    }
    window.addEventListener("nexo:pick-card", pick);
    return () => window.removeEventListener("nexo:pick-card", pick);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canShare || busy) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("body", body.trim());
    form.set("kind", "idea");
    form.set("visibility", "public");
    if (spaceCard) form.set("spaceCard", spaceCard);
    try {
      if (file) {
        const tooBig = mediaSizeError(file);
        if (tooBig) throw new Error(tooBig);
        await addMediaToForm(form, file);
      }
      const res = await fetch("/api/posts", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(file ? 120000 : 20000),
      });
      const data = await readApiError<{ post: FeedPost }>(res);
      setBody("");
      setFile(null);
      setSpaceCard("");
      sessionStorage.setItem("nexo-star-jump", "1");
      window.dispatchEvent(new Event("nexo:posted"));
      onCreated(data.post);
    } catch (err) {
      setError(
        err instanceof Error && err.name === "TimeoutError"
          ? "O envio demorou. Tente uma foto ou um vídeo menor."
          : err instanceof Error
            ? err.message
            : "Não deu para publicar.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="fio" onSubmit={submit} className="card space-y-3 p-4">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Escreva, ou escolha uma foto ou um vídeo…"
        rows={3}
        maxLength={2000}
        className="w-full resize-none rounded-2xl border border-line bg-white px-4 py-3 leading-7 text-cream outline-none placeholder:text-mute"
      />
      <MediaAttach file={file} onChange={setFile} />
      {file ? <CardPicker value={spaceCard} onChange={setSpaceCard} /> : null}
      {error ? <p className="text-sm text-ember">{error}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-mute">
          {file && !spaceCard
            ? "Escolha o card para a foto ou o vídeo."
            : canShare
              ? "Pronto para compartilhar."
              : "Pode ser só foto ou só vídeo."}
        </p>
        <button
          type="submit"
          disabled={busy || !canShare}
          className="rounded-full bg-ember px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
        >
          {busy ? "Publicando…" : "Compartilhar"}
        </button>
      </div>
    </form>
  );
}
