import type { Ctx } from './ctx.js';
import type * as THREE from 'three';
/**
 * Small city parks on the main island, and a ferry pier with a ferry that shuttles
 * across the water to the north-west suburb island.
 * Uses its own random seed so the rest of the island layout does not move.
 */
export function buildParks(ctx: Ctx) {
  const { T, sc, plain, darkM, onRoad, onHwy, SUP, SUR, trackPts, placed, PUTS, leafM, barkM, RA } = ctx;
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(314);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = sc, cast = false) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };

  // ---- parks: pick open spots between the streets, away from stations, the track and the busy work district
  const R = 2.7;
  const clearOf = (x: number, z: number) => !onRoad(x, z, R) && !onHwy(x, z, 1.5 + R) && !SUP.some((q, i) => Math.hypot(q.x - x, q.z - z) < SUR[i] + R + 1)
    && !trackPts.some(p => Math.hypot(p.x - x, p.z - z) < 2.5 + R) && ![1, 2, 3].some(i => Math.hypot(SUP[i].x - x, SUP[i].z - z) < 12)
    && !PUTS.some(g => g.parent && g.userData.stb && Math.hypot(g.position.x - x, g.position.z - z) < g.userData.stb + R)
    && Math.abs(Math.hypot(x, z) - 13) > 2.2 + R;
  // cost: how many buildings would have to go to make room
  const inside = (x: number, z: number, pad: number) => PUTS.filter(g => g.parent && Math.hypot(g.position.x - x, g.position.z - z) < R + pad);
  const cands: { x: number; z: number; cost: number }[] = [];
  for (let k = 0; k < 500; k++) {
    const a = rng() * Math.PI * 2, r = 16 + rng() * 19, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clearOf(x, z)) continue;
    cands.push({ x, z, cost: inside(x, z, .6).filter(g => g.userData.bld).length + rng() * .5 });
  }
  cands.sort((a, b) => a.cost - b.cost);
  const parks: { x: number; z: number; cost: number }[] = [];
  for (const c of cands) { if (parks.length >= 3) break; if (parks.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 18)) continue; parks.push(c); }

  const lawnM = plain(0x7fc46e, { roughness: 1 }), pathM = plain(0xe3d3b0, { roughness: 1 }), pondM = plain(0x5aa9c4, { roughness: .25, metalness: .1 });
  const flowerM = [0xe2412f, 0xffc23d, 0xd96aa0, 0xf4f4f0].map(c => plain(c));
  const benchM = plain(0x9c6b43), hedgeM = plain(0x3f8f4a);
  parks.forEach(({ x, z }, n) => {
    inside(x, z, .6).forEach(g => sc.remove(g));      // make room
    placed.push([x, z, R + .3]);
    const g = new T.Group(); g.position.set(x, .8, z); g.rotation.y = rng() * Math.PI; sc.add(g);
    mesh(new T.CylinderGeometry(R, R, .06, 32), lawnM, 0, .03, 0, g);
    const ring = mesh(new T.RingGeometry(R * .55, R * .55 + .38, 32), pathM, 0, .065, 0, g); ring.rotation.x = -Math.PI / 2;
    // two paths crossing the park
    [0, Math.PI / 2].forEach(a => { const p = mesh(new T.BoxGeometry(R * 2 - .2, .02, .38), pathM, 0, .066, 0, g); p.rotation.y = a; });
    if (n % 2 === 0) { mesh(new T.CylinderGeometry(R * .38, R * .38, .03, 24), pondM, 0, .08, 0, g); }
    else { // little fountain
      mesh(new T.CylinderGeometry(.6, .7, .2, 16), plain(0xd9d4ca), 0, .16, 0, g);
      mesh(new T.CylinderGeometry(.48, .48, .03, 16), pondM, 0, .27, 0, g);
      mesh(new T.CylinderGeometry(.08, .1, .5, 8), plain(0xd9d4ca), 0, .45, 0, g);
    }
    // trees in the four quarters, benches on the path ring, flower beds by the entrances
    for (let q = 0; q < 4; q++) {
      const a = q / 4 * Math.PI * 2 + Math.PI / 4, tx = Math.cos(a) * R * .78, tz = Math.sin(a) * R * .78;
      mesh(new T.CylinderGeometry(.1, .14, .8, 6), barkM, tx, .4, tz, g, true);
      mesh(new T.IcosahedronGeometry(.62 + rng() * .2, 1), leafM[q % 3], tx, 1.1, tz, g, true);
      const ba = q / 4 * Math.PI * 2 + .45, bx = Math.cos(ba) * (R * .55 + .7), bz = Math.sin(ba) * (R * .55 + .7);
      const b = mesh(new T.BoxGeometry(.7, .08, .26), benchM, bx, .25, bz, g); b.rotation.y = -ba + Math.PI / 2;
      const fa = q / 4 * Math.PI * 2, fx = Math.cos(fa) * (R - .45), fz = Math.sin(fa) * (R - .45);
      for (let f = -1; f <= 1; f += 2) mesh(new T.BoxGeometry(.32, .14, .32), flowerM[(q + n) % 4], fx + Math.sin(fa) * f * .45, .1, fz - Math.cos(fa) * f * .45, g);
    }
    // low hedge around the edge with gaps at the four paths
    for (let k = 0; k < 16; k++) {
      const a = (k + .5) / 16 * Math.PI * 2; if (k % 4 === 0 || k % 4 === 3) continue;
      const h = mesh(new T.BoxGeometry(.9, .28, .22), hedgeM, Math.cos(a) * (R - .12), .17, Math.sin(a) * (R - .12), g); h.rotation.y = -a + Math.PI / 2;
    }
  });

  // ---- civic buildings: hospital, school with a dormitory next door, and a quiet cemetery near the shore
  const findSpot = (rad: number, rmin: number, rmax: number) => {
    const ok = (x: number, z: number) => !onRoad(x, z, rad) && !onHwy(x, z, 1.5 + rad) && !SUP.some((q, i) => Math.hypot(q.x - x, q.z - z) < SUR[i] + rad + 1)
      && !trackPts.some(p => Math.hypot(p.x - x, p.z - z) < 2.5 + rad) && !PUTS.some(g => g.parent && g.userData.stb && Math.hypot(g.position.x - x, g.position.z - z) < g.userData.stb + rad)
      && !placed.some(q => q[2] > 2 && Math.hypot(q[0] - x, q[1] - z) < q[2] + rad) && Math.abs(Math.hypot(x, z) - 13) > 2.2 + rad && Math.hypot(x, z) + rad < 38;
    let best: { x: number; z: number; a: number; cost: number } | null = null;
    for (let k = 0; k < 400; k++) {
      const a = rng() * Math.PI * 2, r = rmin + rng() * (rmax - rmin), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!ok(x, z)) continue;
      const cost = PUTS.filter(g => g.parent && g.userData.bld && Math.hypot(g.position.x - x, g.position.z - z) < rad + .6).length + rng() * .3;
      if (!best || cost < best.cost) best = { x, z, a, cost };
    }
    if (!best) { if (import.meta.env.DEV) console.warn('[civic] no spot for radius', rad); return null; }
    const b = best; PUTS.forEach(g => { if (g.parent && !g.userData.stb && Math.hypot(g.position.x - b.x, g.position.z - b.z) < rad + .6) sc.remove(g); });
    placed.push([best.x, best.z, rad]);
    const g = new T.Group(); g.position.set(best.x, .8, best.z); g.rotation.y = Math.atan2(-best.x, -best.z); sc.add(g); // front (+z) faces the city centre
    return g;
  };
  const { facade, roofM, railM } = ctx;
  const block = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const walls = (col: string, floors: number, cols: number, kind: 0 | 1 | 2) => { const f = facade(col, floors, cols, kind); return [f, f, roofM, roofM, f, f]; };
  // hospital: white block with a red cross, a lower wing and a rooftop helipad
  { const g = findSpot(3.2, 15, 30); if (g) {
    block(g, 4.2, 3.4, 2.6, walls('#f3f5f6', 5, 7, 0), 0, 1.7, -.2); block(g, 2.2, 1.6, 1.8, walls('#f3f5f6', 2, 3, 0), 2.6, .8, .2);
    block(g, 4.3, .15, 2.7, plain(0x2f6fb3), 0, 3.47, -.2);
    const cr = plain(0xe2412f); block(g, 1, 1, .08, plain(0xffffff), 0, 2.7, 1.16); block(g, .7, .2, .1, cr, 0, 2.7, 1.18); block(g, .2, .7, .1, cr, 0, 2.7, 1.18);
    block(g, 1.6, .3, .9, plain(0xe8eef2), 0, .15, 1.6); block(g, 1.8, .08, 1.1, cr, 0, .8, 1.6); [-.8, .8].forEach(px => block(g, .08, .8, .08, plain(0xd0d5d9), px, .4, 2.05));
    const pad = new T.Mesh(new T.CylinderGeometry(.9, .9, .05, 20), plain(0x3a3f45)); pad.position.set(-1, 3.57, -.4); g.add(pad);
    const ring = new T.Mesh(new T.RingGeometry(.6, .7, 20), plain(0xffffff)); ring.rotation.x = -Math.PI / 2; ring.position.set(-1, 3.6, -.4); g.add(ring);
  } }
  // school: two-storey building in warm yellow, a yard and a flag; the dormitory stands next to it
  { const g = findSpot(3.8, 16, 35); if (g) {
    block(g, 4.6, 2, 1.8, walls('#f6dc8c', 2, 8, 1), 0, 1, -1.1); block(g, 1.6, 2, 2.6, walls('#f6dc8c', 2, 3, 1), -2.1, 1, .5);
    block(g, 4.8, .15, 2, plain(0xb5523b), 0, 2.07, -1.1); block(g, 1.8, .15, 2.8, plain(0xb5523b), -2.1, 2.07, .5);
    block(g, 3, .03, 2.4, plain(0xc9a77c), .9, .03, 1.1); // yard
    block(g, .05, 2.2, .05, plain(0xd0d5d9), 2.3, 1.1, 2); block(g, .6, .4, .02, plain(0xe2412f), 2.6, 2, 2);
    const star = block(g, .14, .14, .025, plain(0xffc23d), 2.6, 2, 2.015); star.rotation.z = Math.PI / 4;
    // dormitory: four floors with balconies, behind the school yard
    const dm = walls('#cfe3f5', 4, 4, 1), d = new T.Group(); d.position.set(3, 0, -.4); d.rotation.y = -Math.PI / 2; g.add(d);
    block(d, 3.2, 3.6, 1.6, dm, 0, 1.8, 0); block(d, 3.3, .15, 1.7, roofM, 0, 3.67, 0);
    for (let f = 1; f < 4; f++) { block(d, 3, .06, .35, railM, 0, f * .9, .97); block(d, 3, .22, .03, railM, 0, f * .9 + .14, 1.14); }
  } }
  // cemetery: a walled lawn with rows of small headstones and dark cypress trees, near the shore
  { const g = findSpot(3, 31, 36.5); if (g) {
    block(g, 5.2, .05, 4.2, plain(0x6fae63, { roughness: 1 }), 0, .03, 0);
    const wallM = plain(0xd9d4ca); [[0, -2.1, 5.2, .1], [-2.6, 0, .1, 4.2], [2.6, 0, .1, 4.2], [-1.6, 2.1, 2, .1], [1.6, 2.1, 2, .1]].forEach(([x, z, w, d]) => block(g, w, .35, d, wallM, x, .2, z));
    const stoneM = plain(0xb8bec4);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const st = block(g, .3, .4 + (c % 2) * .1, .1, stoneM, -1.9 + c * .75, .25, -1.3 + r * .95); st.castShadow = false; }
    const cyM = plain(0x2f6b3f); [[-2.2, 1.7], [2.2, 1.7], [-2.2, -1.7], [2.2, -1.7]].forEach(([x, z]) => { const c = new T.Mesh(new T.ConeGeometry(.3, 1.8, 7), cyM); c.position.set(x, .95, z); c.castShadow = true; g.add(c); });
  } }

  // ---- gas station by the ring road, near the centre: canopy over two pumps and a small shop
  {
    const GR = 2.3, gc = [];
    for (let k = 0; k < 300; k++) {
      const a = rng() * Math.PI * 2, r = 16.3 + rng() * 1.8, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (onRoad(x, z, GR) || onHwy(x, z, 1.5 + GR) || SUP.some((q, i) => Math.hypot(q.x - x, q.z - z) < SUR[i] + GR + 1) || trackPts.some(p => Math.hypot(p.x - x, p.z - z) < 2.5 + GR)
        || placed.some(q => q[2] > R && Math.hypot(q[0] - x, q[1] - z) < q[2] + GR)) continue;
      gc.push({ x, z, a, cost: PUTS.filter(g => g.parent && g.userData.bld && Math.hypot(g.position.x - x, g.position.z - z) < GR + .6).length });
    }
    gc.sort((p, q) => p.cost - q.cost);
    const s0 = gc[0];
    if (s0) {
      PUTS.forEach(g => { if (g.parent && Math.hypot(g.position.x - s0.x, g.position.z - s0.z) < GR + .6) sc.remove(g); });
      placed.push([s0.x, s0.z, GR]);
      const g = new T.Group(); g.position.set(s0.x, .8, s0.z); g.rotation.y = -s0.a - Math.PI / 2; sc.add(g); // forecourt faces the ring road
      mesh(new T.BoxGeometry(4.2, .04, 3.6), plain(0xb9bcc0, { roughness: .95 }), 0, .02, 0, g);
      const red = plain(0xe2412f), white = plain(0xf4f4f0);
      mesh(new T.BoxGeometry(3, .22, 1.9), white, 0, 1.55, .5, g, true);
      mesh(new T.BoxGeometry(3.04, .1, 1.94), red, 0, 1.47, .5, g);
      [[-1.2, -.2], [1.2, -.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([px, pz]) => mesh(new T.BoxGeometry(.12, 1.45, .12), white, px, .72, pz, g));
      [-.6, .6].forEach(px => {
        mesh(new T.BoxGeometry(.3, .6, .22), white, px, .32, .5, g, true);
        mesh(new T.BoxGeometry(.31, .14, .23), red, px, .55, .5, g);
        mesh(new T.BoxGeometry(.2, .12, .02), plain(0x24333a), px, .42, .62, g);
      });
      // shop at the back with a tall price sign
      mesh(new T.BoxGeometry(2.2, 1, 1), plain(0xe8eef2), .8, .5, -1.2, g, true);
      mesh(new T.BoxGeometry(2.3, .12, 1.1), red, .8, 1.06, -1.2, g);
      mesh(new T.BoxGeometry(1.2, .5, .02), plain(0x24333a, { roughness: .2 }), .8, .45, -.69, g);
      mesh(new T.BoxGeometry(.1, 2.1, .1), darkM, -1.7, 1.05, -1.4, g);
      mesh(new T.BoxGeometry(.6, .7, .1), red, -1.7, 2.1, -1.4, g, true);
      mesh(new T.BoxGeometry(.5, .25, .11), plain(0xffc23d), -1.7, 2.2, -1.4, g);
    }
  }

  // ---- ferry pier on the north-west shore and a small landing on the suburb island across the water
  const PA = 2.55, sub = RA.find(t => Math.abs(t - 1.9) < .01) ?? 1.9;
  const dir = (a: number) => new T.Vector3(Math.cos(a), 0, Math.sin(a));
  const woodM = plain(0xa8784a, { roughness: .9 }), postM = plain(0x6e4a2c);
  const pier = (base: THREE.Vector3, out: THREE.Vector3, len: number) => {   // base: point on the shore, out: unit direction toward the water
    const g = new T.Group(); g.position.copy(base); g.rotation.y = Math.atan2(out.x, out.z); sc.add(g);
    mesh(new T.BoxGeometry(1.6, .14, len), woodM, 0, .35, len / 2, g);
    for (let k = 0; k <= len; k += 2) [-.72, .72].forEach(px => mesh(new T.CylinderGeometry(.07, .07, 1.3, 6), postM, px, -.2, k, g));
    // waiting shelter at the end, with a yellow sign
    mesh(new T.BoxGeometry(1.4, .07, 1.1), plain(0x11896f), 0, 1.45, len - .9, g, true);
    [-.6, .6].forEach(px => mesh(new T.BoxGeometry(.06, 1, .06), darkM, px, .92, len - .5, g));
    mesh(new T.BoxGeometry(.8, .3, .05), plain(0xffc23d), 0, 1.75, len - .9, g);
    return base.clone().addScaledVector(out, len + 1.3); // where the ferry docks
  };
  const homeOut = dir(PA), home = dir(PA).multiplyScalar(40.6);
  PUTS.forEach(g => { if (g.parent && Math.hypot(g.position.x - home.x, g.position.z - home.z) < 2) sc.remove(g); }); // palms in the way
  const dockA = pier(home, homeOut, 3.5);
  // the landing on the suburb island faces the pier, off to the side of the highway that also lands there
  const sc0 = dir(sub).multiplyScalar(63), toPier = dockA.clone().sub(sc0).setY(0).normalize();
  const dockB = pier(sc0.clone().addScaledVector(toPier, 9.7), toPier, 3);

  // the ferry: white hull, blue stripe, cabin with a red roof
  const ferry = new T.Group(); sc.add(ferry);
  const hull = mesh(new T.BoxGeometry(1.5, .5, 3.2), plain(0xf4f4f0, { roughness: .5 }), 0, .1, 0, ferry, true);
  mesh(new T.BoxGeometry(1.54, .14, 3.24), plain(0x2f6fb3), 0, .28, 0, ferry);
  mesh(new T.ConeGeometry(.75, 1, 4, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).scale(1.4, .45, 1), plain(0xf4f4f0), 0, .1, 2.05, ferry);
  mesh(new T.BoxGeometry(1.1, .6, 1.5), plain(0xe8eef2), 0, .65, -.2, ferry, true);
  mesh(new T.BoxGeometry(1.15, .08, .9), plain(0x24333a, { roughness: .2 }), 0, .78, -.2, ferry);
  mesh(new T.BoxGeometry(1.3, .1, 1.8), plain(0xe2412f), 0, 1, -.2, ferry, true);
  hull.userData.f = 1;
  const A = dockA.clone().setY(-.4), B = dockB.clone().setY(-.4), WAIT = 3, GO = 11, CYCLE = 2 * (WAIT + GO);
  const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  let clock = 0;
  const place = () => {
    const t = clock % CYCLE; let k: number; const from = A, to = B;
    if (t < WAIT) k = 0; else if (t < WAIT + GO) k = ease((t - WAIT) / GO); else if (t < 2 * WAIT + GO) k = 1; else { k = 1 - ease((t - 2 * WAIT - GO) / GO); }
    ferry.position.lerpVectors(from, to, k);
    // a gentle curve out on the water so it does not look like it is on rails
    const side = Math.sin(k * Math.PI) * 4; ferry.position.x += -(to.z - from.z) / from.distanceTo(to) * side; ferry.position.z += (to.x - from.x) / from.distanceTo(to) * side;
    const going = t >= WAIT && t < WAIT + GO, back = t >= 2 * WAIT + GO;
    const head = going ? Math.atan2(to.x - from.x, to.z - from.z) : back ? Math.atan2(from.x - to.x, from.z - to.z) : ferry.rotation.y;
    ferry.rotation.y += Math.atan2(Math.sin(head - ferry.rotation.y), Math.cos(head - ferry.rotation.y)) * .05;
  };
  ferry.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); place();
  ctx.tickers.push((now, dt) => { if (!ctx.red) clock += dt; place(); ferry.position.y = -.4 + Math.sin(now / 700) * .06; });
}
