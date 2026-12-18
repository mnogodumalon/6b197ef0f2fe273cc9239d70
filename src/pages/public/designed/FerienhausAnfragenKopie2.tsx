// Generated from the plan — the page „ferienhaus-anfragen-kopie-2“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useFerienhausAnfragenKopie2Page } from '@/lib/journey/pages/FerienhausAnfragenKopie2';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function FerienhausAnfragenKopie2() {
  return <DesignedPage slug="ferienhaus-anfragen-kopie-2" blocks={PAGE_BLOCKS['ferienhaus-anfragen-kopie-2']} page={useFerienhausAnfragenKopie2Page()} draw={DRAW} />;
}
