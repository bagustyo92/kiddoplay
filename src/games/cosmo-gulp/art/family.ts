import type * as THREE from 'three';
import type { CosmoGulpChapterId, PropArchetypeId } from '../types';

/**
 * Builds every variant of one object for one chapter. Return at least two variants for anything
 * that repeats along a street. Each geometry comes from `assemble()` in `toyKit.ts`.
 */
export type ModelBuilder = (chapter: CosmoGulpChapterId) => THREE.BufferGeometry[];
export type FamilyModels = Partial<Record<PropArchetypeId, ModelBuilder>>;
