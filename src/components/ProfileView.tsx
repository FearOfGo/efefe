"use client";

import { useState } from "react";
import Link from "next/link";
import { toggleFavoriteAction } from "@/app/actions/social";
import { GuestbookSection } from "./GuestbookSection";
import type {
  CommentWithAuthor,
  FavoriteTarget,
  Post,
  UserProfile,
} from "@/lib/types";

interface ProfileViewProps {
  profile: UserProfile;
  currentPost: Post | null;
  prevPostId: string | null;
  nextPostId: string | null;
  recentThumbs: Pick<Post, "id" | "image_thumb_url" | "title" | "created_at">[];
  comments: CommentWithAuthor[];
  favorites: FavoriteTarget[];
  isFollowing: boolean;
  currentUserId: string | null;
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "--/--/--";
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

export function ProfileView({
  profile,
  currentPost,
  prevPostId,
  nextPostId,
  recentThumbs,
  comments,
  favorites,
  isFollowing: initialFollowing,
  currentUserId,
}: ProfileViewProps) {
  const [mobileTab, setMobileTab] = useState<"foto" | "archivo" | "ff">("foto");
  const [following, setFollowing] = useState(initialFollowing);
  const [ffLoading, setFfLoading] = useState(false);

  const profilePath = `/${profile.username}`;
  const isOwnProfile = currentUserId === profile.id;

  const theme = profile.is_gold
    ? profile.theme_config
    : { bg: "#ffffff", box: "#f4f4f4", text: "#111111", link: "#0066cc" };

  const locationLine = [profile.city, profile.region, profile.country]
    .filter(Boolean)
    .join(", ");

  async function handleToggleFf() {
    if (!currentUserId || isOwnProfile) return;
    setFfLoading(true);
    const res = await toggleFavoriteAction(profile.id, profilePath);
    if (res.ok && typeof res.following === "boolean") {
      setFollowing(res.following);
    }
    setFfLoading(false);
  }

  const formattedDate = currentPost
    ? new Date(currentPost.created_at).toLocaleString("es-CL", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const sequentialNav = currentPost ? (
    <div className="flex items-center justify-between border border-neutral-300 px-3 py-1.5 font-mono text-xs">
      {prevPostId ? (
        <Link
          href={`/${profile.username}/post/${prevPostId}`}
          className="hover:underline"
          style={{ color: "var(--ff-link)" }}
        >
          &lt; Anterior
        </Link>
      ) : (
        <span className="text-neutral-400">&lt; Anterior</span>
      )}

      <time className="text-[11px]">{formattedDate}</time>

      {nextPostId ? (
        <Link
          href={`/${profile.username}/post/${nextPostId}`}
          className="hover:underline"
          style={{ color: "var(--ff-link)" }}
        >
          Siguiente &gt;
        </Link>
      ) : (
        <span className="text-neutral-400">Siguiente &gt;</span>
      )}
    </div>
  ) : null;

  const centerContent = (
    <div>
      {!currentPost ? (
        <div
          className="border border-neutral-300 p-8 text-center text-xs"
          style={{ backgroundColor: "var(--ff-box)" }}
        >
          Este usuario aun no ha publicado ninguna foto.
        </div>
      ) : (
        <>
          {sequentialNav}

          <div className="my-3 border border-neutral-300 bg-black">
            <img
              src={currentPost.image_display_url}
              alt={currentPost.title || profile.username}
              className="mx-auto block max-h-[80vh] w-auto max-w-full object-contain"
            />
          </div>

          {sequentialNav}

          <div
            className="mt-4 border border-neutral-300 p-4"
            style={{ backgroundColor: "var(--ff-box)" }}
          >
            {currentPost.title && (
              <h1 className="mb-2 text-base font-semibold">
                {currentPost.title}
              </h1>
            )}
            {currentPost.caption && (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                {currentPost.caption}
              </p>
            )}
          </div>

          <GuestbookSection
            postId={currentPost.id}
            postOwnerId={profile.id}
            ownerIsGold={profile.is_gold}
            allowComments={currentPost.allow_comments}
            commentCount={currentPost.comment_count}
            comments={comments}
            currentUserId={currentUserId}
            profilePath={profilePath}
          />
        </>
      )}
    </div>
  );

  const archiveList = (
    <div
      className="border border-neutral-300 p-3"
      style={{ backgroundColor: "var(--ff-box)" }}
    >
      <div className="mb-2 flex items-center justify-between border-b border-neutral-300 pb-1.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider">
          Fotos Recientes
        </h2>
        <Link
          href={`/${profile.username}/archivo`}
          className="text-[11px] underline"
          style={{ color: "var(--ff-link)" }}
        >
          Ver todo
        </Link>
      </div>
      {recentThumbs.length === 0 ? (
        <p className="text-xs text-neutral-500">Sin fotos.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          {recentThumbs.map((thumb) => {
            const isActive = currentPost?.id === thumb.id;
            return (
              <Link
                key={thumb.id}
                href={`/${profile.username}/post/${thumb.id}`}
                className={`block bg-white p-0.5 ${
                  isActive
                    ? "border-2 border-neutral-900"
                    : "border border-neutral-300 hover:border-neutral-900"
                }`}
              >
                <img
                  src={thumb.image_thumb_url}
                  alt={thumb.title || "Miniatura"}
                  className="aspect-square w-full object-cover"
                  loading="lazy"
                />
                <div
                  className={`py-1 text-center font-mono text-[10px] ${
                    isActive
                      ? "bg-neutral-900 font-semibold text-white"
                      : "text-neutral-600"
                  }`}
                >
                  {formatShortDate(thumb.created_at)}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );

  const profileSidebar = (
    <div
      id="acerca-de"
      className="border border-neutral-300 p-3"
      style={{ backgroundColor: "var(--ff-box)" }}
    >
      <div className="mb-3 flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 border border-neutral-400 bg-neutral-200">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.username}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono text-xs font-bold text-neutral-600">
              FF
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-mono text-sm font-bold">
              {profile.username}
            </span>
            {profile.is_gold && (
              <span className="border border-neutral-900 px-1 font-mono text-[10px] uppercase">
                GOLD
              </span>
            )}
          </div>
          {profile.display_title && (
            <p className="truncate text-xs text-neutral-600">
              {profile.display_title}
            </p>
          )}
        </div>
      </div>

      {profile.bio && (
        <p className="mb-3 whitespace-pre-wrap break-words border-t border-neutral-300 pt-2 text-xs leading-relaxed">
          {profile.bio}
        </p>
      )}

      {currentUserId && !isOwnProfile && (
        <button
          type="button"
          onClick={handleToggleFf}
          disabled={ffLoading}
          className="mb-4 w-full cursor-pointer border border-neutral-900 bg-white py-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-900 hover:bg-neutral-900 hover:text-white disabled:opacity-50"
        >
          {following ? "Quitar de F/F" : "Agregar a F/F"}
        </button>
      )}

      <div className="border-t border-neutral-300 pt-2">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider">
          Amigos / Favoritos ({favorites.length})
        </h3>
        {favorites.length === 0 ? (
          <p className="text-xs text-neutral-500">Sin contactos F/F.</p>
        ) : (
          <div className="space-y-2">
            {favorites.map((fav) => {
              const favThumb =
                fav.latest_post_thumb_url || fav.target.avatar_url || null;
              const favLocation = [fav.target.city, fav.target.country]
                .filter(Boolean)
                .join(", ");

              return (
                <Link
                  key={fav.target_id}
                  href={`/${fav.target.username}`}
                  className="flex items-start gap-2 border border-neutral-300 bg-white p-1.5 hover:border-neutral-900"
                >
                  <div className="h-12 w-12 shrink-0 border border-neutral-300 bg-neutral-200">
                    {favThumb ? (
                      <img
                        src={favThumb}
                        alt={fav.target.username}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-neutral-600">
                        {fav.target.username.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-[11px] leading-tight">
                    <div className="flex items-center gap-1">
                      <span
                        className="truncate font-mono font-bold"
                        style={{ color: "var(--ff-link)" }}
                      >
                        {fav.target.username}
                      </span>
                      {fav.is_top_ff && (
                        <span className="shrink-0 border border-neutral-900 px-1 font-mono text-[8px] uppercase">
                          TOP
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-neutral-500">
                      {fav.latest_post_created_at
                        ? formatShortDate(fav.latest_post_created_at)
                        : "Sin fotos"}
                    </div>
                    {favLocation && (
                      <div className="mt-0.5 truncate text-[10px] text-neutral-600">
                        {favLocation}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      style={
        {
          "--ff-bg": theme.bg,
          "--ff-box": theme.box,
          "--ff-text": theme.text,
          "--ff-link": theme.link,
          backgroundColor: theme.bg,
          color: theme.text,
        } as React.CSSProperties
      }
      className="min-h-screen"
    >
      <div className="mx-auto max-w-[1180px] px-4 py-4">
        {/* Gold Header Banner */}
        {profile.is_gold && profile.header_banner_url && (
          <div className="mx-auto mb-3 max-w-[1140px] border border-neutral-300 bg-black">
            <img
              src={profile.header_banner_url}
              alt={`Banner de ${profile.username}`}
              className="block h-[120px] w-full object-cover"
            />
          </div>
        )}

        {/* Classic centered profile sub-bar */}
        <div
          className="mb-4 border border-neutral-300 px-3 py-2 text-center text-xs"
          style={{ backgroundColor: "var(--ff-box)" }}
        >
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <a
              href="#acerca-de"
              className="hover:underline"
              style={{ color: "var(--ff-link)" }}
            >
              Acerca de {profile.username}
            </a>
            <span className="text-neutral-400">|</span>
            {currentUserId && !isOwnProfile ? (
              <button
                type="button"
                onClick={handleToggleFf}
                disabled={ffLoading}
                className="cursor-pointer hover:underline disabled:opacity-50"
                style={{ color: "var(--ff-link)" }}
              >
                {following ? "Quitar de F/F" : "Agregar a F/F"}
              </button>
            ) : (
              <Link
                href={`/${profile.username}`}
                className="hover:underline"
                style={{ color: "var(--ff-link)" }}
              >
                Agregar a F/F
              </Link>
            )}
            <span className="text-neutral-400">|</span>
            <Link
              href={`/${profile.username}/archivo`}
              className="hover:underline"
              style={{ color: "var(--ff-link)" }}
            >
              Archivo historico
            </Link>
          </div>

          {locationLine && (
            <p className="mt-1 text-[11px] text-neutral-600">{locationLine}</p>
          )}
        </div>

        {/* Mobile compact tabs (< 1024px) */}
        <div className="mb-4 lg:hidden">
          <div className="grid grid-cols-3 border border-neutral-300 text-xs uppercase tracking-wider">
            <button
              type="button"
              onClick={() => setMobileTab("foto")}
              className={`cursor-pointer py-2 ${
                mobileTab === "foto"
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-900"
              }`}
            >
              Foto del Dia
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("archivo")}
              className={`cursor-pointer border-x border-neutral-300 py-2 ${
                mobileTab === "archivo"
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-900"
              }`}
            >
              Archivo
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("ff")}
              className={`cursor-pointer py-2 ${
                mobileTab === "ff"
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-900"
              }`}
            >
              F/F
            </button>
          </div>
        </div>

        {/* Mobile tab content */}
        <div className="lg:hidden">
          {mobileTab === "foto" && centerContent}
          {mobileTab === "archivo" && archiveList}
          {mobileTab === "ff" && profileSidebar}
        </div>

        {/* Desktop 3-column asymmetric layout (>= 1024px) */}
        <div className="hidden lg:grid lg:grid-cols-[220px_minmax(0,680px)_240px] lg:justify-between lg:gap-5">
          <aside>{archiveList}</aside>
          <main>{centerContent}</main>
          <aside>{profileSidebar}</aside>
        </div>
      </div>
    </div>
  );
}
