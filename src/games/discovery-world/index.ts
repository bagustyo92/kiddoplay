import type { MiniGameDefinition } from '../../core/types';
import { renderDiscoveryWorldCardArtSvg } from './icons';
import { TOTAL_DISCOVERY_STARS } from './catalog';
import { mountDiscoveryWorldView } from './DiscoveryWorldView';

export const discoveryWorldGame: MiniGameDefinition = {
  id: 'discovery-world',
  title: 'Discovery World',
  accentColor: '#0E6F78',
  cardGradient: 'linear-gradient(180deg, #E2C08F 0%, #D2A96F 100%)',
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
