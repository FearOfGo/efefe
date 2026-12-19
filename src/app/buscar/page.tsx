import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface BuscarPageProps {
  searchParams: Promise<{ q?: string }>;
}

function formatDate(iso: string | null): string {
  if (!iso) return "Sin fotos";
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

export default async function BuscarPage({ searchParams }: BuscarPageProps) {
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();

  let results: {
    id: string;
    username: string;
    display_title: string;
    avatar_url: string | null;
    is_gold: boolean;
    city: string | null;
    country: string | null;
    last_post_at: string | null;
  }[] = [];

  if (query.length > 0) {
    const supabase = await createClient();
    const { data: users } = await supabase
      .from("users")
      .select("id, username, display_title, avatar_url, is_gold, city, country")
      .ilike("username", `%${query}%`)
      .limit(40);

    const matchedUsers = users ?? [];
    const userIds = matchedUsers.map((u) => u.id);
    const lastPostMap = new Map<string, string>();

    if (userIds.length > 0) {
      const { data: posts } = await supabase
        .from("posts")
        .select("user_id, created_at")
        .in("user_id", userIds)
        .order("created_at", { ascending: false });

      for (const p of posts ?? []) {
        if (!lastPostMap.has(p.user_id)) {
          lastPostMap.set(p.user_id, p.created_at);
        }
      }
    }

    results = matchedUsers
      .map((u) => ({
        ...u,
        last_post_at: lastPostMap.get(u.id) ?? null,
      }))
      .sort((a, b) => {
        if (a.username === query) return -1;
        if (b.username === query) return 1;
        return a.username.localeCompare(b.username);
      });
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[960px] px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-300 pb-3">
          <h1 className="text-base font-semibold uppercase tracking-widest">
            Buscar usuarios
          </h1>
          <form action="/buscar" method="get" className="flex items-center">
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="nombre de usuario"
              className="w-48 border border-neutral-400 bg-white px-2.5 py-1.5 font-mono text-xs lowercase focus:border-neutral-900 focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer border border-l-0 border-neutral-900 bg-neutral-900 px-3 py-1.5 text-xs uppercase tracking-wider text-white hover:bg-neutral-800"
            >
              Buscar
            </button>
          </form>
        </div>

        {!query ? (
          <p className="border border-neutral-300 bg-neutral-100 p-6 text-center text-xs text-neutral-600">
            Ingresa un nombre de usuario para buscar coincidencias exactas o
            parciales.
          </p>
        ) : results.length === 0 ? (
          <p className="border border-neutral-300 bg-neutral-100 p-6 text-center text-xs text-neutral-600">
            No se encontraron usuarios para &quot;{query}&quot;.
          </p>
        ) : (
          <div className="divide-y divide-neutral-300 border border-neutral-300">
            {results.map((u) => {
              const location = [u.city, u.country].filter(Boolean).join(", ");
              return (
                <Link
                  key={u.id}
                  href={`/${u.username}`}
                  className="flex items-center justify-between gap-4 bg-white p-3 hover:bg-neutral-100"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-12 w-12 shrink-0 border border-neutral-400 bg-neutral-200">
                      {u.avatar_url ? (
                        <img
                          src={u.avatar_url}
                          alt={u.username}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono text-xs font-bold text-neutral-600">
                          FF
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-mono text-sm font-bold text-neutral-900">
                          /{u.username}
                        </span>
                        {u.is_gold && (
                          <span className="border border-neutral-900 px-1 font-mono text-[10px] uppercase">
                            GOLD
                          </span>
                        )}
                      </div>
                      {location && (
                        <p className="truncate text-xs text-neutral-600">
                          {location}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono text-[11px] text-neutral-600">
                    <div className="uppercase text-neutral-400">Ultima foto</div>
                    <div>{formatDate(u.last_post_at)}</div>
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
