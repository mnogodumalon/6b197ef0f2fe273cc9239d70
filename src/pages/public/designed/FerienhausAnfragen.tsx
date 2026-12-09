// Generated from the plan — the page „ferienhaus-anfragen“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useFerienhausAnfragenPage } from '@/lib/journey/pages/FerienhausAnfragen';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function FerienhausAnfragen() {
  return <DesignedPage slug="ferienhaus-anfragen" blocks={PAGE_BLOCKS['ferienhaus-anfragen']} page={useFerienhausAnfragenPage()} draw={DRAW} />;
}
