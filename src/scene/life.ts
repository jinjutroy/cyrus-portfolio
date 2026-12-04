import type * as THREE from 'three';
import type { Ctx } from './ctx.js';

/** Moving life: cars on the ring road and highways, people in the village and at stations, one bird flock, bobbing boats. */
export function buildLife(ctx: Ctx) {
  const { T, sc, rnd, plain, blds, RA, hwyY, VPATHS, Q, red, boats, curve, SU } = ctx;
  const carCols = [0xe2412f, 0xf4f4f0, 0x2f6fb3, 0xffc23d, 0x2b2f36, 0x11896f, 0xb8bec4];
  const mkCar = (c: number) => {
    const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(.6, .28, 1.1), plain(c, { roughness: .35, metalness: .3 })); b.position.y = .24; g.add(b);
    const cab = new T.Mesh(new T.BoxGeometry(.52, .22, .6), plain(0x24333a, { roughness: .2, metalness: .5 })); cab.position.set(0, .47, -.05); g.add(cab);
    const hl = new T.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0c0, emissiveIntensity: 0 }); blds.push(hl);
    [-.2, .2].forEach(x => { const l = new T.Mesh(new T.BoxGeometry(.12, .07, .03), hl); l.position.set(x, .27, .56); g.add(l); });
    g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); sc.add(g); return g;
  };
  const cars: THREE.Group[] = [];
  for (let i = 0; i < Math.round(9 * Q); i++) { const ring = i % 2, g = mkCar(carCols[i % 7]); g.userData = { k: 'ring', a: i / (9 * Q) * Math.PI * 2, r: ring ? 12.7 : 13.3, v: (ring ? 1 : -1) * (.08 + rnd() * .05) }; cars.push(g); }
  RA.forEach((t, j) => { for (let i = 0; i < Math.round(2.5 * Q); i++) { const g = mkCar(carCols[(i + j * 2) % 7]); g.userData = { k: 'hwy', t, r: 14 + rnd() * 48, out: i % 2, v: 2.2 + rnd() * 1.5 }; cars.push(g); } });

  const shirt = [0xe2412f, 0x2f6fb3, 0xffc23d, 0x11896f, 0xf2f2f2, 0xd96aa0, 0x6d4fb3], skin = [0xf1c9a5, 0xd8a47f, 0xa8724f];
  const people: THREE.Group[] = [];
  const mkPerson = (i: number) => {
    const g = new T.Group(); const bd = new T.Mesh(new T.CylinderGeometry(.1, .13, .42, 7), plain(shirt[i % 7])); bd.position.y = .5; g.add(bd);
    const lg = new T.Mesh(new T.CylinderGeometry(.09, .09, .3, 6), plain(0x2d3440)); lg.position.y = .15; g.add(lg);
    const hd = new T.Mesh(new T.SphereGeometry(.09, 8, 8), plain(skin[i % 3])); hd.position.y = .81; g.add(hd); // no shadows: too small to see them
    sc.add(g); people.push(g); return g;
  };
  // People are only where the camera gets close: the village lanes and the station forecourts.
  // The random calls of the old ring-road and highway walkers are kept so the layout does not move.
  const NP = Math.round(20 * Q) + 6;
  for (let i = 0; i < NP; i++) {
    if (i >= NP - 6) { mkPerson(i).userData = { k: 'vil', p: VPATHS[i % 2], t: rnd(), sd: rnd() < .5 ? -1 : 1, v: (rnd() < .5 ? 1 : -1) * (.006 + rnd() * .004) }; continue; }
    rnd(); rnd(); rnd(); rnd();
  }
  // two passengers pacing on each station platform (the platform sits 2.4 to the side of the track)
  SU.forEach((u, si) => {
    const p = curve.getPointAt(u), tg = curve.getTangentAt(u).setY(0).normalize(), sd = new T.Vector3(-tg.z, 0, tg.x);
    for (let k = 0; k < 2; k++) {
      const off = k ? 3.3 : 2.7;
      mkPerson(si * 2 + k + 1).userData = { k: 'st', o: new T.Vector3(p.x + sd.x * off, p.y - .05, p.z + sd.z * off), d: tg.clone(), t: k * .6 + .2, v: (k ? -1 : 1) * (.05 + si * .006), L: 1.9 };
    }
  });

  const birdM = new T.MeshStandardMaterial({ color: 0x2d3440, side: T.DoubleSide, roughness: 1 }), wingG = new T.BufferGeometry();
  wingG.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.18, 0, 0, .18, .7, 0, 0], 3)); wingG.computeVertexNormals();
  const flocks: THREE.Group[] = [];
  for (let f = 0; f < 3; f++) { // one flock is shown; the other two only keep the random sequence
    const fl = new T.Group(); fl.userData = { a: f * 2.1, r: 16 + f * 8, h: 13 + f * 3, v: (.12 + f * .03) * (f % 2 ? -1 : 1) };
    for (let b = 0; b < Math.round(6 * Q) + 1; b++) {
      const bird = new T.Group(); const L1 = new T.Mesh(wingG, birdM), R1 = new T.Mesh(wingG, birdM); R1.rotation.y = Math.PI; bird.add(L1, R1);
      const bdy = new T.Mesh(new T.SphereGeometry(.12, 6, 6), birdM); bdy.scale.z = 2.2; bird.add(bdy); bird.position.set((rnd() - .5) * 4, (rnd() - .5) * 1.5, (rnd() - .5) * 4); bird.userData = { L1, R1, ph: rnd() * 6 }; fl.add(bird);
    }
    if (!f) { sc.add(fl); flocks.push(fl); }
  }

  return (now: number, dt: number) => {
    const sp = red ? 0 : dt;
    cars.forEach(g => {
      const u = g.userData;
      if (u.k === 'ring') { u.a += u.v * sp; g.position.set(Math.cos(u.a) * u.r, .83, Math.sin(u.a) * u.r); g.rotation.y = -u.a + (u.v > 0 ? 0 : Math.PI); }
      else {
        u.r += (u.out ? 1 : -1) * u.v * sp; if (u.r > 63) { u.r = 63; u.out = 0; } if (u.r < 14) { u.r = 14; u.out = 1; }
        const off = u.out ? .55 : -.55, c = Math.cos(u.t), s = Math.sin(u.t), r0 = u.r;
        const y0 = hwyY(r0), y1 = hwyY(r0 + (u.out ? .3 : -.3)); g.position.set(c * r0 - s * off, y0 + .07, s * r0 + c * off); g.lookAt(c * (r0 + (u.out ? 1 : -1)) - s * off, y1 + .07, s * (r0 + (u.out ? 1 : -1)) + c * off);
      }
    });
    people.forEach((g, i) => {
      const u = g.userData; let x: number, z: number, ang: number;
      if (u.k === 'st') { u.t += u.v * sp; if (u.t > 1 || u.t < 0) { u.v *= -1; u.t = Math.max(0, Math.min(1, u.t)); } const f = (u.t - .5) * u.L * 2; x = u.o.x + u.d.x * f; z = u.o.z + u.d.z * f; ang = Math.atan2(u.d.x * Math.sign(u.v), u.d.z * Math.sign(u.v)); }
      else if (u.k === 'vil') { u.t += u.v * sp; if (u.t > 1 || u.t < 0) { u.v *= -1; u.t = Math.max(0, Math.min(1, u.t)); } const P = u.p(u.t, u.sd), P2 = u.p(u.t + Math.sign(u.v) * .01, u.sd); x = P.x; z = P.z; ang = Math.atan2(P2.x - x, P2.z - z); }
      else if (u.k === 'ring') { u.a += u.v * sp; x = Math.cos(u.a) * u.r; z = Math.sin(u.a) * u.r; ang = -u.a + (u.v > 0 ? 0 : Math.PI); }
      else { u.r += u.v * sp; if (u.r > 37 || u.r < 14.5) u.v *= -1; const c = Math.cos(u.t), s = Math.sin(u.t); x = c * u.r - s * u.side; z = s * u.r + c * u.side; ang = Math.atan2(c * Math.sign(u.v), s * Math.sign(u.v)); }
      g.position.set(x, (u.k === 'st' ? u.o.y : .8) + Math.abs(Math.sin(now / 160 + i)) * .05, z); g.rotation.y = ang; g.rotation.z = red ? 0 : Math.sin(now / 160 + i) * .06;
    });
    flocks.forEach(fl => {
      const u = fl.userData; u.a += u.v * sp; fl.position.set(Math.cos(u.a) * u.r, u.h + Math.sin(now / 2000 + u.r) * 1.2, Math.sin(u.a) * u.r); fl.rotation.y = -u.a + (u.v > 0 ? Math.PI : 0); fl.visible = ctx.nf < .7;
      fl.children.forEach(b => { const f = red ? .3 : Math.sin(now / 110 + b.userData.ph) * .6; b.userData.L1.rotation.z = f; b.userData.R1.rotation.z = -f; });
    });
    boats.forEach((g, i) => { const u = g.userData; if (!red) u.a += .0004; g.position.set(Math.cos(u.a) * u.r, -.35 + Math.sin(now / 700 + i) * .12, Math.sin(u.a) * u.r); g.rotation.set(Math.sin(now / 900 + i) * .05, -u.a, 0); });
  };
}
