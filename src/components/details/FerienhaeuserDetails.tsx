import type { Ferienhaeuser, Buchungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface FerienhaeuserDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Ferienhaeuser;
  /** 1:N „Buchungen" (haus): VOLLE Liste — der Block filtert auf diesen Record. */
  buchungenList: Buchungen[];
  /** Zeilen-Klick → overlay.push auf das Buchungen-Detail (nie der Edit-Dialog). */
  onOpenBuchungen: (record: Buchungen) => void;
  /** Kontextuelles „+": öffnet den Buchungen-Dialog mit diesem Record vorgesetzt. */
  onAddBuchungen?: () => void;
}

export function FerienhaeuserDetails({
  record,
  buchungenList,
  onOpenBuchungen,
  onAddBuchungen,
}: FerienhaeuserDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('ferienhaeuser', 'haus_name')} value={record.fields.haus_name} format="text" />
        <RecordField label={fieldLabel('ferienhaeuser', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('ferienhaeuser', 'max_personen')} value={record.fields.max_personen} format="text" />
        <RecordField label={fieldLabel('ferienhaeuser', 'preis_pro_nacht')} value={record.fields.preis_pro_nacht} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('buchungen')}
        items={buchungenList.filter(r => extractRecordId(r.fields.haus) === record.record_id)}
        map={r => ({ name: displayNameOf('buchungen', r.fields as Record<string, unknown>) || appLabel('buchungen'), meta: displayPart(r.fields.anreise) })}
        onOpen={onOpenBuchungen}
        onAdd={onAddBuchungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.FERIENHAEUSER} recordId={record.record_id} readOnly={!perms.canWrite('ferienhaeuser')} />
    </>
  );
}
