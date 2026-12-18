// Generated from the plan — the page „ferienhaus-anfragen-kopie“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useFerienhausAnfragenKopiePage } from '@/lib/journey/pages/FerienhausAnfragenKopie';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function FerienhausAnfragenKopie() {
  return <DesignedPage slug="ferienhaus-anfragen-kopie" blocks={PAGE_BLOCKS['ferienhaus-anfragen-kopie']} page={useFerienhausAnfragenKopiePage()} draw={DRAW} />;
}
