"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { PostCard } from "@/components/PostCard";
import { SPACE_CARDS, SPACE_FIELDS, VISIBILITY, type SpaceField, type Visibility } from "@/lib/catalog";
import { formatStars } from "@/lib/stars";
import type { FeedPost, PublicUser } from "@/lib/serialize";

type Project = { id: string; title: string; status: string };

type Space = {
  user: PublicUser;
  bio: string;
  thinking: string;
  doing: string;
  learning: string;
  helpOffering: string;
  helpSeeking: string;
  privacy: Record<SpaceField, Visibility>;
  isSelf: boolean;
  following: boolean;
  muted?: boolean;
  stats: { ideas: number; helped: number; done: number; stars: number; followers: number; following: number };
  projects: Project[];
  visible: { projects: boolean; ideas: boolean; achievements: boolean };
  followers?: PublicUser[];
  followingPeople?: PublicUser[];
};

const statusLabel: Record<string, string> = {
  idea: "Ideia",
  building: "Em construção",
  progress: "Em andamento",
  done: "Concluído",
};

export function SpaceView({ handle }: { handle: string }) {
  const router = useRouter();
  const [space, setSpace] = useState<Space | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [editing, setEditing] = useState(false);
  const [agora, setAgora] = useState("");
  const [savingAgora, setSavingAgora] = useState(false);
  const [error, setError] = useState("");
  const [selectedMedia, setSelectedMedia] = useState<FeedPost | null>(null);
  const mediaViewerRef = useRef<HTMLDialogElement>(null);

  async function load() {
    setError("");
    fetch(`/api/users/${handle}`, { signal: AbortSignal.timeout(20000) })
      .then((res) => res.json())
      .then((userData) => {
        if (userData.error) {
          setError(userData.error);
          return;
        }
        setSpace(userData);
        setAgora(userData.doing ?? "");
      })
      .catch(() => {
        setError("Não deu para carregar o espaço. O banco está lento ou fora.");
      });
    fetch(`/api/posts?handle=${handle}`, { signal: AbortSignal.timeout(25000) })
      .then((res) => res.json())
      .then((postData) => setPosts(postData.posts ?? []))
      .catch(() => {});
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => window.clearTimeout(timer);
  }, [handle]);

  useEffect(() => {
    if (selectedMedia && !mediaViewerRef.current?.open) {
      mediaViewerRef.current?.showModal();
    }
  }, [selectedMedia]);

  async function follow() {
    const res = await fetch(`/api/users/${handle}`, { method: "POST" });
    const data = await res.json();
    if (!res.ok || !space) return;
    setSpace({
      ...space,
      following: data.following === true,
      stats: {
        ...space.stats,
        stars: typeof data.stars === "number" ? data.stars : space.stats.stars,
        followers: typeof data.followers === "number" ? data.followers : space.stats.followers,
      },
    });
    window.dispatchEvent(new Event("nexo:followed"));
    load();
  }

  async function moderate(action: "block" | "mute" | "report") {
    const reason = action === "report" ? window.prompt("Por que você está denunciando?") : "";
    if (action === "report" && reason == null) return;
    await fetch("/api/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle, action, reason }),
    });
    if (action === "block") router.push("/home");
    else load();
  }

  async function message() {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle }),
    });
    const data = await res.json();
    if (res.ok) router.push(`/conversas/${data.id}`);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!space) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? space.user.name),
      bio: String(form.get("bio") ?? ""),
      thinking: String(form.get("thinking") ?? ""),
      doing: String(form.get("doing") ?? ""),
      learning: String(form.get("learning") ?? ""),
      helpOffering: String(form.get("helpOffering") ?? ""),
      helpSeeking: String(form.get("helpSeeking") ?? ""),
      privacy: space.privacy,
    };
    await fetch(`/api/users/${handle}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 0) {
      const fd = new FormData();
      fd.set("file", photo);
      await fetch("/api/me/avatar", { method: "POST", body: fd });
    }
    setEditing(false);
    load();
  }

  async function saveAgora() {
    if (!space?.isSelf) return;
    setSavingAgora(true);
    await fetch(`/api/users/${handle}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doing: agora.trim() }),
    });
    setSavingAgora(false);
    load();
  }

  if (error) {
    return (
      <div className="px-5 py-10">
        <p className="text-mute">{error}</p>
        <button type="button" onClick={load} className="mt-3 text-sm text-ember">
          Tentar de novo
        </button>
      </div>
    );
  }
  if (!space) return <p className="px-5 py-10 text-sm text-mute">Abrindo o espaço…</p>;

  const profilePosts = posts.filter((post) => !(post.spaceCard === "now" && post.mediaUrl));
  const ideas = profilePosts.filter((p) => p.kind === "idea");
  const wins = profilePosts.filter((p) => p.kind === "achievement" || p.kind === "done");
  const momentos = profilePosts.filter((p) => p.kind === "talk" || p.kind === "building");

  const atalhos = [
    { href: "#agora", label: "Agora" },
    { href: "#seguidores", label: "Estrelas" },
    { href: "#gostos", label: "Gostos" },
    { href: "#momentos", label: "Momentos" },
    { href: "#ideias", label: "Ideias" },
    { href: space.isSelf ? "/conversas" : `#conversar`, label: "Conversas" },
    { href: "#projetos", label: "Projetos" },
  ];

  return (
    <main className="space-y-4 pb-6">
      <header className="card px-5 py-8">
        <p className="text-xs uppercase tracking-[0.18em] text-ember">Meu Espaço</p>
        <p className="mt-1 text-sm text-mute">Sua página na rede. O fio da home continua sendo o Nexo.</p>
        <div className="mt-4 flex items-start gap-4">
          <Avatar user={space.user} size={76} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl tracking-tight">{space.user.name}</h1>
            <p className="text-mute">@{space.user.handle}</p>
            <p className="mt-3 text-lg font-semibold text-ember">
              ★ {formatStars(space.stats.stars ?? 0)} {(space.stats.stars ?? 0) === 1 ? "estrela" : "estrelas"}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-sm text-mute">
              <a href="#seguidores">
                <strong className="text-cream">{formatStars(space.stats.followers ?? 0)}</strong> seguidores
              </a>
              <a href="#seguindo">
                <strong className="text-cream">{formatStars(space.stats.following ?? 0)}</strong> seguindo
              </a>
              <span>
                <strong className="text-cream">{space.stats.ideas}</strong> ideias
              </span>
              <span>
                <strong className="text-cream">{space.stats.done}</strong> projetos concluídos
              </span>
            </div>
          </div>
        </div>
        <nav className="mt-5 flex flex-wrap gap-2">
          {atalhos.map((item) =>
            item.href.startsWith("/") ? (
              <Link key={item.label} href={item.href} className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-medium text-ember">
                {item.label}
              </Link>
            ) : (
              <a key={item.label} href={item.href} className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-medium text-ember">
                {item.label}
              </a>
            ),
          )}
        </nav>
        <div className="mt-5 flex flex-wrap gap-2">
          {space.isSelf ? (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="rounded-full border border-line px-4 py-2 text-sm"
            >
              {editing ? "Cancelar" : "Editar espaço"}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={follow}
                className={`rounded-full px-4 py-2 text-sm font-medium ${
                  space.following ? "border border-line bg-white" : "bg-ember text-white"
                }`}
              >
                {space.following ? "Seguindo" : "Seguir"}
              </button>
              <button id="conversar" type="button" onClick={message} className="rounded-full border border-line px-4 py-2 text-sm">
                Conversar
              </button>
              <button type="button" onClick={() => moderate("mute")} className="text-sm text-mute">
                {space.muted ? "Ouvir de novo" : "Silenciar"}
              </button>
              <button type="button" onClick={() => moderate("block")} className="text-sm text-mute">
                Bloquear
              </button>
              <button type="button" onClick={() => moderate("report")} className="text-sm text-mute">
                Denunciar
              </button>
            </>
          )}
        </div>
      </header>

      <section id="seguidores" className="card px-5 py-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ember">Estrelas</p>
        <h2 className="mt-1 text-lg font-semibold">Cada seguidor é uma estrela</h2>
        <p className="mt-2 text-sm text-mute">
          {space.isSelf
            ? "Quem te segue aumenta as suas estrelas."
            : `Seguir @${space.user.handle} dá uma estrela para esta pessoa.`}
        </p>
        {(space.followers ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-mute">Ainda sem seguidores.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {(space.followers ?? []).map((person) => (
              <li key={person.id}>
                <Link
                  href={`/u/${person.handle}`}
                  className="flex items-center gap-3 rounded-2xl border border-line px-3 py-2 hover:border-ember/40"
                >
                  <Avatar user={person} size={36} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{person.name}</span>
                    <span className="block truncate text-xs text-mute">@{person.handle}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="seguindo" className="card px-5 py-5">
        <h2 className="text-lg font-semibold">Seguindo</h2>
        {(space.followingPeople ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-mute">Ainda não segue ninguém.</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {(space.followingPeople ?? []).map((person) => (
              <li key={person.id}>
                <Link
                  href={`/u/${person.handle}`}
                  className="flex items-center gap-3 rounded-2xl border border-line px-3 py-2 hover:border-ember/40"
                >
                  <Avatar user={person} size={36} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{person.name}</span>
                    <span className="block truncate text-xs text-mute">@{person.handle}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="agora" className="card border-ember/20 bg-gradient-to-r from-[#f3e8ff] via-white to-white px-5 py-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ember">Agora</p>
        <h2 className="mt-1 text-lg font-semibold">O que estou fazendo no momento</h2>
        {space.isSelf ? (
          <div className="mt-3 space-y-3">
            <textarea
              value={agora}
              onChange={(e) => setAgora(e.target.value)}
              rows={3}
              maxLength={280}
              placeholder="Ex.: Estudando um aplicativo, andando de moto, ouvindo música…"
              className="field"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-mute">Aparece no seu Espaço e na lateral da rede.</p>
              <button
                type="button"
                onClick={saveAgora}
                disabled={savingAgora}
                className="rounded-full bg-ember px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                {savingAgora ? "Salvando…" : "Atualizar agora"}
              </button>
            </div>
          </div>
        ) : space.doing ? (
          <p className="mt-3 text-lg leading-7">{space.doing}</p>
        ) : (
          <p className="mt-3 text-sm text-mute">Esta pessoa ainda não disse o que está fazendo agora.</p>
        )}
      </section>

      {editing ? (
        <form onSubmit={save} className="card space-y-3 px-5 py-5">
          <input name="name" defaultValue={space.user.name} className="field" />
          <label className="text-sm text-mute">
            Foto de perfil
            <input name="photo" type="file" accept="image/*" className="mt-1 block text-cream" />
          </label>
          {(
            [
              ["bio", "Biografia"],
              ["thinking", "O que estou pensando"],
              ["doing", "O que estou fazendo agora"],
              ["learning", "O que estou aprendendo"],
              ["helpOffering", "Ajuda que ofereço"],
              ["helpSeeking", "Ajuda que estou procurando"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block text-sm text-mute">
              {label}
              <textarea name={key} defaultValue={space[key]} rows={2} className="field mt-1" />
            </label>
          ))}
          <p className="text-sm text-cream">Privacidade de cada parte</p>
          {SPACE_FIELDS.map((field) => (
            <label key={field.id} className="flex items-center justify-between gap-3 text-sm">
              {field.label}
              <select
                value={space.privacy[field.id]}
                onChange={(e) =>
                  setSpace({
                    ...space,
                    privacy: { ...space.privacy, [field.id]: e.target.value as Visibility },
                  })
                }
                className="rounded-lg border border-line bg-ink px-2 py-1"
              >
                {VISIBILITY.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.emoji} {v.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit" className="rounded-full bg-ember px-4 py-2 text-sm font-medium text-white">
            Salvar espaço
          </button>
        </form>
      ) : (
        <section id="gostos" className="grid gap-3 sm:grid-cols-2">
          <Card title="Biografia" text={space.bio} />
          <Card title="O que gosto / estou pensando" text={space.thinking} />
          <Card title="O que estou aprendendo" text={space.learning} />
          <Card title="Ajuda que ofereço" text={space.helpOffering} />
          <Card title="Ajuda que procuro" text={space.helpSeeking} />
        </section>
      )}

      {space.visible.projects ? (
        <section id="projetos" className="card px-5 py-5">
          <h2 className="text-xl font-semibold">Meus projetos</h2>
          {space.projects.length === 0 ? (
            <p className="mt-2 text-sm text-mute">Nenhuma jornada ainda.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {space.projects.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/projeto/${p.id}`}
                    className="flex items-center justify-between rounded-2xl border border-line px-4 py-3 hover:border-ember/40"
                  >
                    <span>{p.title}</span>
                    <span className="text-xs text-mute">
                      {p.status === "done" ? "🎉 Concluído" : statusLabel[p.status] ?? p.status}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SPACE_CARDS.map((card) => {
          const latest = posts.find((p) => p.spaceCard === card.id && p.mediaUrl);
          return (
            <div
              key={card.id}
              className={`relative flex min-h-24 rounded-2xl bg-white transition-shadow duration-300 ${latest ? "shadow-[0_0_20px_rgba(168,85,247,0.6)]" : ""}`}
            >
              {latest?.mediaUrl ? (
                <button
                  type="button"
                  onClick={() => setSelectedMedia(latest)}
                  aria-label={`Ver mídia publicada em ${card.label}`}
                  className="flex min-w-0 flex-1 items-center py-4 pl-3 pr-12 text-left text-sm font-medium leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  {card.label}
                </button>
              ) : (
                <a
                  href={`#card-${card.id}`}
                  className="flex min-w-0 flex-1 items-center py-4 pl-3 pr-12 text-sm font-medium leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  {card.label}
                </a>
              )}
              <Link
                href={`/criar?card=${card.id}`}
                aria-label={`Adicionar foto ou vídeo em ${card.label}`}
                title={`Adicionar foto ou vídeo em ${card.label}`}
                className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-black/65 text-lg font-semibold leading-none text-white shadow-sm backdrop-blur-sm hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
              >
                +
              </Link>
            </div>
          );
        })}
      </section>

      {SPACE_CARDS.map((card) => {
        const list = profilePosts.filter((p) => p.spaceCard === card.id);
        if (list.length === 0) return null;
        return (
          <section key={card.id} id={`card-${card.id}`} className="space-y-3">
            <h2 className="text-xl font-semibold">{card.label}</h2>
            {list.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                showMedia={!post.spaceCard}
                onChange={(n) => setPosts((l) => l.map((i) => (i.id === n.id ? n : i)))}
              />
            ))}
          </section>
        );
      })}

      <section id="momentos" className="space-y-3">
        <h2 className="text-xl font-semibold">Momentos</h2>
        {momentos.length === 0 ? (
          <p className="card px-5 py-5 text-sm text-mute">
            Ainda sem momentos. {space.isSelf ? "Use Criar para mostrar o que está vivendo." : ""}
          </p>
        ) : (
          momentos.map((post) => (
            <PostCard key={post.id} post={post} showMedia={!post.spaceCard} onChange={(n) => setPosts((l) => l.map((i) => (i.id === n.id ? n : i)))} />
          ))
        )}
      </section>

      {space.visible.ideas && ideas.length ? (
        <section id="ideias" className="space-y-3">
          <h2 className="text-xl font-semibold">Ideias</h2>
          {ideas.map((post) => (
            <PostCard key={post.id} post={post} showMedia={!post.spaceCard} onChange={(n) => setPosts((l) => l.map((i) => (i.id === n.id ? n : i)))} />
          ))}
        </section>
      ) : null}

      {space.visible.achievements && wins.length ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Conquistas</h2>
          {wins.map((post) => (
            <PostCard key={post.id} post={post} showMedia={!post.spaceCard} onChange={(n) => setPosts((l) => l.map((i) => (i.id === n.id ? n : i)))} />
          ))}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">O fio</h2>
        {profilePosts
          .filter((p) => p.kind !== "idea" && p.kind !== "achievement" && p.kind !== "done")
          .map((post) => (
          <PostCard
            key={post.id}
            post={post}
            showMedia={!post.spaceCard}
            onChange={(next) => setPosts((list) => list.map((item) => (item.id === next.id ? next : item)))}
          />
        ))}
      </section>

      <dialog
        ref={mediaViewerRef}
        aria-label={`Mídia de ${space.user.name}`}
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
                src={selectedMedia.mediaUrl ?? undefined}
                controls
                autoPlay
                playsInline
                className="max-h-[85vh] max-w-[94vw] object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedMedia.mediaUrl ?? undefined}
                alt={`Foto publicada em ${selectedMedia.spaceCard ? "um card" : "uma publicação"}`}
                className="max-h-[85vh] max-w-[94vw] object-contain"
              />
            )}
            <p className="text-sm text-white/80">{space.user.name}</p>
          </div>
        ) : null}
      </dialog>
    </main>
  );
}

function Card({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <div className="rounded-2xl border border-line bg-panel px-4 py-3">
      <p className="text-xs uppercase tracking-wider text-mute">{title}</p>
      <p className="mt-1 leading-6 text-cream/90">{text}</p>
    </div>
  );
}
