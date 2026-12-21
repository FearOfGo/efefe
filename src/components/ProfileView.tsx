"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toggleFavoriteAction } from "@/app/actions/social";
import { joinLocation, longDate, stampDate } from "@/lib/format";
import { hasCustomTheme } from "@/lib/types";
import type {
  CommentWithAuthor,
  FavoriteTarget,
  Post,
  UserProfile,
} from "@/lib/types";
import { Avatar } from "./Avatar";
import { GuestbookSection } from "./GuestbookSection";
import { Icon } from "./Icon";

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

type Tab = "foto" | "archivo" | "ff";

const TABS: { id: Tab; label: string }[] = [
  { id: "foto", label: "Foto" },
  { id: "archivo", label: "Archivo" },
  { id: "ff", label: "F/F" },
];

function StepLink({
  href,
  direction,
}: {
  href: string | null;
  direction: "prev" | "next";
}) {
  const content = (
    <>
      {direction === "prev" && <Icon name="left" />}
      {direction === "prev" ? "Anterior" : "Siguiente"}
      {direction === "next" && <Icon name="right" />}
    </>
  );
  const base = "flex min-h-11 items-center gap-1 font-semibold";

  return href ? (
    <Link
      href={href}
      className={`${base} text-link transition-transform duration-200 ease-snap ${
        direction === "prev" ? "hover:-translate-x-1" : "hover:translate-x-1"
      }`}
    >
      {content}
    </Link>
  ) : (
    <span className={`${base} text-muted opacity-60`} aria-disabled="true">
      {content}
    </span>
  );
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
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("foto");
  const [following, setFollowing] = useState(initialFollowing);
  const [ffLoading, setFfLoading] = useState(false);
  const [ffError, setFfError] = useState<string | null>(null);

  const profilePath = `/${profile.username}`;
  const isOwnProfile = currentUserId === profile.id;
  const prevHref = prevPostId ? `${profilePath}/post/${prevPostId}` : null;
  const nextHref = nextPostId ? `${profilePath}/post/${nextPostId}` : null;
  const location = joinLocation(profile.city, profile.region, profile.country);

  const theme =
    profile.is_gold && hasCustomTheme(profile.theme_config)
      ? profile.theme_config
      : null;
  const themeStyle = theme
    ? ({
        "--ff-bg": theme.bg,
        "--ff-box": theme.box,
        "--ff-text": theme.text,
        "--ff-link": theme.link,
      } as React.CSSProperties)
    : undefined;

  // Flechas del teclado para pasar de foto
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft" && prevHref) router.push(prevHref);
      if (e.key === "ArrowRight" && nextHref) router.push(nextHref);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prevHref, nextHref, router]);

  async function handleToggleFf() {
    if (!currentUserId || isOwnProfile) return;
    setFfLoading(true);
    setFfError(null);
    const res = await toggleFavoriteAction(profile.id, profilePath);
    if (res.ok && typeof res.following === "boolean") {
      setFollowing(res.following);
    } else if (!res.ok) {
      setFfError(res.error ?? "No se pudo actualizar tu F/F.");
    }
    setFfLoading(false);
  }

  const profileAction = isOwnProfile ? (
    <Link href="/settings" className="btn btn-line">
      Editar perfil
    </Link>
  ) : currentUserId ? (
    <button
      key={String(following)}
      type="button"
      onClick={handleToggleFf}
      disabled={ffLoading}
      aria-pressed={following}
      className={`btn ${following ? "btn-line" : "btn-ink"} ${
        following !== initialFollowing ? "pop" : ""
      }`}
    >
      <Icon name={following ? "check" : "plus"} />
      {following ? "En tus F/F" : "Agregar a F/F"}
    </button>
  ) : (
    <Link href="/login" className="btn btn-ink">
      <Icon name="plus" />
      Agregar a F/F
    </Link>
  );

  const paneClass = (id: Tab) => (tab === id ? "" : "hidden lg:block");

  return (
    <div className="ff-theme min-h-[calc(100vh-4rem)]" style={themeStyle}>
      {profile.is_gold && profile.header_banner_url && (
        <img
          src={profile.header_banner_url}
          alt=""
          className="mx-auto block h-24 w-full max-w-[1200px] object-cover sm:h-[140px]"
        />
      )}

      <div className="page-in mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:pt-8">
        <header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 lg:mb-8">
          <div className="flex min-w-0 flex-1 basis-72 items-center gap-4">
            <Avatar
              src={profile.avatar_url}
              username={profile.username}
              className="h-16 w-16 text-xl sm:h-20 sm:w-20"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="display min-w-0 break-all text-2xl sm:text-3xl">
                  {profile.username}
                </p>
                {profile.is_gold && <span className="gold">Gold</span>}
              </div>
              {profile.display_title && (
                <p className="mt-1.5 break-words">{profile.display_title}</p>
              )}
              {location && (
                <p className="mt-1 flex items-center gap-1 text-[0.9375rem] text-muted">
                  <Icon name="pin" className="h-4 w-4" />
                  {location}
                </p>
              )}
            </div>
          </div>
          <div>
            {profileAction}
            {ffError && (
              <p role="alert" className="mt-2 text-sm">
                {ffError}
              </p>
            )}
          </div>
        </header>

        <div
          role="group"
          aria-label="Secciones del perfil"
          className="relative mb-5 grid grid-cols-3 rounded-lg border-2 border-body lg:hidden"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/3 bg-body transition-transform duration-300 ease-snap"
            style={{
              transform: `translateX(${TABS.findIndex((t) => t.id === tab) * 100}%)`,
            }}
          />
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`relative min-h-11 cursor-pointer font-semibold transition-colors duration-200 ${
                tab === t.id ? "text-page" : "text-body"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="lg:grid lg:grid-cols-[132px_minmax(0,1fr)_280px] lg:items-start lg:gap-8">
          {/* Fotos recientes */}
          <aside className={paneClass("archivo")}>
            <div className="mb-3 flex items-baseline justify-between gap-2 lg:block">
              <h2 className="font-bold">Fotos recientes</h2>
              <Link href={`${profilePath}/archivo`} className="link text-sm">
                Ver archivo
              </Link>
            </div>
            {recentThumbs.length === 0 ? (
              <p className="text-muted">Sin fotos todavía.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-1 lg:gap-3">
                {recentThumbs.map((thumb, i) => {
                  const active = currentPost?.id === thumb.id;
                  return (
                    <Link
                      key={thumb.id}
                      href={`${profilePath}/post/${thumb.id}`}
                      aria-current={active ? "true" : undefined}
                      data-active={active}
                      onClick={() => setTab("foto")}
                      className="shot rise aspect-square"
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      <img
                        src={thumb.image_thumb_url}
                        alt={thumb.title || "Foto sin título"}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      <span className="stamp absolute bottom-1.5 right-2 text-base">
                        {stampDate(thumb.created_at, profile.timezone)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Foto del día */}
          <main className={`min-w-0 ${paneClass("foto")}`}>
            {!currentPost ? (
              <div className="rounded-lg bg-panel px-6 py-16 text-center">
                <p className="display text-xl">Rollo sin estrenar</p>
                <p className="mt-3 text-muted">
                  {isOwnProfile
                    ? "Todavía no publicas ninguna foto."
                    : `${profile.username} todavía no publica ninguna foto.`}
                </p>
                {isOwnProfile && (
                  <Link href="/upload" className="btn btn-ink mt-6">
                    Subir mi primera foto
                  </Link>
                )}
              </div>
            ) : (
              <>
                <figure
                  key={currentPost.id}
                  className="flash relative flex min-h-64 items-center justify-center overflow-hidden rounded-lg bg-ink"
                >
                  <img
                    src={currentPost.image_display_url}
                    alt={currentPost.title || `Foto de ${profile.username}`}
                    className="develop block max-h-[80vh] max-w-full object-contain"
                  />
                  <span className="stamp absolute bottom-3 right-4 text-3xl sm:bottom-4 sm:right-5 sm:text-4xl">
                    {stampDate(currentPost.created_at, profile.timezone)}
                  </span>
                </figure>

                <nav
                  aria-label="Pasar de foto"
                  className="mt-2 flex items-center justify-between"
                >
                  <StepLink href={prevHref} direction="prev" />
                  <StepLink href={nextHref} direction="next" />
                </nav>

                <div className="mt-4">
                  {currentPost.title && (
                    <h1 className="display break-words text-2xl leading-tight sm:text-3xl">
                      {currentPost.title}
                    </h1>
                  )}
                  <time
                    dateTime={currentPost.created_at}
                    className="mt-2 block text-[0.9375rem] text-muted"
                  >
                    {longDate(currentPost.created_at, profile.timezone)}
                  </time>
                  {currentPost.caption && (
                    <p className="mt-4 max-w-[65ch] whitespace-pre-wrap break-words text-[1.0625rem] leading-relaxed">
                      {currentPost.caption}
                    </p>
                  )}
                </div>

                <GuestbookSection
                  key={`gb-${currentPost.id}`}
                  postId={currentPost.id}
                  postOwnerId={profile.id}
                  ownerIsGold={profile.is_gold}
                  allowComments={currentPost.allow_comments}
                  commentCount={currentPost.comment_count}
                  comments={comments}
                  currentUserId={currentUserId}
                  profilePath={profilePath}
                  timeZone={profile.timezone}
                />
              </>
            )}
          </main>

          {/* Acerca de y F/F */}
          <aside className={paneClass("ff")}>
            {profile.bio && (
              <section className="mb-6 rounded-lg bg-panel p-4">
                <h2 className="font-bold">Acerca de {profile.username}</h2>
                <p className="mt-2 whitespace-pre-wrap break-words leading-relaxed">
                  {profile.bio}
                </p>
              </section>
            )}

            <h2 className="mb-3 font-bold">
              Amigos y favoritos{" "}
              <span className="font-normal text-muted">{favorites.length}</span>
            </h2>
            {favorites.length === 0 ? (
              <p className="text-muted">
                {isOwnProfile
                  ? "Aún no agregas a nadie. Busca perfiles en Explorar."
                  : "Aún no agrega a nadie."}
              </p>
            ) : (
              <ul className="space-y-1">
                {favorites.map((fav, i) => {
                  const favLocation = joinLocation(
                    fav.target.city,
                    fav.target.country
                  );
                  return (
                    <li
                      key={fav.target_id}
                      className="rise"
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      <Link
                        href={`/${fav.target.username}`}
                        className="-mx-2 flex items-center gap-3 rounded-lg p-2 transition-colors duration-200 hover:bg-line"
                      >
                        <Avatar
                          src={fav.latest_post_thumb_url || fav.target.avatar_url}
                          username={fav.target.username}
                          className="h-14 w-14"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-semibold text-link">
                              {fav.target.username}
                            </span>
                            {fav.is_top_ff && (
                              <span className="shrink-0 rounded bg-body px-1.5 py-0.5 text-xs font-bold text-page">
                                Top
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-sm text-muted">
                            {fav.latest_post_created_at
                              ? stampDate(fav.latest_post_created_at)
                              : "Sin fotos"}
                            {favLocation && `, ${favLocation}`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
