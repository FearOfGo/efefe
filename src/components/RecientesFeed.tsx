"use client";

import { useState } from "react";
import Link from "next/link";
import { longDate, stampDate } from "@/lib/format";
import type { PostWithAuthor } from "@/lib/types";
import { Avatar } from "./Avatar";
import { EmptyState } from "./PageHead";

interface RecientesFeedProps {
  initialPosts: PostWithAuthor[];
  initialCursor: string | null;
}

export function RecientesFeed({
  initialPosts,
  initialCursor,
}: RecientesFeedProps) {
  const [posts, setPosts] = useState<PostWithAuthor[]>(initialPosts);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loading, setLoading] = useState(false);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    const res = await fetch(
      `/api/recientes?cursor=${encodeURIComponent(cursor)}`
    );
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) => [...prev, ...(data.posts ?? [])]);
      setCursor(data.nextCursor ?? null);
    }
    setLoading(false);
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        title="Aún no hay nada aquí"
        action={
          <Link href="/explorar" className="btn btn-ink">
            Explorar perfiles
          </Link>
        }
      >
        Agrega perfiles a tus F/F y sus fotos nuevas aparecerán en esta página.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-14">
      {posts.map((post, i) => {
        const href = `/${post.users.username}/post/${post.id}`;
        return (
          <article
            key={post.id}
            className="rise"
            style={{ "--i": i % 12 } as React.CSSProperties}
          >
            <div className="mb-3 flex items-center gap-3">
              <Avatar
                src={post.users.avatar_url}
                username={post.users.username}
                className="h-11 w-11"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/${post.users.username}`}
                    className="truncate font-semibold hover:underline"
                  >
                    {post.users.username}
                  </Link>
                  {post.users.is_gold && <span className="gold">Gold</span>}
                </div>
                <time dateTime={post.created_at} className="block text-sm text-muted">
                  {longDate(post.created_at)}
                </time>
              </div>
            </div>

            <Link href={href} className="block">
              <span className="shot flex min-h-56 items-center justify-center">
                <img
                  src={post.image_display_url}
                  alt={post.title || `Foto de ${post.users.username}`}
                  className="block max-h-[75vh] max-w-full object-contain"
                  loading="lazy"
                />
                <span className="stamp absolute bottom-3 right-4 text-3xl">
                  {stampDate(post.created_at)}
                </span>
              </span>
            </Link>

            <div className="mt-3 flex items-baseline justify-between gap-4">
              <h2 className="min-w-0 break-words text-lg font-bold">
                {post.title || "Sin título"}
              </h2>
              <Link href={href} className="link shrink-0">
                {post.comment_count === 1
                  ? "1 firma"
                  : `${post.comment_count} firmas`}
              </Link>
            </div>
          </article>
        );
      })}

      {cursor && (
        <div className="text-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="btn btn-line"
          >
            {loading ? "Cargando..." : "Ver fotos anteriores"}
          </button>
        </div>
      )}
    </div>
  );
}
