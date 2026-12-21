"use client";

import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { stampDate } from "@/lib/format";

function CameraClock() {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tick = () => {
      const d = new Date();
      const time = [d.getHours(), d.getMinutes(), d.getSeconds()]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
      setNow(`${stampDate(d.toISOString(), tz)}  ${time}`);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="stamp min-h-[1em] whitespace-pre text-3xl lg:text-5xl">{now}</p>
  );
}

interface AuthShellProps {
  title: string;
  headline: string;
  footer: React.ReactNode;
  children: React.ReactNode;
}

export function AuthShell({ title, headline, footer, children }: AuthShellProps) {
  return (
    <main className="grid min-h-screen bg-ink lg:grid-cols-[1.1fr_1fr]">
      <div className="flash relative flex flex-col justify-between gap-8 px-5 py-6 text-white sm:px-10 lg:py-10">
        <Logo />
        <p className="display max-w-[12ch] text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[0.95]">
          {headline}
        </p>
        <CameraClock />
      </div>
      <div className="flex items-start justify-center rounded-t-2xl bg-page px-5 py-10 sm:px-10 lg:items-center lg:rounded-none">
        <div className="rise w-full max-w-md">
          <h1 className="display mb-8 text-3xl">{title}</h1>
          {children}
          <p className="mt-8 text-muted">{footer}</p>
        </div>
      </div>
    </main>
  );
}
