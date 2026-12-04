import type { Ctx } from './ctx.js';
import type * as THREE from 'three';
/**
 * Street life on the ground of the main island, so the city reads as a city:
 * sidewalks along the ring road, zebra crossings, rows of parked scooters,
 * street-food stalls and benches around the plaza, and bus stops.
 * Scooters are instanced (one draw call per part). Small props cast no shadows.
 * Uses its own random seed so the rest of the island layout does not move.
 */
export function buildStreets(ctx: Ctx) {
  const { T, sc, plain, railM, darkM, onRoad, onHwy, SUP, SUR, trackPts, placed, LA, PUTS } = ctx;
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(99);
  const Y = .8;
  const flat = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; sc.add(o); return o; };
  // nothing on roads, highways, station clearings, under track pillars, or inside buildings and trees
  const lamps: [number, number][] = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .13; lamps.push([Math.cos(a) * 14.1, Math.sin(a) * 14.1]); }
  const ok = (x: number, z: number, r: number) => !onRoad(x, z, r) && !onHwy(x, z, 1.3 + r) && !SUP.some((q, i) => Math.hypot(q.x - x, q.z - z) < SUR[i] + r)
    && !trackPts.some(p => Math.hypot(p.x - x, p.z - z) < 1.4 + r) && !placed.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] * .85 + r)
    && !lamps.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < .35 + r)
    && !PUTS.some(g => g.parent && (g.userData.bld || g.userData.stb) && Math.hypot(g.position.x - x, g.position.z - z) < (g.userData.stb || 1.2) + r);

  // sidewalks on both sides of the ring road
  const paveM = plain(0xd8d2c6, { roughness: .95 });
  ([[11.7, 12.3], [13.7, 14.45]] as [number, number][]).forEach(([a, b]) => { const o = flat(new T.RingGeometry(a, b, 96), paveM, 0, .812, 0); o.rotation.x = -Math.PI / 2; });

  // zebra crossings over the ring road
  const zebraG = new T.BoxGeometry(1.25, .015, .13);
  // kept sparse: one crossing at every other street, on one side only
  LA.forEach((t, j) => {
    if (j % 2) return;
    const a0 = t + .1;
    for (let k = -1.5; k <= 1.5; k++) { const a = a0 + k * .024; flat(zebraG, railM, Math.cos(a) * 13, .835, Math.sin(a) * 13, -a); }
  });

  // parked scooters, Saigon style: nose to the kerb, in rows on the outer sidewalk
  const bikes: { x: number; z: number; ry: number; c: number }[] = [];
  for (let c = 0; c < 22; c++) {
    const a0 = c / 22 * Math.PI * 2 + .06 + rng() * .08, n = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < n; k++) {
      const a = a0 + k * .026, r = 14.12, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!ok(x, z, .22)) continue;
      bikes.push({ x, z, ry: -a + Math.PI / 2 + (rng() - .5) * .25, c: Math.floor(rng() * 6) });
    }
  }
  if (bikes.length) {
    const cols = [0xe2412f, 0xf4f4f0, 0x2f6fb3, 0x2b2f36, 0xb8bec4, 0xd96aa0].map(c => new T.Color(c).convertSRGBToLinear());
    const parts: [THREE.BufferGeometry, THREE.Material | null, number, number, number][] = [
      [new T.BoxGeometry(.16, .16, .46), null, 0, .22, 0],                       // body, coloured per bike
      [new T.BoxGeometry(.14, .06, .22), plain(0x1d2126), 0, .33, -.06],        // seat
      [new T.CylinderGeometry(.1, .1, .05, 10).rotateZ(Math.PI / 2), darkM, 0, .1, .2],  // front wheel
      [new T.CylinderGeometry(.1, .1, .05, 10).rotateZ(Math.PI / 2), darkM, 0, .1, -.2], // back wheel
      [new T.BoxGeometry(.3, .03, .03), plain(0x9aa5ad, { metalness: .4, roughness: .4 }), 0, .44, .2], // handlebar
    ];
    const bodyM = plain(0xffffff, { roughness: .4 });
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), off = new T.Vector3();
    parts.forEach(([g, m, ox, oy, oz], pi) => {
      const im = new T.InstancedMesh(g, m || bodyM, bikes.length); im.receiveShadow = true;
      bikes.forEach((b, i) => {
        q.setFromAxisAngle(up, b.ry); off.set(ox, oy, oz).applyQuaternion(q);
        m4.compose(new T.Vector3(b.x + off.x, Y + off.y, b.z + off.z), q, one); im.setMatrixAt(i, m4);
        if (!pi) im.setColorAt(i, cols[b.c]);
      });
      sc.add(im);
    });
  }

  // street-food stalls with umbrellas and benches around the plaza
  const umbM = [0xe2412f, 0xffc23d, 0x11896f, 0x2f6fb3].map(c => plain(c, { roughness: .7 })), cartM = plain(0xf2efe8), poleM = plain(0x6b6f75);
  const umbG = new T.ConeGeometry(.75, .35, 8), cartG = new T.BoxGeometry(.7, .5, .4), stoolG = new T.CylinderGeometry(.09, .09, .22, 6);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .35, r = 6.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z, .6)) continue;
    const g = new T.Group(); g.position.set(x, Y, z); g.rotation.y = -a + Math.PI / 2;
    const cart = new T.Mesh(cartG, cartM); cart.position.y = .25; cart.castShadow = true; g.add(cart);
    const pole = new T.Mesh(new T.CylinderGeometry(.025, .025, 1.3, 5), poleM); pole.position.set(.25, .65, 0); g.add(pole);
    const u = new T.Mesh(umbG, umbM[k % 4]); u.position.set(.25, 1.35, 0); u.castShadow = true; g.add(u);
    [-.35, 0, .35].forEach(sx => { const s = new T.Mesh(stoolG, umbM[(k + 1) % 4]); s.position.set(sx, .11, .55); g.add(s); });
    sc.add(g);
  }
  const benchG = new T.BoxGeometry(.9, .08, .3), backG = new T.BoxGeometry(.9, .25, .05), legG = new T.BoxGeometry(.06, .22, .26), woodM = plain(0x9c6b43);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .35 + Math.PI / 8, r = 5.1, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const g = new T.Group(); g.position.set(x, Y + .03, z); g.rotation.y = -a - Math.PI / 2;
    const s = new T.Mesh(benchG, woodM); s.position.y = .24; g.add(s); const b = new T.Mesh(backG, woodM); b.position.set(0, .4, -.13); g.add(b);
    [-.38, .38].forEach(lx => { const l = new T.Mesh(legG, darkM); l.position.set(lx, .11, 0); g.add(l); });
    sc.add(g);
  }

  // bus stops on the outer sidewalk: a roof, a back panel in the line colour and a sign pole
  const shelterM = plain(0x11896f), glassM = plain(0xbfd8e0, { roughness: .2, transparent: true, opacity: .55 });
  let stops = 0;
  for (let k = 0; k < 24 && stops < 4; k++) {
    const a = k / 24 * Math.PI * 2 + .2, r = 14.25, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z, .8)) continue; stops++;
    const g = new T.Group(); g.position.set(x, Y, z); g.rotation.y = -a + Math.PI / 2;
    const roof = new T.Mesh(new T.BoxGeometry(1.5, .07, .55), shelterM); roof.position.y = 1.05; roof.castShadow = true; g.add(roof);
    const back = new T.Mesh(new T.BoxGeometry(1.4, .8, .04), glassM); back.position.set(0, .6, .22); g.add(back);
    [-.7, .7].forEach(px => { const p = new T.Mesh(new T.BoxGeometry(.05, 1.05, .05), darkM); p.position.set(px, .52, .22); g.add(p); });
    const bench = new T.Mesh(new T.BoxGeometry(1, .06, .22), woodM); bench.position.set(0, .3, .1); g.add(bench);
    const sign = new T.Mesh(new T.BoxGeometry(.3, .3, .04), plain(0xffc23d)); sign.position.set(.95, 1.15, -.15); g.add(sign);
    const sp = new T.Mesh(new T.CylinderGeometry(.025, .025, 1.2, 5), darkM); sp.position.set(.95, .6, -.15); g.add(sp);
    sc.add(g);
  }
}
