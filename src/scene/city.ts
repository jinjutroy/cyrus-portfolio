import type * as THREE from 'three';
import type { Core, Track, Layout, Buildings } from './ctx.js';
import type { Kind } from './buildings.js';

/** Main island: streets, building rows, plaza, trees, palms, ring road, street lamps, boats. */
export function buildCity(ctx: Core & Track & Layout & Buildings) {
  const { T, sc, rnd, add, plain, railM, darkM, putG, bx, blds, placed, ROADS, LA, ribbon, slotOK, free, tower, tube, home, midrise, SUP } = ctx;
  // buildings in rows along the streets, each facing its road
  {
    const concrete = plain(0xa9aeb3, { roughness: .95 }), dirt = plain(0xc9a77c, { roughness: 1 });
    ([[21.5, 1.2, concrete], [29.5, 1.1, dirt]] as [number, number, THREE.Material][]).forEach(([R, W, m]) => { const g = add(new T.RingGeometry(R - W / 2, R + W / 2, 96), m, 0, .815, 0, false); g.rotation.x = -Math.PI / 2; for (let k = 0; k < Math.ceil(R * 2 * Math.PI / .6); k++) { const a = k * .6 / R; ROADS.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, h: W / 2 }); } });
    for (let k = 0; k < 137; k++) { const a = k / 137 * Math.PI * 2; ROADS.push({ x: Math.cos(a) * 13, z: Math.sin(a) * 13, h: .7 }); }
    LA.forEach((t, j) => { const pts: { x: number; z: number }[] = []; for (let r = 13.6; r <= 33.6; r += .5) { const a = t + (j % 2 ? 1 : -1) * .075 * Math.sin((r - 13.6) / 20 * Math.PI); pts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r }); } ribbon(pts, 1, .82, concrete); });
    const fill = innerWidth < 700 ? .5 : .68;
    const SLOTS: [number, number, Kind[], number][] = [[9.6, 1, [tower], 5.6], [16, 0, [tube], 2.5], [19.2, 1, [tube], 2.5], [24.1, 0, [tube, tube, home], 2.9], [27.3, 1, [home], 3.3], [31.8, 0, [home], 3.6]];
    SLOTS.forEach(([r, out, kinds, sp]) => {
      const n = Math.floor(2 * Math.PI * r / sp);
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, rr = sp * .47;
        if (!slotOK(x, z, rr)) continue; if (rnd() > ([1, 2, 3].some(i => Math.hypot(SUP[i].x - x, SUP[i].z - z) < 12) ? .92 : fill)) { placed.push([x, z, rr * .6]); continue; }
        // near the work stations (junior years, Gameloft, Knorex) the city is taller: homes become mid-rise offices
        const kind = kinds[Math.floor(rnd() * kinds.length)], busy = [1, 2, 3].some(i => Math.hypot(SUP[i].x - x, SUP[i].z - z) < 12);
        const [g] = (busy && kind === home ? midrise : kind)(); placed.push([x, z, rr]); putG(g, x, z, out ? Math.atan2(x, z) : Math.atan2(-x, -z));
      }
    });
    add(new T.CylinderGeometry(5.5, 5.5, .06, 40), plain(0xe6dfd2), 0, .83, 0, false); // plaza
    placed.push([0, 0, 5.6]);
  }
  // trees and palms
  const leafM = [plain(0x3f9a4e), plain(0x4fae5a), plain(0x2f8a45)], barkM = plain(0x7a5236, { roughness: 1 });
  for (let i = 0; i < 150; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 36.5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, .9)) continue; placed.push([x, z, .9]);
    const g = new T.Group(), th = 1 + rnd() * .6; const tr = new T.Mesh(new T.CylinderGeometry(.12, .18, th, 7), barkM); tr.position.y = th / 2; g.add(tr);
    for (let k = 0; k < 3; k++) { const c = new T.Mesh(new T.IcosahedronGeometry(.65 + rnd() * .35, 1), leafM[k]); c.position.set((rnd() - .5) * .7, th + .35 + k * .3, (rnd() - .5) * .7); g.add(c); }
    putG(g, x, z, 0);
  }
  const palmLeaf = new T.BoxGeometry(.28, .04, 1.6); palmLeaf.translate(0, 0, .8);
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2 + rnd() * .1, r = 39.3 + rnd() * 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r, g = new T.Group(), h = 2.4 + rnd() * 1;
    const tr = new T.Mesh(new T.CylinderGeometry(.1, .16, h, 7), plain(0x9c7a55)); tr.position.y = h / 2; tr.rotation.z = .15; g.add(tr);
    for (let k = 0; k < 7; k++) { const l = new T.Mesh(palmLeaf, leafM[k % 3]); l.position.set(.18, h, 0); l.rotation.set(.45, k / 7 * Math.PI * 2, 0, 'YXZ'); g.add(l); }
    putG(g, x, z, rnd() * 6).position.y = .1;
  }
  // ring road with lane marks and street lamps
  const road = add(new T.RingGeometry(12.3, 13.7, 72), darkM, 0, .82, 0, false); road.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, m = add(new T.BoxGeometry(.08, .02, .5), railM, Math.cos(a) * 13, .84, Math.sin(a) * 13, false); m.rotation.y = -a; }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + .13, x = Math.cos(a) * 14.1, z = Math.sin(a) * 14.1, g = new T.Group(); bx(g, .07, 1.8, .07, darkM, 0, .9, 0); bx(g, .5, .05, .05, darkM, -.22, 1.8, 0);
    const hm = new T.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd890, emissiveIntensity: 0 }); blds.push(hm); bx(g, .22, .1, .16, hm, -.42, 1.76, 0); putG(g, x, z, -a);
  }
  // boats
  const boats: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const g = new T.Group(), hc = [0xe2412f, 0x2f6fb3, 0xffc23d, 0x11896f][i];
    const hull = new T.Mesh(new T.CylinderGeometry(.8, .5, 3.2, 4, 1), plain(hc)); hull.rotation.x = Math.PI / 2; hull.rotation.y = Math.PI / 4; hull.scale.set(1, 1, .45); hull.position.y = .2; g.add(hull);
    bx(g, .8, .6, 1, plain(0xf6f6f2), 0, .75, -.2); const a = i / 4 * Math.PI * 2 + .6, r = 46.5 + i * .4; g.position.set(Math.cos(a) * r, -.4, Math.sin(a) * r); g.rotation.y = -a; g.userData = { a, r }; sc.add(g); boats.push(g);
  }
  const parts = { leafM, barkM, palmLeaf, boats };
  Object.assign(ctx, parts); return parts;
}
