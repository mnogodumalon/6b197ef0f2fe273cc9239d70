import { useEffect, useRef, type ReactNode } from 'react';
import { IconArrowLeft, IconLoader2 } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { useFerienhausAnfragenKopie2Page } from '@/lib/journey/pages/FerienhausAnfragenKopie2';
import { fieldText, type JourneyRecord } from '@/lib/journey';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { PublicShell } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

export default function FerienhausAnfragenKopie2View() {
  const page = useFerienhausAnfragenKopie2Page();
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {page.base.linkedId
            ? tx('Dieser Link ist nicht mehr gültig. Bitte nutze den aktuellen Link oder QR-Code.')
            : tx('Dieser Link ist unvollständig. Bitte öffne den Link aus dem Prospekt.')}
        </p>
      </PublicShell>
    );
  }

  const titleOf = (r: JourneyRecord): string => fieldText(r, 'haus_name') || '—';

  const subject = (): ReactNode => {
    if (!e.needsPick) return null;
    const open = e.tried && !e.subject;
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium" id="ferienhaus-pick-label">{tx('Wähle dein Ferienhaus')}</p>
        <div role="radiogroup" aria-labelledby="ferienhaus-pick-label" aria-required="true" aria-invalid={open || undefined} className="flex flex-col gap-2" data-entry-subjects="">
          {e.subjectNote ? <p className="text-sm text-muted-foreground">{e.subjectNote}</p> : null}
          {e.subjects.map(r => {
            const on = e.picked === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => e.pick(r.id)}
                className={`min-h-11 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${on ? 'border-primary bg-accent' : 'border-border bg-card hover:border-foreground/40'}`}
              >
                <span className="block font-semibold leading-snug">{titleOf(r)}</span>
              </button>
            );
          })}
        </div>
        {open ? <p role="alert" className="text-sm text-destructive">{tx('Bitte wähle zuerst ein Ferienhaus.')}</p> : null}
      </div>
    );
  };

  const fieldGrid = (keys: string[]): ReactNode => (
    <div className="grid gap-3 sm:grid-cols-2" data-entry-fields="">
      {keys.map(k => {
        if (!e.fields.includes(k)) return null;
        const fb = e.fieldBlock(k);
        const drawn = ((): ReactNode => {
          if (e.booking && e.booking.unit !== 'time' && k === e.booking.to) return null;
          if (e.booking && e.booking.unit !== 'time' && k === e.booking.from) {
            return (
              <Field key={k} form={e.form} name={k} label={tx('Reisezeitraum')} className="sm:col-span-2">
                <div data-range-keys={`${e.booking.from} ${e.booking.to}`}>
                  <AvailabilityRangePicker {...e.form.range(e.booking.from, e.booking.to, { blocked: e.booking.blocked, full: e.booking.full })} />
                </div>
              </Field>
            );
          }
          const kind = e.form.rules[k]?.kind;
          const wide = kind === 'textarea';
          return <Bound key={k} form={e.form} name={k} className={wide ? 'sm:col-span-2' : undefined} rows={4} />;
        })();
        return fb ? <div key={k} className="sm:col-span-2"><CustomSlot slot={`ferienhaus-anfragen-kopie-2/${fb.id}`} contract={fb} fallback={drawn} /></div> : drawn;
      })}
    </div>
  );

  const sendState = e.submit.offline ? (
    <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{tx('Keine Verbindung — deine Eingaben sind gesichert und werden gesendet, sobald das Netz wieder da ist.')}</p>
  ) : e.submit.limited ? (
    <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{tx('Gerade sind viele gleichzeitig hier — wir senden gleich noch einmal.')}</p>
  ) : null;
  const alerts = (
    <>
      {e.submit.error ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p> : null}
      {e.blocked && !(e.needsPick && !e.subject) ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p> : null}
    </>
  );

  let body: ReactNode;
  const W = e.wizard;
  if (e.uncertain && page.state !== 'sent') {
    body = (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-sm">{e.uncertain}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3" data-entry-state="empty">
        <p className="text-sm text-muted-foreground">{tx('Dieses Haus kann gerade nicht angefragt werden. Schau später noch einmal vorbei.')}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <SuccessCard focusRef={thanksRef} tabIndex={-1} className="outline-none" role="status"
        heading={tx('Danke — deine Anfrage ist bei uns angekommen. Wir melden uns bei dir.')}
        rows={[...(e.subject ? [{ key: 'subject', label: tx('Ferienhaus'), value: titleOf(e.subject) }] : []),
          ...e.sent.map(row => ({ key: row.key, label: row.label, value: row.value }))]} rowsProps={{ 'data-entry-sent': '' }}
        actions={(
          <Button type="button" variant="outline" className="min-h-11" onClick={e.another} data-journey-again="">
            {tx('Weitere Anfrage stellen')}
          </Button>
        )}
      />
    );
  } else if (W) {
    body = (
      <div className="flex flex-col gap-6">
        {e.needsPick ? null : null}
        <IntentWizardShell currentStep={W.step} onStepChange={W.go} forms={[e.form]} draftKey={W.draftKey} back={false} surface="plain"
          answers={e.needsPick && e.subject ? [{ key: 'subject', label: tx('Ferienhaus'), value: titleOf(e.subject), step: W.pickStep }] : undefined}>
          {W.steps.map((keys, i) => {
            const n = i + 1;
            const last = n === W.steps.length && !W.review;
            const title = page.stepTitles[i] || tx('Deine Angaben');
            const nextTitle = page.stepTitles[i + 1] || undefined;
            return (
              <WizardStep key={`step-${n}`} label={title}>
                <form
                  onSubmit={ev => {
                    if (last) { void e.send(ev); return; }
                    ev.preventDefault();
                    ev.currentTarget.querySelector<HTMLButtonElement>('[data-journey-next]')?.click();
                  }}
                  noValidate
                  className="flex flex-col gap-4"
                  data-entry-state="form"
                  data-entry-step={n}
                >
                  {n === W.pickStep ? subject() : null}
                  {fieldGrid(keys)}
                  {e.displayBlocks.filter(b => b.place === 'before' && n === 1).map(b => (
                    <CustomSlot key={b.contract.id} slot={`ferienhaus-anfragen-kopie-2/${b.contract.id}`} contract={b.contract} fallback={null} />
                  ))}
                  {last ? (
                    <>
                      {sendState}
                      {alerts}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <Button type="button" variant="ghost" className="min-h-11 gap-1.5" onClick={() => W.go(n - 1)} data-journey-back="">
                          <IconArrowLeft size={16} aria-hidden="true" />{tx('Zurück')}
                        </Button>
                        <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
                          {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : null}
                          {e.submit.submitting ? tx('Wird gesendet …') : tx('Anfrage senden')}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <StepNav onNext={W.check} nextStepLabel={n === W.steps.length ? tx('Prüfen') : nextTitle} />
                  )}
                </form>
              </WizardStep>
            );
          })}
          {W.review ? (
            <WizardStep key="review" label={tx('Prüfen')}>
              <div className="flex flex-col gap-4">
                <SummaryStep
                  forms={[e.form]}
                  submit={e.submit}
                  variants={[{ id: 'send', label: tx('Anfrage senden'), confirm: () => e.send() }]}
                  items={e.subject ? [{ key: 'subject', label: tx('Ferienhaus'), value: titleOf(e.subject), ...(e.needsPick ? { step: W.pickStep } : {}) }] : []}
                />
                {alerts}
              </div>
            </WizardStep>
          ) : null}
        </IntentWizardShell>
      </div>
    );
  } else {
    body = (
      <form onSubmit={ev => { void e.send(ev); }} noValidate className="flex flex-col gap-4" data-entry-state="form">
        {subject()}
        {e.tried ? <FieldErrorSummary forms={[e.form]} /> : null}
        {fieldGrid(e.fields)}
        {sendState}
        {alerts}
        <div>
          <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
            {e.submit.submitting ? tx('Wird gesendet …') : tx('Anfrage senden')}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <PublicShell title={page.heading} description={page.lead || undefined} facts={page.facts}>
      {body}
    </PublicShell>
  );
}
