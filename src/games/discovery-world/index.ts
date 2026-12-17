import type { MiniGameDefinition } from '../../core/types';
import { renderDiscoveryWorldCardArtSvg } from '../../ui/icons';
import { TOTAL_DISCOVERY_STARS } from './catalog';
import { mountDiscoveryWorldView } from './DiscoveryWorldView';

export const discoveryWorldGame: MiniGameDefinition = {
  id: 'discovery-world',
  title: 'Discovery World',
  accentColor: '#3B82F6',
  cardGradient: 'linear-gradient(145deg, #38BDF8 0%, #6366F1 52%, #A855F7 100%)',
  getStarsSummary: (profile) => ({
    earned: profile.discoveryWorld.earnedStarIds.length,
    total: TOTAL_DISCOVERY_STARS,
  }),
  renderCardArtSvg: renderDiscoveryWorldCardArtSvg,
  mount: (ctx) => {
    const unmount = mountDiscoveryWorldView({
      container: ctx.container,
      profileId: ctx.profileId,
      onExitToHub: ctx.onExitToHub,
      onOpenParentGate: ctx.onOpenParentGate,
    });
    return { unmount };
  },
};
