import type { Buchungen, Ferienhaeuser } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface BuchungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungen;
  /** N:1-Ziel „Ferienhaeuser": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  ferienhaeuserList: Ferienhaeuser[];
  /** Klick auf die Ferienhaeuser-Relation → overlay.push auf dessen Detail. */
  onOpenFerienhaeuser?: (record: Ferienhaeuser) => void;
}

export function BuchungenDetails({
  record,
  ferienhaeuserList,
  onOpenFerienhaeuser,
}: BuchungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const hausTarget = ferienhaeuserList.find(r => r.record_id === extractRecordId(record.fields.haus));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungen', 'anreise')} value={record.fields.anreise} format="date" />
        <RecordField label={fieldLabel('buchungen', 'abreise')} value={record.fields.abreise} format="date" />
        <RecordField label={fieldLabel('buchungen', 'gast_vorname')} value={record.fields.gast_vorname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'gast_nachname')} value={record.fields.gast_nachname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('buchungen', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('buchungen', 'anzahl_personen')} value={record.fields.anzahl_personen} format="text" />
        <RecordField label={fieldLabel('buchungen', 'nachricht')} value={record.fields.nachricht} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('buchungen', 'status')} value={record.fields.status} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('buchungen', 'haus')}
          name={hausTarget ? (displayNameOf('ferienhaeuser', hausTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={hausTarget && onOpenFerienhaeuser ? () => onOpenFerienhaeuser!(hausTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BUCHUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('buchungen')} />
    </>
  );
}
