import type * as THREE from 'three';
import type { Core } from './ctx.js';
import type { Station } from '../types.js';

/** Sea, main island and the elevated track. Station positions come from stations.json anchors. */
export function buildTrack(ctx: Core, stations: Station[]) {
  const { T, M, add } = ctx;
  const water = add(new T.CircleGeometry(200, 64), M(0x5fb7c9, { roughness: .3, metalness: .1 }), 0, -0.6, 0, false); water.rotation.x = -Math.PI / 2;
  add(new T.CylinderGeometry(41, 43, 2, 64), M(0xf0d8a8), 0, -0.8, 0, false);
  const grassMesh = add(new T.CylinderGeometry(38, 40, 1.4, 64), M(0x8fcf7e), 0, 0.1, 0, false);

  const ctrl = ([[-96, 1.6, 10], [-82, 1.6, 2], [-68, 1.8, -6], [-54, 2.6, -3], [-42, 3.6, 2], [-30, 4.2, 5], [-17, 4.4, 13], [-2, 4.4, 17], [12, 4.3, 13], [19, 4.2, 3], [23, 4.2, -9], [30, 4.2, -16], [35.5, 4.1, -9], [36.5, 4, 1], [46, 3.6, 4], [62, 3.1, 2], [74, 2.5, -3], [84, 2, -6]] as [number, number, number][]).map(([x, y, z]) => new T.Vector3(x, y, z));
  const curve = new T.CatmullRomCurve3(ctrl, false, 'catmullrom', 0.5);
  const gapU = 3.8 / curve.getLength(); // spacing between train cars, in curve units
  const SP = curve.getSpacedPoints(3000);
  // each station sits at the track point closest to its anchor [x, z]
  const SU = stations.map(({ anchor: [x, z] }) => { let b = 0, bd = 1e9; SP.forEach((p, j) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = j; } }); return b / 3000; });
  add(new T.TubeGeometry(curve, 300, 0.9, 8, false), M(0x11896f, { roughness: .5 }), 0, 0, 0);
  add(new T.TubeGeometry(curve, 300, 0.25, 6, false), M(0xe8eef0, { metalness: .5, roughness: .3 }), 0, 0.75, 0);
  const PILL: THREE.Mesh[] = [];
  for (let i = 0; i <= 40; i++) { const p = curve.getPointAt(Math.min(i / 40, .999)); if (Math.abs(Math.hypot(p.x, p.z) - 13) < 1.3) continue; PILL.push(add(new T.CylinderGeometry(.07, .1, p.y, 6), M(0xd9dfe2), p.x, p.y / 2, p.z)); }
  const parts = { water, grassMesh, curve, gapU, SU, PILL, trackPts: curve.getSpacedPoints(500) };
  Object.assign(ctx, parts); return parts;
}
