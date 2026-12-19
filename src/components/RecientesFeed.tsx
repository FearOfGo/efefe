"use client";

import { useState } from "react";
import Link from "next/link";
import type { PostWithAuthor } from "@/lib/types";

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
      <div className="border border-neutral-300 bg-neutral-100 p-8 text-center text-xs text-neutral-600">
        No hay publicaciones recientes de tus contactos F/F.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {posts.map((post) => (
        <article
          key={post.id}
          className="border border-neutral-300 bg-white p-4"
        >
          <div className="mb-3 flex items-center justify-between border-b border-neutral-200 pb-2 text-xs">
            <div className="flex items-center gap-2">
              <Link
                href={`/${post.users.username}`}
                className="font-mono font-bold hover:underline"
              >
                /{post.users.username}
              </Link>
              {post.users.is_gold && (
                <span className="border border-neutral-900 px-1 font-mono text-[10px] uppercase">
                  GOLD
                </span>
              )}
            </div>
            <time className="font-mono text-[11px] text-neutral-500">
              {new Date(post.created_at).toLocaleString("es-CL", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </time>
          </div>

          <Link
            href={`/${post.users.username}/post/${post.id}`}
            className="block border border-neutral-200 bg-black"
          >
            <img
              src={post.image_display_url}
              alt={post.title || post.users.username}
              className="mx-auto max-h-[70vh] w-auto max-w-full object-contain"
              loading="lazy"
            />
          </Link>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="font-medium">{post.title || "Sin titulo"}</span>
            <Link
              href={`/${post.users.username}/post/${post.id}`}
              className="font-mono underline"
            >
              Firmas ({post.comment_count})
            </Link>
          </div>
        </article>
      ))}

      {cursor && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="cursor-pointer border border-neutral-900 bg-white px-5 py-2 text-xs font-semibold uppercase tracking-widest hover:bg-neutral-900 hover:text-white disabled:opacity-50"
          >
            {loading ? "Cargando..." : "Cargar anteriores"}
          </button>
        </div>
      )}
    </div>
  );
}
