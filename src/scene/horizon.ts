import type { Ctx } from './ctx.js';
import type * as THREE from 'three';
/**
 * Distant land on the horizon: a flat mainland coast to the north and a few low islands
 * around, with gentle hills. They sit in the fog, so they read as hazy shapes.
 * Uses its own random seed so the rest of the island layout does not move.
 */
export function buildHorizon(ctx: Ctx) {
  const { T, sc, M } = ctx;
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
  // Flat land instead of mountains: low green landmasses with a sand rim and a few gentle hills.
  const green = [M(0x86ad6e), M(0x7aa365), M(0x93b778)], sand = M(0xe2d2a4);
  const land = (x: number, z: number, rad: number) => {
    const rim = new T.Mesh(new T.CylinderGeometry(rad + 1.6, rad + 2.4, 1.2, 18), sand);
    rim.position.set(x, -.3, z); rim.rotation.y = rng() * 6; sc.add(rim);
    const top = new T.Mesh(new T.CylinderGeometry(rad, rad + 1.2, 1.2, 18), green[Math.floor(rng() * 3)]);
    top.position.set(x, -.05, z); top.rotation.y = rng() * 6; sc.add(top);
    // small woods on the flat land, in clumps
    for (let c = 0; c < 3; c++) {
      const ca = rng() * 6.28, cr = rad * (.2 + rng() * .5), cx = x + Math.cos(ca) * cr, cz = z + Math.sin(ca) * cr;
      for (let k = 0; k < 7; k++) { const a = rng() * 6.28, d = rng() * rad * .22; trees.push([cx + Math.cos(a) * d, .55, cz + Math.sin(a) * d]); }
    }
  };
  const trees: [number, number, number][] = [];
  const hill = (x: number, z: number, rad: number, h: number) => {
    const o = new T.Mesh(new T.SphereGeometry(rad, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), green[Math.floor(rng() * 3)]);
    o.scale.y = h / rad; o.position.set(x, .3, z); sc.add(o);
    // trees over the hill, sitting on its curved top
    for (let k = 0; k < 14; k++) { const a = rng() * 6.28, d = Math.sqrt(rng()) * rad * .85; trees.push([x + Math.cos(a) * d, .3 + h * Math.sqrt(1 - (d / rad) ** 2), z + Math.sin(a) * d]); }
  };
  // mainland, north: a long flat coast
  for (let i = 0; i < 16; i++) {
    const a = -2.5 + i / 15 * 1.7 + (rng() - .5) * .08, r = 150 + rng() * 14;
    land(Math.cos(a) * r, Math.sin(a) * r, 18 + rng() * 8);
    if (i % 3 === 1) { const r2 = r + 6; hill(Math.cos(a) * r2, Math.sin(a) * r2, 10 + rng() * 6, 2.5 + rng() * 2); }
  }
  // low islands: [angle, distance, patches]
  ([[.75, 128, 3], [2.2, 132, 2], [3.75, 138, 3], [5.6, 150, 2]] as [number, number, number][]).forEach(([a, r, n]) => {
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    for (let k = 0; k < n; k++) land(cx + (rng() - .5) * 16, cz + (rng() - .5) * 16, 7 + rng() * 5);
    hill(cx, cz, 6 + rng() * 3, 1.5 + rng() * 1.5);
  });
  // all the trees in two instanced meshes (round and pointed crowns), cheap enough for phones
  const kinds: [THREE.BufferGeometry, THREE.Material][] = [[new T.IcosahedronGeometry(1, 0), M(0x4f8a4a)], [new T.ConeGeometry(.9, 2.4, 6), M(0x3f7a48)]];
  kinds.forEach(([g, mat], j) => {
    const list = trees.filter((_, i) => i % 2 === j), im = new T.InstancedMesh(g, mat, list.length), o = new T.Object3D();
    list.forEach(([x, y, z], i) => { const s = 1.1 + rng() * .9; o.position.set(x, y + (j ? 1.1 : .8) * s, z); o.scale.set(s, s * (j ? 1 : 1.2), s); o.rotation.y = rng() * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    sc.add(im);
  });
}
