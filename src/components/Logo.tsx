import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="EfeEfe, ir a la portada"
      className="group flex items-center gap-2.5 text-white"
    >
      <span className="display flex h-10 items-center rounded-md bg-white px-2 text-lg text-ink transition-transform duration-300 ease-snap group-hover:-rotate-6">
        F/F
      </span>
      <span className="display text-xl">EfeEfe</span>
    </Link>
  );
}
