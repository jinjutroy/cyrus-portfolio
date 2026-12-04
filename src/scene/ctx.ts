import type * as THREE from 'three';
import type { createCore } from './core.js';
import type { buildTrack } from './track.js';
import type { createLayout } from './layout.js';
import type { createBuildings } from './buildings.js';
import type { buildCity } from './city.js';
import type { buildTrain } from './train.js';
import type { CameraView } from './camera.js';

/**
 * The shared scene context. Builders run in a fixed order and each adds its parts,
 * so the early builders take only what exists when they run (Core, then Core & Track, ...)
 * and the later ones take the whole Ctx.
 */
export type Core = ReturnType<typeof createCore>;
export type Track = ReturnType<typeof buildTrack>;
export type Layout = ReturnType<typeof createLayout>;
export type Buildings = ReturnType<typeof createBuildings>;
export type City = ReturnType<typeof buildCity>;

/** A point on a village lane: t 0..1 along the lane, sd the side of the lane (-1 or 1). */
export type LanePath = (t: number, sd: number) => { x: number; z: number };

/** Parts added after the city, by the builders listed in scene/index.ts. */
export interface Late {
  VPATHS: LanePath[];
  roadHit: (x: number, z: number, m: number) => boolean;
  placeNear: (o: THREE.Object3D, p: THREE.Vector3, side: THREE.Vector3, w: number, d: number, d0: number) => void;
  landmark: THREE.Group;
  /** airport apron, where the plane waits */
  AP: THREE.Vector3;
  plane: { update(go: boolean, dt: number): void };
  patrol: THREE.Object3D[];
  trainLamp: THREE.PointLight;
  train: ReturnType<typeof buildTrain>;
  view: CameraView;
}

export type Ctx = Core & Track & Layout & Buildings & City & Late;
