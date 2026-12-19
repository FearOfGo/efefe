import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let username: string | null = null;
  if (user) {
    const { data } = await supabase
      .from("users")
      .select("username")
      .eq("id", user.id)
      .maybeSingle();
    username = data?.username ?? null;
  }

  return (
    <header className="w-full border-b border-neutral-300 bg-white text-neutral-900">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="inline-flex h-7 w-7 items-center justify-center border border-neutral-900 bg-neutral-900 font-mono text-xs font-bold tracking-wider text-white"
          >
            FF
          </Link>
          <nav className="flex items-center gap-4 text-xs uppercase tracking-wider">
            <Link href="/explorar" className="hover:underline">
              Explorar
            </Link>
            <Link href="/recientes" className="hover:underline">
              Recientes
            </Link>
            <Link href="/upload" className="hover:underline">
              Subir
            </Link>
            {username && (
              <Link href={`/${username}`} className="hover:underline">
                Mi FF
              </Link>
            )}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wider">
          <form action="/buscar" method="get" className="flex items-center">
            <input
              type="text"
              name="q"
              placeholder="usuario"
              aria-label="Buscar usuario"
              className="w-28 border border-neutral-400 bg-white px-2 py-1 font-mono text-xs lowercase text-neutral-900 focus:border-neutral-900 focus:outline-none sm:w-36"
            />
            <button
              type="submit"
              className="cursor-pointer border border-l-0 border-neutral-900 bg-neutral-900 px-2.5 py-1 text-xs uppercase tracking-wider text-white hover:bg-neutral-800"
            >
              Buscar
            </button>
          </form>

          {user ? (
            <>
              <Link href="/settings" className="hover:underline">
                Ajustes
              </Link>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  className="cursor-pointer border border-neutral-900 px-2.5 py-1 text-xs uppercase hover:bg-neutral-900 hover:text-white"
                >
                  Salir
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:underline">
                Entrar
              </Link>
              <Link
                href="/register"
                className="border border-neutral-900 bg-neutral-900 px-2.5 py-1 text-white hover:bg-neutral-800"
              >
                Registro
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
