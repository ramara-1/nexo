"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { MeuEspacoCover } from "@/components/MeuEspacoCover";
import { PostCard } from "@/components/PostCard";
import { QuickPost } from "@/components/QuickPost";
import { FEED_TABS } from "@/lib/catalog";
import type { FeedPost } from "@/lib/serialize";

function FeedInner() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") ?? "for-you";
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loadedTab, setLoadedTab] = useState<string | null>(null);
  const loading = loadedTab !== tab;

  useEffect(() => {
    if (window.location.hash !== "#fio") return;
    const node = document.getElementById("fio");
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/posts?tab=${tab}`, { signal: AbortSignal.timeout(25000) })
      .then(async (res) => {
        if (!res.ok) return { posts: [] };
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          setPosts(data.posts ?? []);
          setLoadedTab(tab);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPosts([]);
          setLoadedTab(tab);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const cardMedia = useMemo(
    () =>
      posts
        .filter((post) => post.spaceCard && post.mediaUrl)
        .reduce<{ id: string; spaceCard: string; mediaUrl: string; mediaKind: string }[]>(
          (list, post) => {
            if (list.some((item) => item.spaceCard === post.spaceCard)) return list;
            list.push({
              id: post.id,
              spaceCard: post.spaceCard as string,
              mediaUrl: post.mediaUrl as string,
              mediaKind: post.mediaKind ?? "image",
            });
            return list;
          },
          [],
        ),
    [posts],
  );
  const visiblePosts = posts.filter((post) => !(post.spaceCard === "now" && post.mediaUrl));

  return (
    <main className="space-y-4">
      <MeuEspacoCover
        className="rounded-[28px] border border-line bg-white shadow-sm"
        fallbackHref="/espaco"
        pickCards
        cardMedia={cardMedia}
      />

      <QuickPost
        onCreated={(post) => {
          if (tab !== "for-you") router.push("/home", { scroll: false });
          setPosts((list) => [post, ...list.filter((item) => item.id !== post.id)]);
        }}
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FEED_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => router.push(`/home?tab=${item.id}`, { scroll: false })}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm ${
              tab === item.id ? "bg-ember text-white" : "bg-white text-mute hover:text-cream"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="px-1 py-8 text-sm text-mute">Abrindo o fio…</p>
      ) : posts.length === 0 ? (
        <div className="card p-8 text-sm leading-7 text-mute">
          Ainda está quieto. Compartilhe uma ideia, ou explore quem está construindo algo parecido.
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onChange={(next) =>
                setPosts((list) => list.map((item) => (item.id === next.id ? next : item)))
              }
            />
          ))}
        </div>
      )}
    </main>
  );
}

export function HomeFeed() {
  return (
    <Suspense>
      <FeedInner />
    </Suspense>
  );
}
