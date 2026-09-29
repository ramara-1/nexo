"use client";

import { useEffect, useRef, useState } from "react";
import { StarMascot } from "@/components/StarMascot";
import { SPACE_CARDS, type SpaceCardId } from "@/lib/catalog";

const icones = [
  { href: "/espaco#gostos", label: "Meus gostos" },
  { href: "/espaco#momentos", label: "Momentos" },
  { href: "/espaco#agora", label: "Momento de agora" },
  { href: "/explorar?q=musica", label: "Música" },
  { href: "/conversas", label: "Conversas" },
  { href: "/conversas", label: "Grupos" },
  { href: "/espaco#ideias", label: "Ideias" },
];

const cards = SPACE_CARDS.map((card) => ({
  id: card.id,
  href: `/espaco#card-${card.id}`,
  label: card.label,
}));

type CardMedia = {
  id: string;
  spaceCard: string;
  mediaUrl: string;
  mediaKind: string;
};

function Zona({
  href,
  label,
  onView,
}: {
  href: string;
  label: string;
  onView?: () => void;
}) {
  const className = "absolute inset-0 z-10 block h-full w-full cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember";

  if (onView) {
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={onView}
        className={className}
      />
    );
  }
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      className={className}
    />
  );
}

export function MeuEspacoCover({
  className = "",
  fallbackHref = "/login",
  pickCards = false,
  handle,
  cardMedia,
}: {
  className?: string;
  fallbackHref?: string;
  pickCards?: boolean;
  handle?: string;
  cardMedia?: CardMedia[];
}) {
  const [fetched, setFetched] = useState<CardMedia[]>([]);
  const [stars, setStars] = useState(0);
  const [selectedMedia, setSelectedMedia] = useState<CardMedia | null>(null);
  const mediaViewerRef = useRef<HTMLDialogElement>(null);
  const media = cardMedia && cardMedia.length > 0 ? cardMedia : fetched;

  useEffect(() => {
    const query = handle ? `?handle=${encodeURIComponent(handle)}` : "";
    function load() {
      fetch(`/api/space-cards${query}`)
        .then((res) => res.json())
        .then((data) => setFetched(data.cards ?? []))
        .catch(() => setFetched([]));
    }
    load();
    window.addEventListener("nexo:posted", load);
    return () => window.removeEventListener("nexo:posted", load);
  }, [handle]);

  useEffect(() => {
    const url = handle ? `/api/users/${encodeURIComponent(handle)}` : "/api/auth/me";
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        const n = data.stats?.stars ?? data.user?.stars ?? 0;
        setStars(typeof n === "number" ? n : 0);
      })
      .catch(() => setStars(0));
    function refreshStars() {
      fetch(url)
        .then((res) => res.json())
        .then((data) => {
          const n = data.stats?.stars ?? data.user?.stars ?? 0;
          setStars(typeof n === "number" ? n : 0);
        })
        .catch(() => setStars(0));
    }
    window.addEventListener("nexo:followed", refreshStars);
    return () => window.removeEventListener("nexo:followed", refreshStars);
  }, [handle]);

  useEffect(() => {
    if (selectedMedia && !mediaViewerRef.current?.open) {
      mediaViewerRef.current?.showModal();
    }
  }, [selectedMedia]);

  function pick(id: SpaceCardId) {
    window.dispatchEvent(new CustomEvent("nexo:pick-card", { detail: id }));
    document.getElementById("fio")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      window.dispatchEvent(new Event("nexo:open-media"));
    }, 250);
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img
        src="/meu-espaco.jpg"
        alt="Meu Espaço — compartilhe o que você gosta. Encontre quem gosta também."
        className="pointer-events-none block w-full select-none [filter:saturate(1.22)_contrast(1.06)_brightness(1.03)]"
        draggable={false}
      />

      <StarMascot stars={stars} />

      <a
        href={fallbackHref}
        aria-label="Entrar no Meu Espaço"
        className="absolute inset-0 z-0 cursor-pointer"
      />

      <div className="absolute inset-x-[5%] top-[52%] z-10 grid h-[18%] grid-cols-7 gap-1">
        {icones.map((item) => (
          <div key={item.label} className="relative">
            <Zona href={item.href} label={item.label} />
          </div>
        ))}
      </div>

      <div className="absolute inset-x-[2.5%] top-[70%] z-10 grid h-[28%] grid-cols-6 gap-1">
        {cards.map((item) => {
          const latest = media.find((row) => row.spaceCard === item.id);
          return (
            <div
              key={item.id}
              className={`isolate relative rounded-xl transition-shadow duration-300 ${latest ? "shadow-[0_0_20px_rgba(168,85,247,0.6)]" : ""}`}
            >
              {latest?.mediaKind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={latest.mediaUrl}
                  alt=""
                  className="pointer-events-none absolute left-[3%] top-[3%] h-[70%] w-[94%] rounded-[12px] object-cover"
                />
              ) : null}
              {latest?.mediaKind === "video" ? (
                <video
                  src={latest.mediaUrl}
                  muted
                  playsInline
                  autoPlay
                  loop
                  className="pointer-events-none absolute left-[3%] top-[3%] h-[70%] w-[94%] rounded-[12px] object-cover"
                />
              ) : null}
              {latest && item.id === "now" ? (
                <span className="pointer-events-none absolute left-[8%] top-[7%] z-20 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/95 px-2 py-1 text-[10px] font-semibold leading-none text-emerald-700 shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Agora
                </span>
              ) : null}
              <Zona
                href={item.href}
                label={item.label}
                onView={latest ? () => setSelectedMedia(latest) : undefined}
              />
              {pickCards ? (
                <button
                  type="button"
                  aria-label={`Adicionar mídia em ${item.label}`}
                  title={`Adicionar mídia em ${item.label}`}
                  onClick={() => pick(item.id)}
                  className="absolute right-2 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/30 bg-black/65 text-base font-semibold leading-none text-white shadow-sm backdrop-blur-sm hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  +
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      <dialog
        ref={mediaViewerRef}
        aria-label={selectedMedia ? `Mídia de ${selectedMedia.spaceCard}` : "Visualizador de mídia"}
        onClose={() => setSelectedMedia(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) mediaViewerRef.current?.close();
        }}
        className="fixed inset-0 m-0 h-screen max-h-none w-screen max-w-none bg-black/85 p-4 text-white backdrop:bg-black/75"
      >
        {selectedMedia ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => mediaViewerRef.current?.close()}
              className="absolute right-0 top-0 z-10 rounded-full bg-black/60 px-4 py-2 text-sm text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Fechar
            </button>
            {selectedMedia.mediaKind === "video" ? (
              <video
                src={selectedMedia.mediaUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[85vh] max-w-[94vw] object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedMedia.mediaUrl}
                alt="Mídia publicada neste card"
                className="max-h-[85vh] max-w-[94vw] object-contain"
              />
            )}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
