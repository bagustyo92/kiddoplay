import type { ProfileDef, ProfileId } from './types';

export const PROFILES: readonly ProfileDef[] = [
  {
    id: 'dino',
    label: 'Dino',
    color: '#52C472',
    softBg: '#E6FAEC',
    borderColor: '#2EA352',
  },
  {
    id: 'bunny',
    label: 'Bunny',
    color: '#FF7EB6',
    softBg: '#FFEAF4',
    borderColor: '#E04D8E',
  },
  {
    id: 'fox',
    label: 'Fox',
    color: '#FF9A44',
    softBg: '#FFF1E2',
    borderColor: '#DE6E18',
  },
] as const;

export function getProfileDef(id: ProfileId): ProfileDef {
  return PROFILES.find((p) => p.id === id) ?? PROFILES[0];
}
