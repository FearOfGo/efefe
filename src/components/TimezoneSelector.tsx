"use client";

import { useEffect, useState } from "react";

const FALLBACK_TIMEZONES = [
  "America/Santiago",
  "America/Argentina/Buenos_Aires",
  "America/Bogota",
  "America/Lima",
  "America/Mexico_City",
  "America/New_York",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/Madrid",
  "Europe/London",
  "UTC",
];

function getUtcOffsetLabel(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date());
    const offsetPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    if (offsetPart === "GMT" || offsetPart === "UTC") return "UTC+00:00";
    const match = offsetPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (!match) return offsetPart.replace("GMT", "UTC");
    const sign = match[1];
    const hours = match[2].padStart(2, "0");
    const mins = (match[3] ?? "00").padStart(2, "0");
    return `UTC${sign}${hours}:${mins}`;
  } catch {
    return "UTC";
  }
}

function getLiveClockAndReset(tz: string): {
  localTime: string;
  untilReset: string;
} {
  try {
    const now = new Date();
    const localTime = new Intl.DateTimeFormat("es-CL", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(now);

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const s = Number(parts.find((p) => p.type === "second")?.value ?? 0);

    const elapsedSeconds = h * 3600 + m * 60 + s;
    const remainingSeconds = Math.max(0, 86400 - elapsedSeconds);
    const rh = Math.floor(remainingSeconds / 3600);
    const rm = Math.floor((remainingSeconds % 3600) / 60);
    const rs = remainingSeconds % 60;

    const untilReset = `${String(rh).padStart(2, "0")}:${String(rm).padStart(
      2,
      "0"
    )}:${String(rs).padStart(2, "0")}`;

    return { localTime, untilReset };
  } catch {
    return { localTime: "--:--:--", untilReset: "--:--:--" };
  }
}

interface TimezoneSelectorProps {
  defaultValue: string;
}

interface TimezoneOption {
  value: string;
  label: string;
}

export function TimezoneSelector({ defaultValue }: TimezoneSelectorProps) {
  const initialTz = defaultValue || "America/Santiago";
  const [selectedTz, setSelectedTz] = useState(initialTz);
  const [options, setOptions] = useState<TimezoneOption[]>([
    { value: initialTz, label: initialTz },
  ]);
  const [clock, setClock] = useState<{ localTime: string; untilReset: string }>({
    localTime: "--:--:--",
    untilReset: "--:--:--",
  });

  useEffect(() => {
    let zones: string[] = FALLBACK_TIMEZONES;
    if (
      typeof Intl !== "undefined" &&
      typeof Intl.supportedValuesOf === "function"
    ) {
      try {
        const supported = Intl.supportedValuesOf("timeZone");
        if (supported.length > 0) zones = supported;
      } catch {
        zones = FALLBACK_TIMEZONES;
      }
    }

    const list = zones.map((tz) => ({
      value: tz,
      label: `(${getUtcOffsetLabel(tz)}) ${tz}`,
    }));

    if (!zones.includes(initialTz)) {
      list.unshift({
        value: initialTz,
        label: `(${getUtcOffsetLabel(initialTz)}) ${initialTz}`,
      });
    }

    setOptions(list);
  }, [initialTz]);

  useEffect(() => {
    setClock(getLiveClockAndReset(selectedTz));
    const timer = setInterval(() => {
      setClock(getLiveClockAndReset(selectedTz));
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedTz]);

  return (
    <div>
      <label
        htmlFor="timezone"
        className="label"
      >
        Zona horaria
      </label>
      <select
        id="timezone"
        name="timezone"
        value={selectedTz}
        onChange={(e) => setSelectedTz(e.target.value)}
        className="field cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <span>
          Hora local:{" "}
          <span className="font-stamp text-lg leading-none text-body">
            {clock.localTime}
          </span>
        </span>
        <span>
          Próximo cupo en{" "}
          <span className="font-stamp text-lg leading-none text-body">
            {clock.untilReset}
          </span>
        </span>
      </p>
    </div>
  );
}
