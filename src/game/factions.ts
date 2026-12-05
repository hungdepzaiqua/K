import type { FactionId } from './data';
import chiikawaArt from '../assets/images/faction_chiikawa_1796463285205.jpg';
import guardianArt from '../assets/images/faction_guardian_1796463285134.jpg';
import oceanArt from '../assets/images/faction_ocean_1796463285002.jpg';
import forestArt from '../assets/images/faction_forest_1796463286084.jpg';
import shadowArcaneArt from '../assets/images/faction_shadow_arcane_1796463287276.jpg';
import celestialArt from '../assets/images/faction_celestial_1796463285817.jpg';

export const FACTION_ARTWORKS: Record<FactionId, string> = {
  chiikawa: chiikawaArt,
  guardian: guardianArt,
  ocean: oceanArt,
  forest: forestArt,
  shadow_arcane: shadowArcaneArt,
  celestial: celestialArt,
};
