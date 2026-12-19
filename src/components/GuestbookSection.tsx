"use client";

import { useState } from "react";
import Link from "next/link";
import { addCommentAction, deleteCommentAction } from "@/app/actions/guestbook";
import { blockUserAction } from "@/app/actions/social";
import type { CommentWithAuthor } from "@/lib/types";

interface GuestbookSectionProps {
  postId: string;
  postOwnerId: string;
  ownerIsGold: boolean;
  allowComments: boolean;
  commentCount: number;
  comments: CommentWithAuthor[];
  currentUserId: string | null;
  profilePath: string;
}

export function GuestbookSection({
  postId,
  postOwnerId,
  ownerIsGold,
  allowComments,
  commentCount,
  comments,
  currentUserId,
  profilePath,
}: GuestbookSectionProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isOwner = currentUserId === postOwnerId;
  const isFull = !ownerIsGold && commentCount >= 20;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || isFull || !allowComments) return;

    setError(null);
    setSubmitting(true);
    const res = await addCommentAction(postId, content, profilePath);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Error al publicar.");
      return;
    }

    setContent("");
  }

  async function handleDelete(commentId: string) {
    await deleteCommentAction(commentId, profilePath);
  }

  async function handleBlock(authorId: string) {
    await blockUserAction(authorId, profilePath);
  }

  return (
    <section className="mt-6 border-t border-neutral-300 pt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-widest">
          Libro de visitas
        </h2>
        <span className="font-mono text-xs text-neutral-600">
          {ownerIsGold ? `${commentCount}` : `${commentCount}/20`}
        </span>
      </div>

      {!allowComments ? (
        <p className="border border-neutral-300 bg-neutral-100 p-3 text-xs text-neutral-700">
          Los comentarios estan deshabilitados en esta publicacion.
        </p>
      ) : isFull ? (
        <p className="border border-neutral-900 bg-neutral-100 p-3 text-xs font-medium text-neutral-900">
          Libro de visitas lleno - F/F en la siguiente
        </p>
      ) : currentUserId ? (
        <form onSubmit={handleSubmit} className="mb-4 space-y-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Escribe una firma en el libro de visitas..."
            className="w-full border border-neutral-400 bg-white p-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
          {error && <p className="text-xs text-red-700">{error}</p>}
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-neutral-500">
              {content.length}/1000
            </span>
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="cursor-pointer border border-neutral-900 bg-neutral-900 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {submitting ? "Enviando..." : "Firmar"}
            </button>
          </div>
        </form>
      ) : (
        <p className="mb-4 border border-neutral-300 p-3 text-xs text-neutral-700">
          <Link href="/login" className="underline">
            Inicia sesion
          </Link>{" "}
          para firmar el libro de visitas.
        </p>
      )}

      <div className="divide-y divide-neutral-300 border-t border-neutral-300">
        {comments.length === 0 ? (
          <p className="py-4 text-xs text-neutral-500">
            Sin firmas todavia.
          </p>
        ) : (
          comments.map((c) => {
            const canDelete = isOwner || currentUserId === c.author_id;
            const canBlock = isOwner && c.author_id !== postOwnerId;

            return (
              <article key={c.id} className="py-3 text-sm">
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/${c.users.username}`}
                      className="font-mono font-semibold hover:underline"
                      style={{ color: "var(--ff-link)" }}
                    >
                      {c.users.username}
                    </Link>
                    {c.users.is_gold && (
                      <span className="border border-neutral-900 px-1 font-mono text-[10px] uppercase">
                        GOLD
                      </span>
                    )}
                    <time className="font-mono text-[11px] text-neutral-500">
                      {new Date(c.created_at).toLocaleString("es-CL", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>

                  <div className="flex items-center gap-2">
                    {canBlock && (
                      <button
                        type="button"
                        onClick={() => handleBlock(c.author_id)}
                        className="cursor-pointer text-[11px] uppercase text-neutral-500 hover:text-neutral-900 hover:underline"
                      >
                        Bloquear
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="cursor-pointer text-[11px] uppercase text-red-700 hover:underline"
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-snug">
                  {c.content}
                </p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
