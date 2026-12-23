import * as THREE from 'three';
import { paintCityLights, paintClouds, paintEarth } from '../art/earthArt';
import type { EarthSeason } from '../scenes/solarSystemLogic';
import { painted } from './craft';
import type { DisposalRegistry } from './shared';

export interface EarthMaps {
  /** Each season is painted the first time it is asked for. */
  season: (season: EarthSeason) => THREE.CanvasTexture;
  night: () => THREE.CanvasTexture;
  clouds: () => THREE.CanvasTexture;
}

export function createEarthMaps(disposal: DisposalRegistry, width = 512): EarthMaps {
  const seasons = new Map<EarthSeason, THREE.CanvasTexture>();
  const height = width / 2;
  return {
    season: (season) => {
      let map = seasons.get(season);
      if (!map) {
        map = painted(disposal, width, height, (ctx) => paintEarth(ctx, season, width, height));
        seasons.set(season, map);
      }
      return map;
    },
    night: () => painted(disposal, 512, 256, (ctx) => paintCityLights(ctx, 512, 256)),
    clouds: () => painted(disposal, 512, 256, (ctx) => paintClouds(ctx, 512, 256)),
  };
}
