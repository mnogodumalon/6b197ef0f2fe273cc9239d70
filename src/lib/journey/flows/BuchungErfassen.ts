/**
 * useBuchungErfassenFlow — the plumbing of the flow « Buchung erfassen », generated from the plan.
 *
 * Writes `buchungen`: asks `haus`, `email`, `abreise`, `anreise`, `telefon`, `nachricht`, `gast_vorname`, `gast_nachname`, `anzahl_personen`; sets `status` itself.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useBuchungErfassenFlow({
 *     steps: { haus: 1, email: 2, abreise: 2, anreise: 2, telefon: 2, nachricht: 2, gast_vorname: 2, gast_nachname: 2, anzahl_personen: 2 },
 *     items: { haus: r => ({ id: r.id, title: fieldText(r, 'haus_name') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.haus.select} {...flow.pick('haus')} />
 *     <Bound form={flow.forms.buchungen} name="email" />
 *     <Bound form={flow.forms.buchungen} name="abreise" />
 *     <Bound form={flow.forms.buchungen} name="anreise" />
 *     <Bound form={flow.forms.buchungen} name="telefon" />
 *     <Bound form={flow.forms.buchungen} name="nachricht" />
 *     <Bound form={flow.forms.buchungen} name="gast_vorname" />
 *     <Bound form={flow.forms.buchungen} name="gast_nachname" />
 *     <Bound form={flow.forms.buchungen} name="anzahl_personen" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} variants={flow.actions} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type BuchungErfassenFieldKey = 'abreise' | 'anreise' | 'anzahl_personen' | 'email' | 'gast_nachname' | 'gast_vorname' | 'haus' | 'nachricht' | 'telefon';

export interface BuchungErfassenForms {
  buchungen: StepForm<'buchungen'>;
}

// Alias so the option generics stay readable.
type Key = BuchungErfassenFieldKey;

export interface BuchungErfassenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    haus?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    haus?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

const DEFAULT_STEPS: Record<string, number> = {"abreise": 2, "anreise": 2, "anzahl_personen": 2, "email": 2, "gast_nachname": 2, "gast_vorname": 2, "haus": 1, "nachricht": 2, "telefon": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const BUCHUNGERFASSEN_REVIEW_STEP = 3;
// a label of the plan in the page's language
function labelIn(m: Record<string, string>): string {
  const l = (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'de';
  return m[l.slice(0, 2)] ?? m.de ?? Object.values(m)[0] ?? '';
}
// the ways this flow may END (plan: success.actions) — the review shows one
// button per entry, the chosen one sets these values on the primary record
const ACTION_SETS: Record<string, FormValues> = { 'als-angefragt-speichern': {"status": "angefragt"}, 'speichern-und-bestaetigen': {"status": "bestaetigt"} };

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useBuchungErfassenFlow(options: BuchungErfassenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const variantRef = useRef<string | null>(null);   // the end action the person chose (PV-14)
  const buchungen = useStepForm('buchungen', {
    fields: ["haus", "email", "abreise", "anreise", "telefon", "nachricht", "gast_vorname", "gast_nachname", "anzahl_personen"],
    steps: only(steps, ["haus", "email", "abreise", "anreise", "telefon", "nachricht", "gast_vorname", "gast_nachname", "anzahl_personen"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["haus", "email", "abreise", "anreise", "telefon", "nachricht", "gast_vorname", "gast_nachname", "anzahl_personen"]),
    messages: only(options.messages as Record<string, string> | undefined, ["haus", "email", "abreise", "anreise", "telefon", "nachricht", "gast_vorname", "gast_nachname", "anzahl_personen"]),
  });
  const forms: BuchungErfassenForms = { buchungen };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [buchungen];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    haus: useRecordSearch(servicePort, 'ferienhaeuser', withPickPolicy('haus', {
      searchFields: ["haus_name"] as never,
      where: options.where?.haus,
      toItem: options.items?.haus as never,
      claim: 'buchungen.haus',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:buchung-erfassen:read:${entity}`);
  // a fixed value the flow sets itself, as a review row with the link that changes it
  const setting = (entity: EntityKey, field: string, value: unknown): SummaryItem => ({
    key: `setting:${entity}.${field}`, label: labelOf(entity, field),
    value: optionsOf(entity, field).find(o => o.key === String(value))?.label ?? String(value ?? ''),
    href: `#/verwaltung/anwendung?line=intent:buchung-erfassen:write:${entity}.${field}`,
  });
  const picks = {
    haus: { ...searches.haus, select: { ...searches.haus.select, create: true as boolean, hint: hintFor('haus', 'ferienhaeuser', null as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'buchungen', entity: 'buchungen', form: buchungen, label: nounOne('buchungen', entityLabel('buchungen')), primary: true,
      values: (): FormValues => ({
        status: policyFixedValue('buchungen', 'status') ?? "angefragt",
        ...(variantRef.current ? ACTION_SETS[variantRef.current] ?? {} : {}),
      }),

      // the review shows what this step sets itself — changeable on „Deine Anwendung“, not here
      settings: () => [setting('buchungen', 'status', policyFixedValue('buchungen', 'status') ?? "angefragt")],

      // the planner's assumptions that first act here — shown once with „Passt“ / „ändern“
      notices: () => [{"assumed": "eine Fehlermeldung", "id": "ueberschneidung-meldung", "question": "Was sieht der Gast bei einer \u00dcberschneidung?"}],
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'buchung-erfassen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('email'); if (v !== null && isEmptyValue(buchungen.get('email'))) (buchungen.set as (k: string, v: unknown) => void)('email', coerce(buchungen, 'email', v)); }
    { const v = linkedParams.get('abreise'); if (v !== null && isEmptyValue(buchungen.get('abreise'))) (buchungen.set as (k: string, v: unknown) => void)('abreise', coerce(buchungen, 'abreise', v)); }
    { const v = linkedParams.get('anreise'); if (v !== null && isEmptyValue(buchungen.get('anreise'))) (buchungen.set as (k: string, v: unknown) => void)('anreise', coerce(buchungen, 'anreise', v)); }
    { const v = linkedParams.get('telefon'); if (v !== null && isEmptyValue(buchungen.get('telefon'))) (buchungen.set as (k: string, v: unknown) => void)('telefon', coerce(buchungen, 'telefon', v)); }
    { const v = linkedParams.get('nachricht'); if (v !== null && isEmptyValue(buchungen.get('nachricht'))) (buchungen.set as (k: string, v: unknown) => void)('nachricht', coerce(buchungen, 'nachricht', v)); }
    { const v = linkedParams.get('gast_vorname'); if (v !== null && isEmptyValue(buchungen.get('gast_vorname'))) (buchungen.set as (k: string, v: unknown) => void)('gast_vorname', coerce(buchungen, 'gast_vorname', v)); }
    { const v = linkedParams.get('gast_nachname'); if (v !== null && isEmptyValue(buchungen.get('gast_nachname'))) (buchungen.set as (k: string, v: unknown) => void)('gast_nachname', coerce(buchungen, 'gast_nachname', v)); }
    { const v = linkedParams.get('anzahl_personen'); if (v !== null && isEmptyValue(buchungen.get('anzahl_personen'))) (buchungen.set as (k: string, v: unknown) => void)('anzahl_personen', coerce(buchungen, 'anzahl_personen', v)); }
    {
      const cur = forms.buchungen.get('haus');
      const fromLink = linkedParams.get('haus');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.buchungen.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('ferienhaeuser', id).then(rec => {
        if (!on || !rec) return;
        picks.haus.adopt(rec);
        const name = picks.haus.labelOf(rec.id) ?? rec.id;
        (forms.buchungen.set as (k: string, v: unknown, l?: string) => void)('haus', rec.id, name);
        prefillFrom('haus', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: BuchungErfassenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: BuchungErfassenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); };

  /** The ways this flow may end — spread as `variants={flow.actions}` onto <SummaryStep> (PV-14). */
  const flowActions = [
    { id: 'als-angefragt-speichern', label: labelIn({"de": "Als Anfrage speichern", "en": "Save as request"}), confirm: () => { variantRef.current = 'als-angefragt-speichern'; return submit.run(); } },
    { id: 'speichern-und-bestaetigen', label: labelIn({"de": "Speichern und best\u00e4tigen", "en": "Save and confirm"}), confirm: () => { variantRef.current = 'speichern-und-bestaetigen'; return submit.run(); } },
  ];
  return {
    slug: 'buchung-erfassen' as const,
    draftKey: 'buchung-erfassen' as const,    actions: flowActions,    entity: 'buchungen' as const,
    form: buchungen,
    forms, formList, picks, submit, steps,    reviewStep: BUCHUNGERFASSEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type BuchungErfassenFlow = ReturnType<typeof useBuchungErfassenFlow>;
