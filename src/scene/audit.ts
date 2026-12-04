import type { Ctx } from './ctx.js';

/** Removes anything that ended up on a road, and finds a clear spot for station buildings. */
export function runAudit(ctx: Ctx) {
  const { T, sc, PUTS, PILL, ROADS, RINGS, onHwy, trackPts } = ctx;
  const roadHit = (x: number, z: number, m: number) => ROADS.some(p => !p.dw && (p.x - x) ** 2 + (p.z - z) ** 2 < (p.h + m) ** 2) || onHwy(x, z, 1.1 + m) || RINGS.some(([R, W]) => Math.hypot(x, z) < 40 && Math.abs(Math.hypot(x, z) - R) < W / 2 + m);
  const bb = new T.Box3(); let gone = 0;
  PUTS.forEach(g => {
    if (!g.parent) return; let bad = false;
    if (g.userData.bld) {
      const ry = g.rotation.y; g.rotation.y = 0; g.updateMatrixWorld(true); bb.setFromObject(g); g.rotation.y = ry; g.updateMatrixWorld(true);
      const c = Math.cos(ry), sn = Math.sin(ry);
      for (let i = 0; i <= 4 && !bad; i++) for (let j = 0; j <= 4 && !bad; j++) {
        const lx = bb.min.x + .1 + (bb.max.x - bb.min.x - .2) * i / 4 - g.position.x, lz = bb.min.z + .1 + (bb.max.z - bb.min.z - .2) * j / 4 - g.position.z;
        const x = g.position.x + lx * c + lz * sn, z = g.position.z - lx * sn + lz * c; if (roadHit(x, z, .05) || trackPts.some(p => p.y < 2.6 && (p.x - x) ** 2 + (p.z - z) ** 2 < 1.2)) bad = true;
      }
    } else bad = roadHit(g.position.x, g.position.z, .25);
    if (bad) { sc.remove(g); gone++; }
  });
  PILL.forEach(o => { if (roadHit(o.position.x, o.position.z, .1)) { sc.remove(o); gone++; } });
  if (import.meta.env.DEV) console.log('[audit] removed', gone);
  ctx.roadHit = roadHit;
}

export function createPlaceNear(ctx: Ctx): Ctx['placeNear'] {
  const { sc, PUTS, putG, trackPts } = ctx;
  const fpClear = (x: number, z: number, ry: number, w: number, d: number) => {
    const c = Math.cos(ry), sn = Math.sin(ry);
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const lx = (i / 6 - .5) * w, lz = (j / 6 - .5) * d, X = x + lx * c + lz * sn, Z = z - lx * sn + lz * c;
      if (ctx.roadHit(X, Z, .15) || trackPts.some(p => (p.x - X) ** 2 + (p.z - Z) ** 2 < 1.6) || Math.hypot(X, Z) < 5.8) return false;
    }
    return true;
  };
  // put object o near track point p, on either side, clearing small things in its footprint
  return (o, p, side, w, d, d0) => {
    const sd = side.clone().setY(0).normalize(), tg = { x: sd.z, z: -sd.x };
    for (const dist of [d0, d0 + 1, d0 + 2, d0 + 3.5]) for (const sg of [-1, 1]) for (const al of [0, 2, -2, 4, -4, 6, -6]) {
      const x = p.x + sd.x * dist * sg + tg.x * al, z = p.z + sd.z * dist * sg + tg.z * al, ry = Math.atan2(p.x - x, p.z - z);
      if (fpClear(x, z, ry, w, d)) {
        const c = Math.cos(ry), sn = Math.sin(ry);
        PUTS.forEach(g => { if (!g.parent || g === o) return; const dx = g.position.x - x, dz = g.position.z - z, lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.abs(lx) < w / 2 + 1.4 && Math.abs(lz) < d / 2 + 1.4) sc.remove(g); });
        putG(o, x, z, ry); return;
      }
    }
    console.warn('[place] no clear spot');
  };
}
