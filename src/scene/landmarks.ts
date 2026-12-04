import type * as THREE from 'three';
import type { Ctx } from './ctx.js';

/** Landmark 81 in the central park (stepped supertall). */
export function buildLandmark(ctx: Ctx) {
  const { T, sc, facade, plain, roofM, blds, label } = ctx;
  const g = new T.Group(), cs = 1.05, H: number[][] = [[11, 15, 18], [14, 24, 20], [17, 21, 13]], gl = plain(0x2b3d4c, { roughness: .15, metalness: .6 });
  H.forEach((row, i) => row.forEach((h, j) => {
    const m = facade('#b9cad6', Math.round(h / .7), 3, 0), o = new T.Mesh(new T.BoxGeometry(cs, h, cs), [m, m, roofM, roofM, m, m]);
    o.position.set((i - 1) * cs, h / 2, (j - 1) * cs); o.castShadow = o.receiveShadow = true; g.add(o);
    const cap = new T.Mesh(new T.BoxGeometry(cs * .9, .5, cs * .9), gl); cap.position.set((i - 1) * cs, h + .25, (j - 1) * cs); g.add(cap);
  }));
  const sp = new T.Mesh(new T.CylinderGeometry(.04, .16, 4, 6), plain(0xdfe5ea, { metalness: .5, roughness: .3 })); sp.position.y = 24 + 2; g.add(sp);
  const led = new T.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x3fa9ff, emissiveIntensity: .6 }); blds.push(led);
  [6, 12, 18].forEach(y => { const b = new T.Mesh(new T.BoxGeometry(cs * 3.06, .08, cs * 3.06), led); b.position.y = y; g.add(b); });
  const pod = new T.Mesh(new T.BoxGeometry(4.6, 1, 4.6), plain(0xe9e4da)); pod.position.y = .5; g.add(pod);
  g.position.set(0, .8, 0); g.rotation.y = .6; sc.add(g); g.userData.tall = 26; ctx.landmark = g;
  const lb = label('Landmark 81', 0x2f6fb3); lb.scale.set(5.6, 1.4, 1); lb.position.set(0, 30, 0);
}

