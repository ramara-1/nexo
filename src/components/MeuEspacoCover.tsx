"use client";

import { useEffect, useState } from "react";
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
  onPick,
}: {
  href: string;
  label: string;
  onPick?: () => void;
}) {
  if (onPick) {
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={onPick}
        className="absolute inset-0 z-10 block h-full w-full cursor-pointer rounded-xl"
      />
    );
  }
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      className="absolute inset-0 z-10 block h-full w-full cursor-pointer rounded-xl"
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
  const [hiddenMedia, setHiddenMedia] = useState<Record<string, boolean>>({});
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
          const latest = media.find((row) => row.spaceCard === item.id && !hiddenMedia[row.id]);
          return (
            <div key={item.id} className="relative overflow-hidden">
              {latest?.mediaKind === "image" && latest.mediaUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={latest.mediaUrl}
                  alt=""
                  onError={() => setHiddenMedia((m) => ({ ...m, [latest.id]: true }))}
                  className="pointer-events-none absolute left-[8%] top-[6%] h-[60%] w-[84%] rounded-[12px] object-cover"
                />
              ) : null}
              {latest?.mediaKind === "video" && latest.mediaUrl ? (
                <video
                  src={latest.mediaUrl}
                  muted
                  playsInline
                  autoPlay
                  loop
                  onError={() => setHiddenMedia((m) => ({ ...m, [latest.id]: true }))}
                  className="pointer-events-none absolute left-[8%] top-[6%] h-[60%] w-[84%] rounded-[12px] object-cover"
                />
              ) : null}
              <Zona
                href={item.href}
                label={item.label}
                onPick={pickCards ? () => pick(item.id) : undefined}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
