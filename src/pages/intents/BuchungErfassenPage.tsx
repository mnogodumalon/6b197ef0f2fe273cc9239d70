/**
 * Buchung erfassen — 3-Schritt-Wizard für telefonische / per Mail eingehende Buchungen.
 * Steps: 1) Ferienhaus wählen → 2) Zeitraum und Gastdaten → 3) Prüfen & speichern.
 * Reads: ferienhaeuser (Pick), buchungen (Belegung, Überschneidungs-Check). Writes: buchungen (via useBuchungErfassenFlow).
 * Composes: IntentWizardShell, EntitySelectStep, AvailabilityRangePicker, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import {
  fieldNumber,
  fieldText,
  occupancyFor,
  periodIsFree,
  useOccupancy,
} from '@/lib/journey';
import type { StepForm } from '@/lib/journey';
import { useBuchungErfassenFlow } from '@/lib/journey/flows/BuchungErfassen';
import { formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

export default function BuchungErfassenPage() {
  const [step, setStep] = useState(1);
  // The check runs inside the hook's submit; it reads the form through this ref (set below).
  const formRef = useRef<StepForm<'buchungen'> | null>(null);

  const flow = useBuchungErfassenFlow({
    steps: {
      haus: 1,
      anreise: 2,
      abreise: 2,
      gast_vorname: 2,
      gast_nachname: 2,
      email: 2,
      telefon: 2,
      anzahl_personen: 2,
      nachricht: 2,
    },
    items: {
      haus: r => ({
        id: r.id,
        title: fieldText(r, 'haus_name'),
        subtitle: tx`bis ${fieldNumber(r, 'max_personen') ?? '?'} Personen · ${formatCurrency(fieldNumber(r, 'preis_pro_nacht') ?? 0)} pro Nacht`,
      }),
    },
    check: async ctx => {
      const f = formRef.current;
      const haus = f?.get('haus') as string | undefined;
      const from = f?.get('anreise') as string | undefined;
      const to = f?.get('abreise') as string | undefined;
      if (!haus || !from || !to) return null;
      const fresh = await ctx.port.list('buchungen');
      const taken = occupancyFor('buchungen', fresh, { resource: haus });
      return periodIsFree(from, to, taken) ? null : tx('Dieses Haus ist im gewählten Zeitraum schon belegt.');
    },
  });
  const form = flow.forms.buchungen;
  formRef.current = form;

  const hausId = (form.get('haus') as string | undefined) ?? null;
  const belegung = useOccupancy(flow.port, 'buchungen', { resource: hausId });
  const hausRecord = hausId ? flow.picks.haus.recordOf(hausId) : undefined;
  const maxPersonen = hausRecord ? fieldNumber(hausRecord, 'max_personen') : null;
  const personen = Number(form.get('anzahl_personen'));
  const zuViele = maxPersonen != null && Number.isFinite(personen) && personen > maxPersonen;

  return (
    <IntentWizardShell
      title={tx('Buchung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine telefonische oder per Mail eingegangene Buchung anlegen.'),
        needs: [tx('Wunschhaus'), tx('An- und Abreisedatum'), tx('Kontaktdaten des Gasts')],
      }}
    >
      <WizardStep label={tx('Ferienhaus')} description={tx('Für welches Haus ist die Buchung?')}>
        <EntitySelectStep
          {...flow.picks.haus.select}
          {...flow.pick('haus')}
          searchPlaceholder={tx('Hausname suchen …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Zeitraum & Gast')}
        description={tx('An- und Abreise wählen — belegte Nächte sind ausgegraut — und die Gastdaten eintragen.')}
        needs={['haus']}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{tx('Telefonische Buchungen bitte am selben Tag bestätigen.')}</p>
          <Field form={form} name="anreise">
            <AvailabilityRangePicker {...form.range('anreise', 'abreise', { blocked: belegung.blocked })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={form} name="gast_vorname" />
            <Bound form={form} name="gast_nachname" />
            <Bound form={form} name="email" />
            <Bound form={form} name="telefon" />
          </div>
          <Bound
            form={form}
            name="anzahl_personen"
            hint={maxPersonen != null ? tx`Das Haus bietet Platz für bis zu ${maxPersonen} Personen.` : undefined}
          />
          {zuViele && (
            <p className="text-xs text-destructive">
              {tx`Das Haus ist nur für ${maxPersonen ?? 0} Personen ausgelegt.`}
            </p>
          )}
          <Bound form={form} name="nachricht" rows={3} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => form.validate(['anreise', 'abreise', 'gast_vorname', 'gast_nachname', 'email', 'telefon', 'anzahl_personen', 'nachricht'])}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Die Buchung erscheint sofort im Belegungskalender des Hauses.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[{ label: tx('Zum Dashboard'), href: '#/' }]}
        />
      )}
    </IntentWizardShell>
  );
}
