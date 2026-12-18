/**
 * useFerienhausAnfragenKopiePage — the workings of the public page „ferienhaus-anfragen-kopie“, generated from the plan.
 * (designed page hook — a view `src/pages/public/FerienhausAnfragenKopieView.tsx` draws what it returns; without one the
 *  generated page `designed/FerienhausAnfragenKopie` draws it)
 *
 * Gäste öffnen den Link eines Hauses (QR-Code im Prospekt) und sehen oben Name, maximale Personenzahl und Preis pro Nacht des Hauses. Darunter zeigt ein Kalender die schon belegten Zeiträume dieses Hauses als gesperrt, ohne Namen oder Daten anderer Gäste (angefragte und bestätigte Buchungen blockieren, abgelehnte und stornierte nicht). Der Gast wählt Anreise und Abreise, trägt Vorname, Nachname, E-Mail, Telefon, Anzahl Personen und eine Nachricht ein und schickt die Anfrage ab. Die Anfrage bekommt den Status angefragt.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useFerienhausAnfragenKopiePage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import { useMemo } from 'react';
import type { JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import type { PublicPageBase } from '@/lib/journey/usePublicPage';
import { frameHeading, frameState, usePageFacts, usePageFrame, usePageLists, type PageList, type PageListDef } from '@/lib/journey/pageFrame';
import { ENTRIES } from '@/config/entries';

export const FerienhausAnfragenKopieSlug = 'ferienhaus-anfragen-kopie';

export type FerienhausAnfragenKopieState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type FerienhausAnfragenKopieFactKey = 'max_personen' | 'preis_pro_nacht';

export interface FerienhausAnfragenKopieFact {
  key: FerienhausAnfragenKopieFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface FerienhausAnfragenKopiePage {
  state: FerienhausAnfragenKopieState;
  /** the link record's name (its „haus_name“), else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: FerienhausAnfragenKopieFact[];
  fact(key: FerienhausAnfragenKopieFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  /** the lists the page shows beside its main part, by entity — narrowed to the link record (and to the visitor's
   *  choice where the plan says so; `.waits` = the choice is not made yet) and ordered (draw them where they help the
   *  visitor; `text(r, key)` reads a field, a reference by its record's name) */
  lists: Record<string, PageList>;
  /** each input step's title, in the order of `entry`'s steps ('' = none; never „Schritt n“ when one is given) */
  stepTitles: string[];
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: FerienhausAnfragenKopieFactKey; label: string }> = [  { key: 'max_personen', label: "Maximale Personenzahl" },  { key: 'preis_pro_nacht', label: "Preis pro Nacht (€)" },];
const HEAD: EntityKey | null = 'ferienhaeuser' as EntityKey;
/** the lists the page shows beside its main part (the plan's display lists) */
const LISTS_READ: PageListDef[] = [];

/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [["anreise", "abreise", "anzahl_personen"], ["gast_vorname", "gast_nachname", "email", "telefon", "nachricht"]];
/** each step's title as the design named it ('' = none) — draw it on the step's chip and its „Weiter“ */
const STEP_TITLES: string[] = ["Reisezeit", "Ihre Daten"];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = true;

export function useFerienhausAnfragenKopiePage(): FerienhausAnfragenKopiePage {
  // the frame (base, door, link record, facts), then the page's one section with its send
  const frame = usePageFrame(FerienhausAnfragenKopieSlug, HEAD);
  const { base, record } = frame;
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[FerienhausAnfragenKopieSlug], linkedId: base.linkedId, draftKey: FerienhausAnfragenKopieSlug, steps: STEPS, review: REVIEW, stepped: true });
  const { facts, fact } = usePageFacts(record, FACTS);
  // the choice a list narrows by may be the record the entry is about (the chosen teacher) — not a form value
  // (V2 on 0.0.680: the teacher's times waited for „Lehrkraft“ while she was chosen)
  const shownRef = ENTRIES[FerienhausAnfragenKopieSlug].shownRef;
  const listValues = useMemo(() => (shownRef && entry.subject ? { ...entry.form.values, [shownRef]: entry.subject.id } : entry.form.values),
    [shownRef, entry.subject, entry.form.values]);
  const lists = usePageLists(base.port, base.linkedId, LISTS_READ, listValues);
  const state: FerienhausAnfragenKopieState = frameState(base, frame.head)
    ?? (entry.status === 'loading' ? 'loading'
      : entry.status === 'error' ? 'unavailable'
        : entry.status === 'done' ? 'sent'
          : entry.status === 'empty' ? 'empty' : 'open');
  return {
    state,
    heading: frameHeading(base, record, 'haus_name'),
    lead: base.description,
    facts,
    fact,
    record,
    entry,
    lists,
    stepTitles: STEP_TITLES,
    retry: () => { frame.reloadHead(); entry.reload(); },
    base,
  };
}
