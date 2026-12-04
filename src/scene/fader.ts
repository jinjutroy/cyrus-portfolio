import type { Ctx } from './ctx.js';
import type * as THREE from 'three';

/** A tall building: its own materials, footprint centre and radius, top height and current opacity. */
interface Item { g: THREE.Object3D; mats: THREE.Material[]; x: number; z: number; r: number; top: number; op: number }
/**
 * Fades tall buildings (Landmark 81, glass towers, mid-rise offices) that stand between the
 * camera and the current station, so they never hide the stop the card is talking about.
 * Each tall building gets its own copy of its materials, so fading one leaves the others alone.
 * Call before the material pass in scene/index.ts, so the copies get the same colour treatment.
 */
export function createFader(ctx: Ctx) {
  const { T, PUTS, blds } = ctx;
  const groups = PUTS.filter(g => g.parent && g.userData.tall);
  if (ctx.landmark) groups.push(ctx.landmark);
  const bb = new T.Box3();
  const items = groups.map(g => {
    g.updateMatrixWorld(true); bb.setFromObject(g);
    const mats: THREE.Material[] = [], own = new Map<THREE.Material, THREE.Material>();
    g.traverse(o => {
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh = o as THREE.Mesh;
      const swap = (m: THREE.Material) => { if (!own.has(m)) { const c = m.clone(); own.set(m, c); mats.push(c); if (blds.includes(m as THREE.MeshStandardMaterial)) blds.push(c as THREE.MeshStandardMaterial); } return own.get(m)!; };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
    });
    return { g, mats, x: (bb.min.x + bb.max.x) / 2, z: (bb.min.z + bb.max.z) / 2, r: Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, top: bb.max.y + .5, op: 1 };
  });
  const p = new T.Vector3();
  const blocks = (it: Item, from: THREE.Vector3, to: THREE.Vector3) => {
    for (let k = 1; k < 16; k++) {
      p.lerpVectors(from, to, k / 16);
      if (p.y < it.top && Math.hypot(p.x - it.x, p.z - it.z) < it.r) return true;
    }
    return false;
  };
  /** from: camera position; targets: points that must stay visible (station and train). */
  return (from: THREE.Vector3, targets: THREE.Vector3[], dt: number) => {
    items.forEach(it => {
      const hide = targets.some(t => blocks(it, from, t)), goal = hide ? .18 : 1;
      if (Math.abs(goal - it.op) < .005 && (it.op === 1 || hide)) return;
      it.op += (goal - it.op) * Math.min(1, dt * 6); if (Math.abs(goal - it.op) < .005) it.op = goal;
      const solid = it.op >= .999;
      it.mats.forEach(m => { m.opacity = it.op; m.transparent = !solid; m.depthWrite = solid; });
    });
  };
}
