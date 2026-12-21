const DEFAULT_TZ = "America/Santiago";

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: string;
  minute: string;
}

/**
 * Descompone la fecha en una zona horaria fija. Se arma el texto a mano para que
 * servidor y navegador produzcan exactamente lo mismo.
 */
export function dateParts(iso: string, timeZone?: string | null): DateParts {
  const read = (tz: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(iso));

  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = read(timeZone || DEFAULT_TZ);
  } catch {
    parts = read(DEFAULT_TZ);
  }

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: get("hour"),
    minute: get("minute"),
  };
}

/** Fecha de cámara digital: 19 12 '26 */
export function stampDate(iso: string, timeZone?: string | null): string {
  const p = dateParts(iso, timeZone);
  return `${String(p.day).padStart(2, "0")} ${String(p.month).padStart(
    2,
    "0"
  )} '${String(p.year).slice(-2)}`;
}

/** 19 de diciembre de 2026, 18:22 */
export function longDate(iso: string, timeZone?: string | null): string {
  const p = dateParts(iso, timeZone);
  return `${p.day} de ${MONTHS[p.month - 1]} de ${p.year}, ${p.hour}:${p.minute}`;
}

/** 19 dic, 18:22 */
export function shortDate(iso: string, timeZone?: string | null): string {
  const p = dateParts(iso, timeZone);
  return `${p.day} ${MONTHS[p.month - 1].slice(0, 3)}, ${p.hour}:${p.minute}`;
}

export function monthName(month: number): string {
  const name = MONTHS[month - 1];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function joinLocation(
  ...parts: (string | null | undefined)[]
): string {
  return parts.filter(Boolean).join(", ");
}
