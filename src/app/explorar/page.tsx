import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ExplorarPageProps {
  searchParams: Promise<{ country?: string; city?: string }>;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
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
      "id, user_id, image_thumb_url, created_at, users!inner(id, username, display_title, is_gold, city, country)"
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
    latest_thumb_url: string;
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
      latest_thumb_url: row.image_thumb_url,
      latest_post_at: row.created_at,
    });
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
          <div>
            <h1 className="text-base font-semibold uppercase tracking-widest">
              Explorar perfiles activos
            </h1>
            <p className="text-xs text-neutral-500">
              Ordenados cronologicamente por su ultima publicacion.
            </p>
          </div>

          <form
            action="/explorar"
            method="get"
            className="flex flex-wrap items-center gap-2 text-xs"
          >
            <input
              type="text"
              name="country"
              defaultValue={countryFilter}
              placeholder="Pais"
              className="w-28 border border-neutral-400 bg-white px-2 py-1 focus:border-neutral-900 focus:outline-none"
            />
            <input
              type="text"
              name="city"
              defaultValue={cityFilter}
              placeholder="Ciudad"
              className="w-28 border border-neutral-400 bg-white px-2 py-1 focus:border-neutral-900 focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer border border-neutral-900 bg-neutral-900 px-3 py-1 text-xs uppercase tracking-wider text-white hover:bg-neutral-800"
            >
              Filtrar
            </button>
            {(countryFilter || cityFilter) && (
              <Link
                href="/explorar"
                className="border border-neutral-400 px-2 py-1 uppercase hover:border-neutral-900"
              >
                Limpiar
              </Link>
            )}
          </form>
        </div>

        {activeProfiles.length === 0 ? (
          <p className="border border-neutral-300 bg-neutral-100 p-8 text-center text-xs text-neutral-600">
            No se encontraron perfiles activos con esos filtros.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {activeProfiles.map((p) => {
              const location = [p.city, p.country].filter(Boolean).join(", ");
              return (
                <Link
                  key={p.id}
                  href={`/${p.username}/post/${p.latest_post_id}`}
                  className="block border border-neutral-300 bg-white hover:border-neutral-900"
                >
                  <div className="aspect-square w-full overflow-hidden bg-neutral-100">
                    <img
                      src={p.latest_thumb_url}
                      alt={p.username}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="border-t border-neutral-300 p-2 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-mono font-bold">
                        /{p.username}
                      </span>
                      {p.is_gold && (
                        <span className="shrink-0 border border-neutral-900 px-1 font-mono text-[9px] uppercase">
                          GOLD
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-neutral-500">
                      {formatDate(p.latest_post_at)}
                    </div>
                    {location && (
                      <div className="mt-0.5 truncate text-[10px] text-neutral-600">
                        {location}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
