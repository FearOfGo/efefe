import Link from "next/link";
import { EmptyState, PageHead } from "@/components/PageHead";
import { PhotoCard } from "@/components/PhotoCard";
import { SiteHeader } from "@/components/SiteHeader";
import { joinLocation } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ExplorarPageProps {
  searchParams: Promise<{ country?: string; city?: string }>;
}

export default async function ExplorarPage({
  searchParams,
}: ExplorarPageProps) {
  const { country, city } = await searchParams;
  const countryFilter = (country ?? "").trim();
  const cityFilter = (city ?? "").trim();

  const supabase = await createClient();

  const { data: recentPosts } = await supabase
    .from("posts")
    .select(
      "id, user_id, image_display_url, created_at, users!inner(id, username, display_title, is_gold, city, country, timezone)"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const seen = new Set<string>();
  const activeProfiles: {
    id: string;
    username: string;
    is_gold: boolean;
    city: string | null;
    country: string | null;
    latest_post_id: string;
    latest_image_url: string;
    timezone: string | null;
    latest_post_at: string;
  }[] = [];

  for (const row of recentPosts ?? []) {
    const u = Array.isArray(row.users) ? row.users[0] : row.users;
    if (!u || seen.has(u.id)) continue;

    if (
      countryFilter &&
      !(u.country ?? "").toLowerCase().includes(countryFilter.toLowerCase())
    ) {
      continue;
    }
    if (
      cityFilter &&
      !(u.city ?? "").toLowerCase().includes(cityFilter.toLowerCase())
    ) {
      continue;
    }

    seen.add(u.id);
    activeProfiles.push({
      id: u.id,
      username: u.username,
      is_gold: Boolean(u.is_gold),
      city: u.city ?? null,
      country: u.country ?? null,
      latest_post_id: row.id,
      latest_image_url: row.image_display_url,
      timezone: u.timezone ?? null,
      latest_post_at: row.created_at,
    });
  }

  const hasFilters = Boolean(countryFilter || cityFilter);

  return (
    <>
      <SiteHeader />
      <main className="page-in mx-auto max-w-[1200px] px-4 py-8 sm:py-12">
        <PageHead
          title="Explorar"
          action={
            <form
              action="/explorar"
              method="get"
              className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto"
            >
              <input
                type="text"
                name="country"
                defaultValue={countryFilter}
                placeholder="País"
                aria-label="Filtrar por país"
                className="field sm:w-36"
              />
              <input
                type="text"
                name="city"
                defaultValue={cityFilter}
                placeholder="Ciudad"
                aria-label="Filtrar por ciudad"
                className="field sm:w-36"
              />
              <button
                type="submit"
                className={`btn btn-ink ${hasFilters ? "" : "col-span-2"}`}
              >
                Filtrar
              </button>
              {hasFilters && (
                <Link href="/explorar" className="btn btn-line">
                  Limpiar
                </Link>
              )}
            </form>
          }
        >
          La última foto de cada perfil, de la más nueva a la más antigua.
        </PageHead>

        {activeProfiles.length === 0 ? (
          <EmptyState
            title={hasFilters ? "Nadie por ahí" : "Todavía no hay fotos"}
            action={
              hasFilters ? (
                <Link href="/explorar" className="btn btn-line">
                  Ver todos los perfiles
                </Link>
              ) : (
                <Link href="/upload" className="btn btn-ink">
                  Subir la primera
                </Link>
              )
            }
          >
            {hasFilters
              ? "Ningún perfil con fotos coincide con ese país o ciudad."
              : "Cuando alguien publique, su foto aparecerá aquí."}
          </EmptyState>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
            {activeProfiles.map((p, i) => (
              <PhotoCard
                key={p.id}
                href={`/${p.username}/post/${p.latest_post_id}`}
                src={p.latest_image_url}
                alt={`Última foto de ${p.username}`}
                createdAt={p.latest_post_at}
                timeZone={p.timezone}
                username={p.username}
                isGold={p.is_gold}
                detail={joinLocation(p.city, p.country)}
                index={i}
                sizes="(min-width: 1024px) 285px, (min-width: 640px) 33vw, 50vw"
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
