import type { WorldId } from './types';

/** Ground colours are content, not chrome: HUD, buttons and dialogs stay on the sj- tokens. */
export interface GroundInk {
  base: string;
  soft: string;
  deep: string;
  mark: string;
  markSoft: string;
  bloom: readonly [string, string, string];
  bloomCore: string;
  edge: string;
  edgeLight: string;
  edgeDark: string;
  /** Fills the view beyond the arena edge. */
  outside: string;
  puddle: string;
  puddleEdge: string;
  puddleShine: string;
}

export const GROUND: Record<WorldId, { light: GroundInk; dark: GroundInk }> = {
  meadow: {
    light: {
      base: '#d9eeb2', soft: '#e4f5c5', deep: '#cbe59d', mark: '#93c266', markSoft: '#b3d785',
      bloom: ['#ffffff', '#ffd3e2', '#fff0a8'], bloomCore: '#f2b33d',
      edge: '#5f9f49', edgeLight: '#82bf5f', edgeDark: '#427d35', outside: '#4c8a3d',
      puddle: '#b98f5a', puddleEdge: '#7a5730', puddleShine: '#dcbc8c',
    },
    dark: {
      base: '#1f3b2b', soft: '#264633', deep: '#1a3325', mark: '#3c6846', markSoft: '#2e5439',
      bloom: ['#8ea48d', '#94798a', '#a0935e'], bloomCore: '#c09345',
      edge: '#142c1f', edgeLight: '#23472f', edgeDark: '#0e2117', outside: '#0f2318',
      puddle: '#574229', puddleEdge: '#9a7a50', puddleShine: '#7d6342',
    },
  },
  beach: {
    light: {
      base: '#fbebc4', soft: '#fff5da', deep: '#f5dfae', mark: '#e3c48a', markSoft: '#eed5a2',
      bloom: ['#ffffff', '#ffb59c', '#f6cfe0'], bloomCore: '#ee8152',
      edge: '#57bfd4', edgeLight: '#a5e4ea', edgeDark: '#3aa3bd', outside: '#3fa9c3',
      puddle: '#7fd3e6', puddleEdge: '#1f7d97', puddleShine: '#d8f6fb',
    },
    dark: {
      base: '#4a4133', soft: '#53493a', deep: '#40382b', mark: '#6b5e48', markSoft: '#5b5040',
      bloom: ['#a89d86', '#9b6a57', '#8d7480'], bloomCore: '#a65f42',
      edge: '#1d4456', edgeLight: '#2f6273', edgeDark: '#143341', outside: '#163848',
      puddle: '#275c70', puddleEdge: '#7fc1d2', puddleShine: '#4d8ea2',
    },
  },
  jungle: {
    light: {
      base: '#bfe6bd', soft: '#cdeeca', deep: '#aedcae', mark: '#83c491', markSoft: '#9bd2a3',
      bloom: ['#ffa3c0', '#ffd876', '#ffffff'], bloomCore: '#e2547f',
      edge: '#2f8257', edgeLight: '#4aa673', edgeDark: '#1f6241', outside: '#256f4a',
      puddle: '#e59ab8', puddleEdge: '#9a3562', puddleShine: '#ffd9e6',
    },
    dark: {
      base: '#17362f', soft: '#1d4139', deep: '#122d27', mark: '#2c5f53', markSoft: '#234e44',
      bloom: ['#a3637c', '#9d8547', '#86a093'], bloomCore: '#c98aa0',
      edge: '#0d231e', edgeLight: '#194038', edgeDark: '#081814', outside: '#0a1c18',
      puddle: '#5b2f47', puddleEdge: '#c77a9c', puddleShine: '#8a4f6b',
    },
  },
  space: {
    light: {
      base: '#dfdff3', soft: '#ebebfa', deep: '#d0d0ea', mark: '#b3b3d8', markSoft: '#c5c5e2',
      bloom: ['#ffe08a', '#ffffff', '#f7c5dd'], bloomCore: '#d99a1c',
      edge: '#3b4176', edgeLight: '#565d98', edgeDark: '#2c3160', outside: '#31376c',
      puddle: '#9fdccb', puddleEdge: '#2b7f6c', puddleShine: '#e0f8f0',
    },
    dark: {
      base: '#2b3050', soft: '#343a5e', deep: '#252a47', mark: '#4c5380', markSoft: '#3e4469',
      bloom: ['#c8b26a', '#a9b0cf', '#a27f98'], bloomCore: '#8d7436',
      edge: '#171a33', edgeLight: '#2a2f55', edgeDark: '#10122a', outside: '#12152c',
      puddle: '#235249', puddleEdge: '#7cc9b5', puddleShine: '#3f7d70',
    },
  },
};
