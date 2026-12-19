import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const hasSupabaseEnv =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  let user = null;
  let recentPosts:
    | {
        id: string;
        image_thumb_url: string;
        title: string;
        created_at: string;
        users:
          | { username: string; display_title: string }
          | { username: string; display_title: string }[];
      }[]
    | null = null;

  if (hasSupabaseEnv) {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    user = authData.user;

    const { data: postsData } = await supabase
      .from("posts")
      .select(
        "id, image_thumb_url, title, created_at, users!inner(username, display_title)"
      )
      .order("created_at", { ascending: false })
      .limit(18);
    recentPosts = postsData;
  }

  return (
    <main className="min-h-screen bg-[#0A0A0A] text-white">
      <div className="mx-auto max-w-[1040px] px-4 py-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center border border-white bg-black font-mono text-xl font-bold tracking-widest text-white">
              FF
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">
                EfeEfe
              </h1>
              <p className="text-xs uppercase tracking-widest text-neutral-400">
                Una foto al dia
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-3 text-xs uppercase tracking-wider">
            {user ? (
              <>
                <Link
                  href="/recientes"
                  className="border border-neutral-700 px-3 py-2 text-white hover:border-white"
                >
                  Recientes
                </Link>
                <Link
                  href="/upload"
                  className="border border-white bg-white px-3 py-2 font-medium text-black hover:bg-neutral-200"
                >
                  Subir foto
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="border border-neutral-700 px-3 py-2 text-white hover:border-white"
                >
                  Iniciar sesion
                </Link>
                <Link
                  href="/register"
                  className="border border-white bg-white px-3 py-2 font-medium text-black hover:bg-neutral-200"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </nav>
        </header>

        <section className="mt-8 border-b border-neutral-800 pb-8">
          <p className="max-w-2xl text-sm leading-relaxed text-neutral-300">
            Archivo fotografico diario. Sin algoritmos, sin me gusta, sin
            carruseles. Una imagen por jornada y un libro de visitas limitado a
            veinte firmas.
          </p>
        </section>

        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Ultimas publicaciones publicas
            </h2>
            <span className="font-mono text-xs text-neutral-500">
              {recentPosts?.length ?? 0} registros
            </span>
          </div>

          {!recentPosts || recentPosts.length === 0 ? (
            <div className="border border-neutral-800 p-8 text-center text-xs text-neutral-500">
              Aun no hay publicaciones registradas.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {recentPosts.map((post) => {
                const author = Array.isArray(post.users)
                  ? post.users[0]
                  : post.users;
                return (
                  <Link
                    key={post.id}
                    href={`/${author.username}/post/${post.id}`}
                    className="group block border border-neutral-800 bg-neutral-950 hover:border-white"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-neutral-900">
                      <img
                        src={post.image_thumb_url}
                        alt={post.title || author.username}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="truncate border-t border-neutral-800 px-1.5 py-1 font-mono text-[11px] text-neutral-300 group-hover:text-white">
                      /{author.username}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
