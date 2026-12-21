import Image from "next/image";
import Link from "next/link";
import { stampDate } from "@/lib/format";

interface PhotoCardProps {
  href: string;
  src: string;
  alt: string;
  createdAt: string;
  timeZone?: string | null;
  username?: string;
  isGold?: boolean;
  detail?: string;
  index?: number;
  sizes: string;
}

/** Foto cuadrada con la fecha impresa. */
export function PhotoCard({
  href,
  src,
  alt,
  createdAt,
  timeZone,
  username,
  isGold,
  detail,
  index = 0,
  sizes,
}: PhotoCardProps) {
  return (
    <Link
      href={href}
      className="rise block min-w-0"
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="shot aspect-square">
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
        <span className="stamp absolute bottom-2 right-2.5 text-lg">
          {stampDate(createdAt, timeZone)}
        </span>
      </span>
      {username && (
        <span className="mt-2 flex items-center gap-2">
          <span className="truncate font-semibold">{username}</span>
          {isGold && <span className="gold">Gold</span>}
        </span>
      )}
      {detail && (
        <span className="block truncate text-sm text-muted">{detail}</span>
      )}
    </Link>
  );
}

export function EmptyShot({
  href,
  label,
  index = 0,
}: {
  href: string;
  label: string;
  index?: number;
}) {
  return (
    <Link
      href={href}
      className="rise group block min-w-0"
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="flex aspect-square flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-line-strong p-3 text-center font-semibold transition-colors duration-200 group-hover:border-solid group-hover:border-ink group-hover:bg-ink group-hover:text-white">
        <span className="stamp text-2xl transition-transform duration-300 ease-snap group-hover:rotate-90" style={{ textShadow: "none", color: "currentColor" }}>
          +
        </span>
        {label}
      </span>
    </Link>
  );
}
