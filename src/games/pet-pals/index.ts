import type { MiniGameDefinition } from '../../core/types';
import { renderPetPalsCardArtSvg } from '../../ui/icons';
import { PET_PALS_PETS } from './catalog';
import { mountPetPalsStudioView } from './PetPalsStudioView';

export const petPalsGame: MiniGameDefinition = {
  id: 'pet-pals',
  title: 'Pet Pals',
  accentColor: '#F4A261',
  cardGradient: 'linear-gradient(145deg, #FFF5E6 0%, #FFE0D1 55%, #DDF4F7 100%)',
  getStarsSummary: (profile) => {
    const stars = Object.values(profile.petPals.starsByPet).reduce((sum, n) => sum + n, 0);
    return {
      earned: stars,
      total: PET_PALS_PETS.length * 3,
    };
  },
  renderCardArtSvg: renderPetPalsCardArtSvg,
  mount: (ctx) => {
    const cleanup = mountPetPalsStudioView({
      container: ctx.container,
      profileId: ctx.profileId,
      onExitToHub: ctx.onExitToHub,
      onOpenParentGate: ctx.onOpenParentGate,
    });
    return { unmount: cleanup };
  },
};
