import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/Icon";
import { EmptyState, PageHead } from "@/components/PageHead";
import { SiteHeader } from "@/components/SiteHeader";
import { joinLocation, stampDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface BuscarPageProps {
  searchParams: Promise<{ q?: string }>;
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
      <main className="page-in mx-auto max-w-[760px] px-4 py-8 sm:py-12">
        <PageHead title="Buscar" />
        <form action="/buscar" method="get" role="search" className="mb-8 flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Nombre de usuario"
            aria-label="Nombre de usuario"
            autoCapitalize="none"
            autoFocus={!query}
            className="field min-h-12 text-lg"
          />
          <button type="submit" className="btn btn-ink">
            <Icon name="search" />
            Buscar
          </button>
        </form>

        {!query ? (
          <p className="text-muted">
            Escribe el nombre completo o solo una parte. También puedes{" "}
            <Link href="/explorar" className="link">
              explorar perfiles
            </Link>
            .
          </p>
        ) : results.length === 0 ? (
          <EmptyState title="Sin resultados">
            Nadie usa un nombre que contenga &quot;{query}&quot;. Prueba con menos
            letras.
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-muted">
              {results.length}{" "}
              {results.length === 1 ? "perfil encontrado" : "perfiles encontrados"}
            </p>
            <ul className="divide-y divide-line border-y border-line">
              {results.map((u, i) => {
                const location = joinLocation(u.city, u.country);
                return (
                  <li
                    key={u.id}
                    className="rise"
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <Link
                      href={`/${u.username}`}
                      className="group flex items-center gap-4 py-4 transition-[padding,background-color] duration-300 ease-snap hover:bg-panel hover:pl-4"
                    >
                      <Avatar
                        src={u.avatar_url}
                        username={u.username}
                        className="h-14 w-14"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-lg font-semibold">
                            {u.username}
                          </span>
                          {u.is_gold && <span className="gold">Gold</span>}
                        </span>
                        <span className="block truncate text-[0.9375rem] text-muted">
                          {[u.display_title, location].filter(Boolean).join(", ")}
                        </span>
                      </span>
                      <span className="shrink-0 pr-2 text-right text-sm text-muted">
                        {u.last_post_at ? (
                          <>
                            Última foto
                            <span className="block font-stamp text-xl leading-none text-body">
                              {stampDate(u.last_post_at)}
                            </span>
                          </>
                        ) : (
                          "Sin fotos"
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
