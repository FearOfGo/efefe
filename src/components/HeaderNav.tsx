"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

interface HeaderNavProps {
  username: string | null;
}

function useIsCurrent() {
  const pathname = usePathname();
  return (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined;
}

export function HeaderNav({ username }: HeaderNavProps) {
  const isCurrent = useIsCurrent();
  const links = [
    { href: "/explorar", label: "Explorar" },
    { href: "/recientes", label: "Recientes" },
    ...(username ? [{ href: `/${username}`, label: "Mi FF" }] : []),
  ];

  return (
    <nav aria-label="Principal" className="hidden items-center gap-6 md:flex">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={isCurrent(l.href)}
          className="nav-link"
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export function TabBar({ username }: HeaderNavProps) {
  const isCurrent = useIsCurrent();
  const tabs: { href: string; label: string; icon: IconName }[] = [
    { href: "/explorar", label: "Explorar", icon: "explore" },
    { href: "/recientes", label: "Recientes", icon: "clock" },
    { href: "/upload", label: "Subir", icon: "camera" },
    { href: "/buscar", label: "Buscar", icon: "search" },
    username
      ? { href: `/${username}`, label: "Mi FF", icon: "user" }
      : { href: "/login", label: "Entrar", icon: "user" },
  ];

  return (
    <nav
      aria-label="Navegación inferior"
      className="tabbar fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 bg-ink pb-[env(safe-area-inset-bottom)] text-white md:hidden"
    >
      {tabs.map((t) => {
        const current = isCurrent(t.href);
        const primary = t.href === "/upload";
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={current}
            className={`relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-transform duration-200 active:scale-90 ${
              current ? "text-white" : "text-[#a8a8a8]"
            }`}
          >
            {current && (
              <span className="pop absolute inset-x-4 top-0 h-1 rounded-b bg-white" />
            )}
            {primary ? (
              <span className="flex h-8 w-12 items-center justify-center rounded-md bg-white text-ink">
                <Icon name={t.icon} />
              </span>
            ) : (
              <Icon name={t.icon} />
            )}
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
