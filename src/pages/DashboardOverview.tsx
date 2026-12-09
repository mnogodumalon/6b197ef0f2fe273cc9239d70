import { useMemo } from 'react';
import { format, parseISO, addDays, differenceInCalendarDays } from 'date-fns';
import { IconCalendarPlus, IconInbox, IconPlaneArrival, IconHome } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedBuchungen } from '@/types/enriched';
import { lookupKey, formatDate, formatCurrency } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import {
  ResourceTimeline,
  type ResourceEvent,
  type ResourceGroup,
  type ResourceTone,
} from '@/components/widgets/ResourceTimeline';
import { FerienhausAnfragenQr } from '@/components/widgets/JoinQr';

const DAY = 'yyyy-MM-dd';
const HORIZON = 30;

// Analyse: Zeit × Ressource (Haus) → ResourceTimeline (Wochen-/Monatsbelegung je Haus) als Hero;
// Aside: offene Anfragen (nach Anreise sortiert) und kommende Anreisen; Häuser-Karte mit Link/QR.
export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { ferienhaeuser } = data;
  const crud = useEntityCrud(data);
  const buchungen: EnrichedBuchungen[] = crud.enriched.buchungen;
  const clock = useClock();
  const today = format(clock, DAY);
  const horizon = format(addDays(clock, HORIZON), DAY);

  // Stornierte und abgelehnte Buchungen blockieren nichts.
  const active = useMemo(
    () => buchungen.filter(b => { const s = lookupKey(b.fields.status); return s === 'angefragt' || s === 'bestaetigt'; }),
    [buchungen],
  );
  const guest = (b: EnrichedBuchungen) =>
    [b.fields.gast_vorname, b.fields.gast_nachname].filter(Boolean).join(' ') || tx('Gast');
  const stay = (b: EnrichedBuchungen) =>
    `${formatDate(b.fields.anreise)} – ${formatDate(b.fields.abreise)}`;

  const requests = useMemo(
    () => active
      .filter(b => lookupKey(b.fields.status) === 'angefragt')
      .sort((a, b) => (a.fields.anreise ?? '').localeCompare(b.fields.anreise ?? '')),
    [active],
  );
  const arrivals = useMemo(
    () => active
      .filter(b => lookupKey(b.fields.status) === 'bestaetigt' && !!b.fields.anreise && b.fields.anreise >= today && b.fields.anreise <= horizon)
      .sort((a, b) => (a.fields.anreise ?? '').localeCompare(b.fields.anreise ?? '')),
    [active, today, horizon],
  );
  const occupiedNow = useMemo(
    () => new Set(
      active
        .filter(b => lookupKey(b.fields.status) === 'bestaetigt' && !!b.fields.anreise && !!b.fields.abreise && b.fields.anreise <= today && b.fields.abreise > today)
        .map(b => b.fields.haus),
    ),
    [active, today],
  );

  const groups = useMemo<ResourceGroup[]>(
    () => ferienhaeuser.map(h => ({ key: h.record_id, label: h.fields.haus_name ?? h.record_id })),
    [ferienhaeuser],
  );
  const events = useMemo<ResourceEvent[]>(
    () => active.filter(b => !!b.fields.anreise && !!b.fields.abreise).map(b => {
      const tone: ResourceTone = lookupKey(b.fields.status) === 'angefragt' ? 'warning' : 'primary';
      return {
        id: `buchung:${b.record_id}`,
        start: b.fields.anreise!,
        end: b.fields.abreise,
        allDay: true,
        title: guest(b),
        subtitle: lookupKey(b.fields.status) === 'angefragt' ? tx('angefragt') : tx('bestätigt'),
        tone,
        group: (b.fields.haus ?? '').split('/').pop() ?? '',
      };
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active],
  );

  // Belegte Nächte je Haus in den nächsten 30 Tagen.
  const nightsByHaus = useMemo(() => {
    const m = new Map<string, number>();
    const from = parseISO(today);
    const to = parseISO(horizon);
    for (const b of active) {
      const id = (b.fields.haus ?? '').split('/').pop() ?? '';
      if (!id || !b.fields.anreise || !b.fields.abreise) continue;
      const s = parseISO(b.fields.anreise) > from ? parseISO(b.fields.anreise) : from;
      const e = parseISO(b.fields.abreise) < to ? parseISO(b.fields.abreise) : to;
      const n = differenceInCalendarDays(e, s);
      if (n > 0) m.set(id, (m.get(id) ?? 0) + n);
    }
    return m;
  }, [active, today, horizon]);

  const openBuchung = (id: string) => {
    const r = buchungen.find(b => b.record_id === id);
    if (r) crud.buchungen.openDetail(r);
  };

  const context = requests.length > 0
    ? tx`${namen(requests.map(r => r.fields.gast_vorname ?? ''))} warten auf deine Antwort — zuerst Anreise ${formatDate(requests[0].fields.anreise)}.`
    : arrivals.length > 0
      ? tx`Alles beantwortet. Als Nächstes reisen ${namen(arrivals.map(r => r.fields.gast_vorname ?? ''))} an (${formatDate(arrivals[0].fields.anreise)}).`
      : tx`Keine offenen Anfragen — ${namen(ferienhaeuser.map(h => h.fields.haus_name ?? ''))} warten auf neue Gäste.`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{context}</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <a href="#/intents/buchung-erfassen">
            <IconCalendarPlus size={16} className="shrink-0" />
            <span>{tx('Buchung erfassen')}</span>
          </a>
        </Button>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Offene Anfragen')}
              value={requests.length}
              icon={<IconInbox size={18} className="text-muted-foreground" />}
              tone={requests.length > 0 ? 'warning' : 'default'}
            />
            <StatStripItem
              title={tx('Anreisen in 30 Tagen')}
              value={arrivals.length}
              icon={<IconPlaneArrival size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Heute belegt')}
              value={`${occupiedNow.size} / ${ferienhaeuser.length}`}
              icon={<IconHome size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <ResourceTimeline
            events={events}
            groups={groups}
            axis="day"
            defaultRange="month"
            defaultDate={clock}
            locale={dateFnsLocale()}
            onEventClick={ev => openBuchung(ev.id.split(':')[1] ?? '')}
            onEmptyClick={(date, group) => {
              if (!crud.buchungen.canWrite) return;
              crud.buchungen.openCreate({ haus: group, anreise: format(date, DAY), status: 'angefragt' });
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Offene Anfragen')}
              icon={<IconInbox size={14} />}
              items={requests.map(r => ({
                id: r.record_id,
                title: guest(r),
                secondLine: (
                  <>
                    <span className="font-medium text-amber-600">{tx('angefragt')}</span>
                    <span className="text-muted-foreground"> · {r.hausName} · {stay(r)}</span>
                  </>
                ),
                action: crud.buchungen.canWrite
                  ? { label: tx('Entscheiden'), onClick: () => crud.buchungen.openEdit(r) }
                  : undefined,
              }))}
              onItemClick={openBuchung}
              empty={{ text: arrivals[0] ? tx`Keine offenen Anfragen — nächste Anreise: ${guest(arrivals[0])}` : tx('Keine offenen Anfragen.') }}
            />
            <WorkList
              title={tx('Kommende Anreisen')}
              icon={<IconPlaneArrival size={14} />}
              items={arrivals.map(r => ({
                id: r.record_id,
                title: guest(r),
                secondLine: (
                  <>
                    <span className="font-medium text-primary">{formatDate(r.fields.anreise)}</span>
                    <span className="text-muted-foreground"> · {r.hausName}</span>
                  </>
                ),
              }))}
              onItemClick={openBuchung}
              empty={{ text: tx('In den nächsten 30 Tagen reist niemand an.') }}
            />
            <section className="rounded-[27px] bg-card p-5 shadow-lg overflow-hidden">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {tx('Belegung je Ferienhaus')}
              </h2>
              <ul className="mt-3 space-y-3">
                {ferienhaeuser.map(h => {
                  const nights = nightsByHaus.get(h.record_id) ?? 0;
                  const pct = Math.min(100, Math.round((nights / HORIZON) * 100));
                  return (
                    <li key={h.record_id} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{h.fields.haus_name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {tx`${h.fields.max_personen ?? 0} Personen`} · {formatCurrency(h.fields.preis_pro_nacht)}
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {tx`${nights} Nächte belegt (${pct} %)`}
                        </div>
                      </div>
                      <FerienhausAnfragenQr recordId={h.record_id} size={72} />
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
