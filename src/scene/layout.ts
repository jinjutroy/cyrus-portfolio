import type * as THREE from 'three';
import type { Core, Track } from './ctx.js';
import type { Station } from '../types.js';

/** A road sample: centre, half width, and dw for driveways (the audit ignores those). */
export interface RoadPt { x: number; z: number; h: number; dw?: number }
type XZ = { x: number; z: number };

/**
 * Placement rules shared by every builder: roads, rings, highways, station clearings,
 * and checks so nothing is built on a road, the track or another object.
 */
export function createLayout(ctx: Core & Track, stations: Station[]) {
  const { T, sc, curve, SU, trackPts } = ctx;
  const placed: [number, number, number][] = [];                    // [x, z, radius] of everything placed so far
  const RA = [.45, 1.9, 4.6, Math.PI];  // highway angles (the last one leads to the village)
  const onHwy = (x: number, z: number, w: number) => RA.some(t => { const c = Math.cos(t), sn = Math.sin(t), al = x * c + z * sn; if (t === Math.PI && al > 72 && Math.hypot(x + 74, z) < 2 + w - 1.1) return true; return al > 12 && al < (t === Math.PI ? 73.2 : 64.5) && Math.abs(-x * sn + z * c) < w; });
  const SUP = SU.map(u => curve.getPointAt(u)), SUR = stations.map(s => s.clearRadius);
  const LA: number[] = []; for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2 + .26; if (!RA.some(a => Math.abs(Math.atan2(Math.sin(t - a), Math.cos(t - a))) < .3)) LA.push(t); }
  const ROADS: RoadPt[] = [];
  const onRoad = (x: number, z: number, r: number) => ROADS.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.h + r) ** 2);
  const onLocal = (x: number, z: number, w: number) => onRoad(x, z, w - .5);
  const ribbon = (pts: XZ[], w: number, y: number, m: THREE.Material, dw?: number) => {
    const pos: number[] = [], idx: number[] = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l * w / 2, nz = tx / l * w / 2;
      pos.push(p.x + nx, y, p.z + nz, p.x - nx, y, p.z - nz); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } ROADS.push({ x: p.x, z: p.z, h: w / 2, dw });
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.receiveShadow = true; sc.add(o); return o;
  };
  const RINGS: [number, number][] = [[13, 1.4], [21.5, 1.2], [29.5, 1.1]];
  const slotOK = (x: number, z: number, rr: number) => !SUP.some((q, i) => Math.hypot(q.x - x, q.z - z) < SUR[i] + rr) && !onHwy(x, z, 1.3 + rr * .8) && !onLocal(x, z, .6 + rr * .8) && !trackPts.some(p => Math.hypot(p.x - x, p.z - z) < 3.2 + rr * .5) && !placed.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rr);
  const free = (x: number, z: number, rad: number) => !RINGS.some(([R, W]) => Math.abs(Math.hypot(x, z) - R) < W / 2 + .4 + rad * .6) && !onLocal(x, z, .7 + rad * .6) && !SUP.some((q, i) => Math.hypot(q.x - x, q.z - z) < SUR[i] + rad) && !onHwy(x, z, 1.6 + rad * .6) && Math.abs(Math.hypot(x, z) - 13) > 1.2 + rad * .6 && !trackPts.some(p => Math.hypot(p.x - x, p.z - z) < 3.6 + rad * .5) && !placed.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad);
  const hwyY = (r: number) => r < 39 ? .83 : r < 43 ? .83 + (r - 39) / 4 * 1.4 : r < 51 ? 2.23 : r < 55 ? 2.23 - (r - 51) / 4 * 1.4 : .83;
  const parts = { placed, RA, onHwy, SUP, SUR, LA, ROADS, onRoad, onLocal, ribbon, RINGS, slotOK, free, hwyY };
  Object.assign(ctx, parts); return parts;
}