/** Airport at the end of the line: "Take off together" (growing with the next team). */
export function buildAirport(ctx: Ctx) {
  const { T, sc, add, plain, railM, roofM, facade, label } = ctx;
  const AP = new T.Vector3(92, 0, -4);
  add(new T.CylinderGeometry(15, 16.5, 2, 40), plain(0xead2a0), AP.x, -.8, AP.z, false); add(new T.CylinderGeometry(13.5, 14.5, 1.4, 40), plain(0x9ccf86), AP.x, .1, AP.z, false);
  add(new T.BoxGeometry(24, .1, 3.2), plain(0x3a3f45), AP.x + 1, .82, AP.z + 6, false);
  for (let k = -5; k <= 5; k++) add(new T.BoxGeometry(1.2, .02, .18), railM, AP.x + 1 + k * 2, .88, AP.z + 6, false);
  const tm = facade('#e8eef2', 2, 8, 0); add(new T.BoxGeometry(10, 3.4, 4.6), [tm, tm, roofM, roofM, tm, tm], AP.x - 2, 2.5, AP.z - 4);
  add(new T.BoxGeometry(10.6, .35, 5.2), plain(0xffc23d), AP.x - 2, 4.3, AP.z - 4);
  add(new T.CylinderGeometry(.5, .7, 7, 10), plain(0xe8eef2), AP.x + 6, 4.3, AP.z - 5); add(new T.CylinderGeometry(1.3, 1, 1.4, 10), plain(0x5f8fb0, { roughness: .2, metalness: .4 }), AP.x + 6, 8.4, AP.z - 5);
  // beacon on top of the tower: glows at night and sweeps two light beams over the sea, like a lighthouse
  {
    const bx0 = AP.x + 6, by = 9.55, bz = AP.z - 5;
    add(new T.CylinderGeometry(.08, .08, .5, 6), plain(0x3a3f45), bx0, 9.25, bz);
    const lampM = new T.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe08a, emissiveIntensity: 0 }); ctx.blds.push(lampM);
    add(new T.SphereGeometry(.38, 12, 10), lampM, bx0, by, bz, false);
    add(new T.ConeGeometry(.5, .35, 10), plain(0xe2412f), bx0, by + .5, bz);
    const beamM = new T.MeshBasicMaterial({ color: 0xfff1c4, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    const beamG = new T.ConeGeometry(1.8, 26, 16, 1, true); beamG.translate(0, -13, 0); beamG.rotateZ(Math.PI / 2); // tip at the lamp, opening along +x
    // additive light: darker vertices are more see-through, so the beam fades out toward its far end
    { const P = beamG.attributes.position, C: number[] = []; for (let i = 0; i < P.count; i++) { const k = Math.pow(1 - P.getX(i) / 26, 1.6); C.push(k, k, k); } beamG.setAttribute('color', new T.Float32BufferAttribute(C, 3)); }
    const rot = new T.Group(); rot.position.set(bx0, by, bz); sc.add(rot);
    [0, Math.PI].forEach(a => { const b = new T.Mesh(beamG, beamM); b.rotation.set(0, a, -.06); rot.add(b); });
    ctx.tickers.push((_now, dt) => {
      const on = ctx.nf; beamM.opacity = on * .55; rot.visible = on > .05;
      if (!ctx.red) rot.rotation.y += dt * 1.1;
    });
  }
  const pl = new T.Group(), wm = plain(0xf4f4f4, { roughness: .4 }); const fu = new T.Mesh(new T.CylinderGeometry(.55, .45, 6.5, 14), wm); fu.rotation.z = Math.PI / 2; pl.add(fu);
  const nose = new T.Mesh(new T.SphereGeometry(.55, 12, 10), wm); nose.position.x = 3.25; pl.add(nose);
  const wg = new T.Mesh(new T.BoxGeometry(1.4, .12, 7), wm); pl.add(wg); const tl = new T.Mesh(new T.BoxGeometry(.9, 1.4, .12), plain(0xe2412f)); tl.position.set(-2.9, .8, 0); pl.add(tl);
  const ts = new T.Mesh(new T.BoxGeometry(.7, .1, 2.4), wm); ts.position.set(-2.9, .2, 0); pl.add(ts); pl.position.set(AP.x - 4, 1.6, AP.z + 6); pl.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); sc.add(pl);
  const sg = label('Take off together', 0xffc23d); sg.position.set(AP.x - 2, 8.2, AP.z - 4);
  ctx.AP = AP;

  // While the train stands at the last stop the plane flies a loop: roll down the runway, take off east,
  // circle the bay, land back from the east, roll to the stand, turn around, wait, and go again.
  // If the train leaves mid-flight, the plane finishes its loop and parks.
  // the loop is kept tight (x .65) so the plane stays near the airport framing
  const home = pl.position.clone(), V = (x: number, y: number, z: number) => { const f = x > 20 || x < 10 ? .65 : 1; return new T.Vector3(home.x + (x > 20 ? 20 + (x - 20) * f : x < 10 ? 10 + (x - 10) * f : x), home.y + y, home.z + z * f); };
  const air = new T.CatmullRomCurve3([
    V(14, 0, 0), V(30, 2, -.5), V(52, 7, -5), V(76, 12, -22), V(84, 14, -52), V(62, 15, -80), V(20, 15, -88),
    V(-28, 14, -72), V(-54, 12, -40), V(-46, 11, 0), V(-10, 10, 34), V(45, 8, 42), V(84, 6, 24), V(70, 3, 5), V(40, 1, .6), V(16, 0, 0),
  ]);
  const AL = air.getLength(), SPD = 10, WAIT = 1.2, ROLL = 28 / SPD, ACC = 14 / ROLL ** 2, FLY = AL / SPD, LAND = 32 / SPD, DEC = SPD * SPD / 32, TURN = 3, REST = 5;
  const CYCLE = WAIT + ROLL + FLY + LAND + TURN + REST;
  pl.rotation.order = 'YZX';
  const tg = new T.Vector3(), tg2 = new T.Vector3();
  let t = -1, bank = 0;
  ctx.plane = {
    /** go: true while the train stands at the last station */
    update(go: boolean, dt: number) {
      if (ctx.red) return; // reduced motion: the plane stays parked
      if (t < 0) { if (!go) return; t = 0; }
      t += dt;
      if (t >= CYCLE) { t = go ? 0 : -1; if (t < 0) { pl.position.copy(home); pl.rotation.set(0, 0, 0); return; } }
      let k = t - WAIT, yaw = 0, pitch = 0, roll = 0;
      if (k < 0) { pl.position.copy(home); }
      else if (k < ROLL) { pl.position.set(home.x + ACC * k * k, home.y, home.z); }                      // take-off roll
      else if ((k -= ROLL) < FLY) {                                                                     // in the air
        const u = k / FLY; air.getPointAt(u, pl.position); air.getTangentAt(u, tg); air.getTangentAt(Math.min(1, u + .01), tg2);
        yaw = Math.atan2(-tg.z, tg.x); pitch = Math.asin(Math.max(-1, Math.min(1, tg.y)));
        let dy = Math.atan2(-tg2.z, tg2.x) - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        bank += (Math.max(-.5, Math.min(.5, -dy * 6)) - bank) * Math.min(1, dt * 3); roll = bank;
      }
      else if ((k -= FLY) < LAND) { pl.position.set(home.x + 16 - (SPD * k - DEC * k * k), home.y, home.z); yaw = Math.PI; } // braking to the stand
      else { k -= LAND; yaw = Math.PI * (1 + Math.min(1, k / TURN)); pl.position.copy(home); }           // turn around, then rest
      pl.rotation.set(roll, yaw, pitch);
    },
  };
}

/** Tunnel portals at both ends of the line: the train appears and disappears here. */
export function buildDepots(ctx: Ctx) {
  const { T, sc, M, curve } = ctx;
  ([[.004, .03], [.996, .97]] as [number, number][]).forEach(([u, v]) => {
    const p = curve.getPointAt(u), q = curve.getPointAt(v), g = new T.Group(); g.position.set(p.x, p.y - .9, p.z); g.lookAt(q.x, p.y - .9, q.z);
    const stone = M(0x8f8a80), dark = new T.MeshBasicMaterial({ color: 0x07090b });
    [-1.6, 1.6].forEach(x => { const o = new T.Mesh(new T.BoxGeometry(.7, 3.6, 2.4), stone); o.position.set(x, 1.8, 0); o.castShadow = true; g.add(o); });
    const top = new T.Mesh(new T.BoxGeometry(3.9, .8, 2.4), stone); top.position.set(0, 3.9, 0); top.castShadow = true; g.add(top);
    const hole = new T.Mesh(new T.BoxGeometry(2.5, 3.5, 2.3), dark); hole.position.set(0, 1.75, -.08); g.add(hole);
    const sign = new T.Mesh(new T.BoxGeometry(2.2, .5, .1), M(0x11896f)); sign.position.set(0, 3.9, 1.25); g.add(sign); sc.add(g);
  });
}
