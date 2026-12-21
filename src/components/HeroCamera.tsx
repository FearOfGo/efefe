"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface HeroShot {
  id: string;
  src: string;
  alt: string;
  username: string;
  stamp: string;
}

function Brackets({ locking }: { locking: boolean }) {
  const corner = "absolute h-7 w-7 border-white";
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-[16%] z-[2] drop-shadow-[0_0_2px_#0a0a0a]"
      style={{
        animation: locking ? "focus-lock 0.18s ease-out" : undefined,
        transition: "transform 0.18s",
        transform: locking ? "scale(0.9)" : undefined,
      }}
    >
      <span className={`${corner} left-0 top-0 border-l-[3px] border-t-[3px]`} />
      <span className={`${corner} right-0 top-0 border-r-[3px] border-t-[3px]`} />
      <span className={`${corner} bottom-0 left-0 border-b-[3px] border-l-[3px]`} />
      <span className={`${corner} bottom-0 right-0 border-b-[3px] border-r-[3px]`} />
    </span>
  );
}

/** Cámara de la portada: cada disparo muestra otra foto reciente. */
export function HeroCamera({ shots }: { shots: HeroShot[] }) {
  const [index, setIndex] = useState(0);
  const [taken, setTaken] = useState(0);
  const [locking, setLocking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shot = shots[index];
  const nextSrc = shots[(index + 1) % Math.max(shots.length, 1)]?.src;

  useEffect(() => {
    if (nextSrc) new window.Image().src = nextSrc;
  }, [nextSrc]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  function shoot() {
    if (locking) return;
    setLocking(true);
    timer.current = setTimeout(() => {
      setLocking(false);
      setTaken((n) => n + 1);
      if (shots.length > 1) setIndex((i) => (i + 1) % shots.length);
    }, 180);
  }

  return (
    <div className="rise rounded-2xl bg-white p-3 text-ink sm:p-4">
      <div
        key={taken}
        className="flash relative aspect-[4/3] overflow-hidden rounded-lg bg-ink-2 text-white"
      >
        {shot ? (
          <img
            src={shot.src}
            alt={shot.alt}
            className="develop h-full w-full object-cover"
          />
        ) : (
          <p className="flex h-full items-center justify-center px-10 text-center text-[#c4c4c4]">
            Todavía no hay fotos. La primera puede ser tuya.
          </p>
        )}
        <Brackets locking={locking} />
        {shot && (
          <span className="stamp absolute bottom-3 right-4 z-[3] text-3xl sm:text-4xl">
            {shot.stamp}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 px-1 pt-3 sm:pt-4">
        <p className="min-w-0 text-[0.9375rem]" aria-live="polite">
          {shot && (
            <>
              <span className="block text-sm text-[#525252]">
                Foto {index + 1} de {shots.length}
              </span>
              <Link
                href={`/${shot.username}/post/${shot.id}`}
                className="block truncate text-lg font-semibold underline decoration-2 underline-offset-4"
              >
                {shot.username}
              </Link>
            </>
          )}
        </p>
        {shot && (
          <button
            type="button"
            onClick={shoot}
            className="group flex shrink-0 cursor-pointer items-center gap-3 rounded-full font-semibold"
          >
            {shots.length > 1 ? "Ver otra" : "Disparar"}
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-ink transition-transform duration-150 group-active:scale-90">
              <span className="h-9 w-9 rounded-full bg-ink transition-transform duration-200 ease-snap group-hover:scale-110" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
