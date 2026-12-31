import type * as THREE from 'three';
import { PROP_SPECS } from '../catalog';
import type { CosmoGulpChapterId, PropArchetypeId } from '../types';
import { BUILDINGS } from './buildings';
import { FIGURES } from './figures';
import { LANDMARKS } from './landmarks';
import { NATURE } from './nature';
import { PICKUPS } from './pickups';
import { STREET } from './street';
import { TOYS } from './toys';
import { VEHICLES } from './vehicles';
import type { FamilyModels } from './family';
import { PAINT, assemble, toyBox } from './toyKit';

const MODELS: FamilyModels = { ...STREET, ...NATURE, ...TOYS, ...FIGURES, ...VEHICLES, ...PICKUPS, ...BUILDINGS, ...LANDMARKS };
const cache = new Map<string, readonly THREE.BufferGeometry[]>();

/** Geometry variants for an object. Built once per session, reused by every stage. */
export function getPropGeometries(id: PropArchetypeId, chapter: CosmoGulpChapterId): readonly THREE.BufferGeometry[] {
  const key = `${chapter}/${id}`;
  let list = cache.get(key);
  if (!list) {
    const s = PROP_SPECS[id];
    list = MODELS[id]?.(chapter) ?? [assemble([{ geo: toyBox(s.halfX * 2, s.height, s.halfZ * 2), paint: PAINT.PRIMARY }])];
    for (const g of list) g.userData.sharedPool = true;
    cache.set(key, list);
  }
  return list;
}
