import Link from "next/link";
import { monthName } from "@/lib/format";

interface MonthCalendarProps {
  year: number;
  month: number;
  posts: { day: number; href: string }[];
}

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

/** Calendario del mes: los días con foto quedan marcados y enlazan a ella. */
export function MonthCalendar({ year, month, posts }: MonthCalendarProps) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;

  const byDay = new Map<number, string>();
  for (const p of posts) if (!byDay.has(p.day)) byDay.set(p.day, p.href);

  return (
    <div className="mt-4">
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {WEEKDAYS.map((d, i) => (
          <span key={i} aria-hidden="true" className="pb-1 text-muted">
            {d}
          </span>
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const href = byDay.get(day);
          const style = {
            gridColumnStart: day === 1 ? firstWeekday + 1 : undefined,
            "--i": i,
          } as React.CSSProperties;
          return href ? (
            <Link
              key={day}
              href={href}
              aria-label={`Foto del ${day} de ${monthName(month).toLowerCase()}`}
              className="slot flex aspect-square items-center justify-center rounded bg-body font-bold text-page transition-colors hover:bg-line-strong"
              style={style}
            >
              {day}
            </Link>
          ) : (
            <span
              key={day}
              className="flex aspect-square items-center justify-center text-muted"
              style={style}
            >
              {day}
            </span>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-muted">
        {byDay.size} de {daysInMonth} días con foto
      </p>
    </div>
  );
}
