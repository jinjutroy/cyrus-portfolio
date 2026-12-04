import type * as THREE from 'three';
import type { Ctx } from './ctx.js';

/** A hill profile: [radius, height] pairs, outside in. */
type Prof = [number, number][];

/** Highways and bridges to three suburb islands, plus the road west to the village. */
export function buildOutskirts(ctx: Ctx) {
  const { T, sc, rnd, add, plain, railM, putG, RA, hwyY, grassM, barkM, leafM, home } = ctx;
  const seg = (t: number, r0: number, r1: number, w: number, m: THREE.Material, lift = 0) => {
    const y0 = hwyY(r0) + lift, y1 = hwyY(r1) + lift, len = Math.hypot(r1 - r0, y1 - y0), rm = (r0 + r1) / 2; const o = new T.Mesh(new T.BoxGeometry(len, .14, w), m);
    o.position.set(Math.cos(t) * rm, (y0 + y1) / 2, Math.sin(t) * rm); o.rotation.set(0, -t, Math.atan2(y1 - y0, r1 - r0)); o.receiveShadow = true; sc.add(o); return o;
  };
  const asphalt = plain(0x41464d, { roughness: .95 }), curb = plain(0xd9d4ca);
  const VOLCANO = 4.6; // this suburb island is a hill village
  const volcanoIsland = (t: number) => {
    const c = Math.cos(t), s = Math.sin(t), at = (r: number, lat: number): [number, number] => [c * r - s * lat, s * r + c * lat];
    const [ix, iz] = at(66, 0), [cx, cz] = at(63, 0), [vx, vz] = at(70.5, 0);
    add(new T.CylinderGeometry(14, 15.5, 2, 40), plain(0xf0d8a8), ix, -.8, iz, false);
    add(new T.CylinderGeometry(12.5, 13.5, 1.4, 40), grassM, ix, .1, iz, false);
    add(new T.CylinderGeometry(2.2, 2.2, .1, 24), asphalt, cx, .84, cz, false); add(new T.CylinderGeometry(1, 1, .3, 16), plain(0x7cc070), cx, .95, cz, false);
    // rolling green hills (was a volcano: it pulled the eye away from the stations)
    const lathe = (pts: Prof, m: THREE.Material, dx = 0, dz = 0) => { const o = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 14), m); o.position.set(vx + dx, .8, vz + dz); o.castShadow = o.receiveShadow = true; sc.add(o); return o; };
    lathe([[6.2, 0], [5.2, .9], [3.6, 2.1], [1.8, 2.8], [.01, 3]], ctx.M(0x6fa85a));
    const big: Prof = [[6.2, 0], [5.2, .9], [3.6, 2.1], [1.8, 2.8], [.01, 3]], small: Prof = [[3.4, 0], [2.6, .8], [1.2, 1.5], [.01, 1.7]];
    lathe(big, ctx.M(0x6fa85a));
    lathe(small, ctx.M(0x7fb866), -s * 3.4 + c * 1.5, c * 3.4 + s * 1.5);
    // woods on the hills: instanced, with their own random numbers so the rest of the island does not move
    {
      const rr = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(777);
      const hAt = (pts: Prof, r: number) => { for (let i = 0; i < pts.length - 1; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1]; if (r <= r0 && r >= r1) return y0 + (y1 - y0) * (r0 - r) / (r0 - r1); } return pts[pts.length - 1][1]; };
      const spots: [number, number, number, number, number][] = [];
      ([[big, 0, 0, 30], [small, -s * 3.4 + c * 1.5, c * 3.4 + s * 1.5, 10]] as [Prof, number, number, number][]).forEach(([pts, dx, dz, n]) => {
        for (let k = 0; k < n; k++) {
          const a = rr() * 6.28, r = Math.sqrt(rr()) * pts[0][0] * .88, x = vx + dx + Math.cos(a) * r, z = vz + dz + Math.sin(a) * r;
          // skip trees inside the other hill
          if (n === 30 && Math.hypot(x - (vx - s * 3.4 + c * 1.5), z - (vz + c * 3.4 + s * 1.5)) < 2.6) continue;
          spots.push([x, .8 + hAt(pts, r), z, .75 + rr() * .5, k % 3]);
        }
      });
      const o = new T.Object3D(), trunk = new T.InstancedMesh(new T.CylinderGeometry(.1, .15, .9, 6), barkM, spots.length);
      spots.forEach(([x, y, z, sc2], i) => { o.position.set(x, y + .4 * sc2, z); o.scale.setScalar(sc2); o.rotation.set(0, 0, 0); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix); });
      trunk.castShadow = true; sc.add(trunk);
      [0, 1, 2].forEach(m => {
        const mine = spots.filter(p => p[4] === m), crown = new T.InstancedMesh(new T.IcosahedronGeometry(.6, 1), leafM[m], mine.length);
        mine.forEach(([x, y, z, sc2], i) => { o.position.set(x, y + 1.15 * sc2, z); o.scale.set(sc2, sc2 * 1.15, sc2); o.rotation.y = i; o.updateMatrix(); crown.setMatrixAt(i, o.matrix); });
        crown.castShadow = true; sc.add(crown);
      });
    }
    // homes on the inner side, facing the roundabout (same 4 homes as a normal suburb)
    [100, 150, 210, 260].forEach(deg => { const A = deg * Math.PI / 180, [x, z] = at(63 + 5.4 * Math.cos(A), 5.4 * Math.sin(A)); const [g] = home(); putG(g, x, z, Math.atan2(cx - x, cz - z)); });
    // trees around the hill foot (same random calls as a normal suburb)
    for (let k = 0; k < 9; k++) {
      const a = rnd() * 7, rr = 2.8 + rnd() * 1.2, aa = t + (a / 7 * 2 - 1) * 2.2, d = 6.6 + (rr - 2.8) * .8, x = vx + Math.cos(aa) * d, z = vz + Math.sin(aa) * d;
      const g = new T.Group(), tr = new T.Mesh(new T.CylinderGeometry(.1, .15, .9, 6), barkM); tr.position.y = .45; g.add(tr);
      const cc = new T.Mesh(new T.IcosahedronGeometry(.55, 1), leafM[k % 3]); cc.position.y = 1.2; g.add(cc); putG(g, x, z, 0);
    }
  };
  RA.forEach(t => {
    ([[13.7, 39], [39, 43], [43, 51], [51, 55], [55, 64]] as [number, number][]).forEach(([a, b]) => {
      seg(t, a, b, 2.2, asphalt);
      if (a >= 39 && b <= 55) [-1.15, 1.15].forEach(off => { const o = seg(t, a, b, .08, curb, .3); o.position.x += -Math.sin(t) * off; o.position.z += Math.cos(t) * off; });
    });
    // centre-line dashes, kept sparse
    for (let r = 14.5; r < 64; r += 3.2) { const m = add(new T.BoxGeometry(.5, .02, .07), railM, Math.cos(t) * r, hwyY(r) + .085, Math.sin(t) * r, false); m.rotation.y = -t; }
    [43, 47, 51].forEach(r => { const h = hwyY(r); add(new T.CylinderGeometry(.35, .45, h + 1, 8), plain(0xcfd4d8), Math.cos(t) * r, h / 2 - .5, Math.sin(t) * r); });
    if (t === Math.PI) { seg(t, 64, 73.2, 2.2, asphalt); add(new T.CylinderGeometry(2, 2, .14, 24), asphalt, Math.cos(t) * 74, .83, Math.sin(t) * 74, false); return; }
    if (t === VOLCANO) { volcanoIsland(t); return; }
    // suburb island
    const cx = Math.cos(t) * 63, cz = Math.sin(t) * 63; add(new T.CylinderGeometry(9.5, 10.5, 2, 32), plain(0xf0d8a8), cx, -.8, cz, false);
    add(new T.CylinderGeometry(8, 8.8, 1.4, 32), grassM, cx, .1, cz, false);
    add(new T.CylinderGeometry(2.2, 2.2, .1, 24), asphalt, cx, .84, cz, false); add(new T.CylinderGeometry(1, 1, .3, 16), plain(0x7cc070), cx, .95, cz, false);
    for (let k = 0; k < 4; k++) {
      const a = (k + .5) / 4 * Math.PI * 2 + t, rr = 5.4, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      { const pth = add(new T.BoxGeometry(2.4, .03, .7), plain(0xc9a77c), cx + Math.cos(a) * 3.3, .84, cz + Math.sin(a) * 3.3, false); pth.rotation.y = -a; }
      if (Math.abs(Math.sin(a - t - Math.PI)) < .3 && Math.cos(a - t - Math.PI) > 0) continue;
      const [g] = home(); putG(g, x, z, Math.atan2(cx - x, cz - z));
    }
    for (let k = 0; k < 9; k++) {
      const a = rnd() * 7, rr = 2.8 + rnd() * 1.2, x = cx + Math.cos(a) * rr * 1.0, z = cz + Math.sin(a) * rr; const g = new T.Group(), tr = new T.Mesh(new T.CylinderGeometry(.1, .15, .9, 6), barkM); tr.position.y = .45; g.add(tr);
      const c = new T.Mesh(new T.IcosahedronGeometry(.55, 1), leafM[k % 3]); c.position.y = 1.2; g.add(c); putG(g, x, z, 0);
    }
  });
}
