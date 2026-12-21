"use client";

import { useState } from "react";
import Link from "next/link";
import { addCommentAction, deleteCommentAction } from "@/app/actions/guestbook";
import { blockUserAction } from "@/app/actions/social";
import { shortDate } from "@/lib/format";
import type { CommentWithAuthor } from "@/lib/types";
import { SignatureMeter } from "./SignatureMeter";

interface GuestbookSectionProps {
  postId: string;
  postOwnerId: string;
  ownerIsGold: boolean;
  allowComments: boolean;
  commentCount: number;
  comments: CommentWithAuthor[];
  currentUserId: string | null;
  profilePath: string;
  timeZone?: string | null;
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
  timeZone,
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
    <section className="mt-10 border-t-2 border-body pt-6">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="display text-xl">Libro de visitas</h2>
        <p className="text-muted">
          {ownerIsGold
            ? `${commentCount} ${commentCount === 1 ? "firma" : "firmas"}`
            : `${commentCount} de 20 firmas`}
        </p>
      </div>
      {!ownerIsGold && <SignatureMeter count={commentCount} />}

      <div className="mt-5">
        {!allowComments ? (
          <p className="notice">Esta foto no recibe firmas.</p>
        ) : isFull ? (
          <p className="notice font-semibold">
            Libro lleno. Alcanza a firmar en la próxima foto.
          </p>
        ) : currentUserId ? (
          <form onSubmit={handleSubmit}>
            <label htmlFor="firma" className="label">
              Deja tu firma
            </label>
            <textarea
              id="firma"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Pasaba a firmar..."
              className="field"
            />
            {error && (
              <p role="alert" className="notice notice-error mt-3">
                {error}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-muted">{content.length} de 1000</span>
              <button
                type="submit"
                disabled={submitting || !content.trim()}
                className="btn btn-ink"
              >
                {submitting ? "Firmando..." : "Firmar"}
              </button>
            </div>
          </form>
        ) : (
          <p className="notice">
            <Link href="/login" className="link">
              Entra a tu cuenta
            </Link>{" "}
            para firmar.
          </p>
        )}
      </div>

      {comments.length === 0 ? (
        allowComments && (
          <p className="mt-6 text-muted">Nadie ha firmado todavía.</p>
        )
      ) : (
        <ol className="mt-6 divide-y divide-line">
          {comments.map((c, i) => {
            const canDelete = isOwner || currentUserId === c.author_id;
            const canBlock = isOwner && c.author_id !== postOwnerId;

            return (
              <li
                key={c.id}
                className="rise flex gap-4 py-4"
                style={{ "--i": i } as React.CSSProperties}
              >
                <span
                  aria-hidden="true"
                  className="w-7 shrink-0 font-stamp text-2xl leading-6 text-muted"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <Link
                      href={`/${c.users.username}`}
                      className="break-all font-semibold text-link hover:underline"
                    >
                      {c.users.username}
                    </Link>
                    {c.users.is_gold && <span className="gold">Gold</span>}
                    <time dateTime={c.created_at} className="text-sm text-muted">
                      {shortDate(c.created_at, timeZone)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">
                    {c.content}
                  </p>
                  {(canBlock || canDelete) && (
                    <div className="mt-1 flex gap-5 text-sm text-muted">
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="min-h-8 cursor-pointer underline-offset-4 hover:text-body hover:underline"
                        >
                          Eliminar
                        </button>
                      )}
                      {canBlock && (
                        <button
                          type="button"
                          onClick={() => handleBlock(c.author_id)}
                          className="min-h-8 cursor-pointer underline-offset-4 hover:text-body hover:underline"
                        >
                          Bloquear a {c.users.username}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
