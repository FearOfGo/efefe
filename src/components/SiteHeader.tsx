import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { HeaderNav, TabBar } from "./HeaderNav";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

export async function SiteHeader() {
  const hasSupabaseEnv =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  let signedIn = false;
  let username: string | null = null;

  if (hasSupabaseEnv) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      signedIn = true;
      const { data } = await supabase
        .from("users")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();
      username = data?.username ?? null;
    }
  }

  return (
    <>
      <header className="dark-zone sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-4 lg:gap-8">
          <Logo />
          <HeaderNav username={username} />

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <form
              action="/buscar"
              method="get"
              role="search"
              className="relative hidden lg:block"
            >
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-[#c4c4c4]"
              />
              <input
                type="search"
                name="q"
                placeholder="Buscar usuario"
                aria-label="Buscar usuario"
                autoCapitalize="none"
                className="h-10 w-44 rounded-lg border-2 border-transparent bg-ink-2 pl-10 pr-3 text-[0.9375rem] text-white transition-[width,border-color] duration-300 ease-snap placeholder:text-[#c4c4c4] focus:w-60 focus:border-white focus:outline-none"
              />
            </form>
            <Link
              href="/buscar"
              aria-label="Buscar usuario"
              className="hidden h-10 w-10 items-center justify-center text-[#c4c4c4] hover:text-white md:flex lg:hidden"
            >
              <Icon name="search" />
            </Link>

            {signedIn ? (
              <>
                <Link href="/settings" className="nav-link text-[0.9375rem]">
                  Ajustes
                </Link>
                <form action="/api/auth/logout" method="post">
                  <button
                    type="submit"
                    className="nav-link cursor-pointer text-[0.9375rem]"
                  >
                    Salir
                  </button>
                </form>
                <Link href="/upload" className="btn btn-ink hidden md:inline-flex">
                  <Icon name="camera" />
                  Subir foto
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="nav-link hidden text-[0.9375rem] sm:block"
                >
                  Entrar
                </Link>
                <Link href="/register" className="btn btn-ink">
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <TabBar username={username} />
    </>
  );
}
