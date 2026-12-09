// block-brief: d19f4fc7a509
import { useMemo, useState } from 'react';
import type { DisplayBlockContract } from '@/lib/journey/usePublicEntry';
import { IconChevronLeft, IconChevronRight, IconLock } from '@tabler/icons-react';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const DAY_MS = 86400000;

// Returns a UTC day number, or null when the text is no date.
function parseDay(text: string | undefined): number | null {
  if (!text) return null;
  const s = text.trim();
  let y: number, m: number, d: number;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s);
  if (iso) {
    y = +iso[1]; m = +iso[2]; d = +iso[3];
  } else if (de) {
    d = +de[1]; m = +de[2]; y = +de[3];
  } else {
    return null;
  }
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

function formatDay(day: number): string {
  const dt = new Date(day * DAY_MS);
  return `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.${dt.getUTCFullYear()}`;
}

export default function FerienhausAnfragenBelegungskalender(props: DisplayBlockContract) {
  const records = props.lists['buchungen'] ?? Object.values(props.lists)[0] ?? [];

  const periods = useMemo(
    () =>
      records.map((r) => ({
        id: r.id,
        from: parseDay(r.values.anreise),
        to: parseDay(r.values.abreise),
      })),
    [records],
  );

  const today = Math.floor(Date.now() / DAY_MS);
  const todayDate = new Date(today * DAY_MS);
  const [cursor, setCursor] = useState({ y: todayDate.getUTCFullYear(), m: todayDate.getUTCMonth() });

  // Nights taken: arrival day up to the day before departure.
  const isTaken = (day: number) =>
    periods.some((p) => {
      if (p.from === null) return false;
      const last = p.to !== null && p.to > p.from ? p.to - 1 : p.from;
      return day >= p.from && day <= last;
    });

  const first = Date.UTC(cursor.y, cursor.m, 1);
  const daysInMonth = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const firstDay = Math.floor(first / DAY_MS);
  const cells: Array<number | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => firstDay + i),
  ];

  const shift = (delta: number) => {
    const t = new Date(Date.UTC(cursor.y, cursor.m + delta, 1));
    setCursor({ y: t.getUTCFullYear(), m: t.getUTCMonth() });
  };

  return (
    <section className="w-full space-y-4" aria-label="Belegungskalender">
      <div className="overflow-x-auto">
        <div className="min-w-[308px] max-w-md space-y-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Vorheriger Monat"
              className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-background"
            >
              <IconChevronLeft size={20} />
            </button>
            <div className="font-semibold" aria-live="polite">
              {MONTHS[cursor.m]} {cursor.y}
            </div>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="Nächster Monat"
              className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-background"
            >
              <IconChevronRight size={20} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (day === null) return <div key={`e${i}`} className="h-11" />;
              const taken = isTaken(day);
              const num = new Date(day * DAY_MS).getUTCDate();
              return (
                <div
                  key={day}
                  aria-label={`${formatDay(day)} ${taken ? 'belegt' : 'frei'}`}
                  className={
                    taken
                      ? 'flex h-11 min-w-11 items-center justify-center gap-0.5 rounded-md border border-border bg-muted text-sm text-muted-foreground line-through'
                      : 'flex h-11 min-w-11 items-center justify-center rounded-md border border-border bg-background text-sm'
                  }
                >
                  {taken && <IconLock size={12} aria-hidden="true" />}
                  {num}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="inline-block h-4 w-4 rounded border border-border bg-background" /> Frei
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-border bg-muted">
            <IconLock size={10} aria-hidden="true" />
          </span>
          Belegt (gesperrt)
        </span>
      </div>

      <ul className="space-y-1 text-sm" aria-label="Belegte Zeiträume">
        {records.map((r, i) => {
          const p = periods[i];
          return (
            <li key={r.id} data-block-value={JSON.stringify(r.id)} className="text-muted-foreground">
              Belegt: {p.from !== null ? formatDay(p.from) : '–'} bis {p.to !== null ? formatDay(p.to) : '–'}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
