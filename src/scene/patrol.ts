import type { Ctx } from './ctx.js';
import type * as THREE from 'three';
/**
 * A police car and an ambulance on patrol around the city's inner street ring (r 21.5),
 * in opposite directions, with flashing light bars (always on, brighter at night).
 * Also 4 motorbikes on the ring road and 2 bicycles on the outer dirt ring.
 */
export function buildPatrol(ctx: Ctx) {
  const { T, sc, plain } = ctx;
  const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const lamp = (c: number) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0 });
  const wheels = (g: THREE.Object3D, m: THREE.Material) => ([[-.3, .38], [.3, .38], [-.3, -.38], [.3, -.38]] as [number, number][]).forEach(([x, z]) => { const w = new T.Mesh(new T.CylinderGeometry(.1, .1, .08, 10).rotateZ(Math.PI / 2), m); w.position.set(x, .1, z); g.add(w); });
  const tyre = plain(0x1d2126), glass = plain(0x24333a, { roughness: .2 });

  // police: white with dark blue doors, red/blue light bar
  const pol = new T.Group(), white = plain(0xf4f4f0, { roughness: .4 });
  box(pol, .62, .26, 1.15, white, 0, .26, 0); box(pol, .64, .14, .5, plain(0x1f3a7a), 0, .26, 0);
  box(pol, .54, .22, .58, glass, 0, .49, -.05); box(pol, .54, .04, .56, white, 0, .61, -.05);
  const pR = lamp(0xff2a2a), pB = lamp(0x2a6bff); box(pol, .22, .1, .16, pR, -.12, .68, -.05); box(pol, .22, .1, .16, pB, .12, .68, -.05);
  wheels(pol, tyre);

  // ambulance: tall white van, red stripe and cross, red light bar
  const amb = new T.Group();
  box(amb, .66, .5, 1.3, white, 0, .38, -.05); box(amb, .62, .26, .3, white, 0, .26, .67); box(amb, .58, .18, .05, glass, 0, .38, .58);
  box(amb, .68, .08, 1.32, plain(0xe2412f), 0, .36, -.05);
  const cross = plain(0xe2412f); box(amb, .3, .01, .1, cross, 0, .635, -.2); box(amb, .1, .01, .3, cross, 0, .635, -.2);
  const aR = lamp(0xff2a2a), aW = lamp(0xfff2d0); box(amb, .24, .1, .14, aR, -.13, .68, .4); box(amb, .24, .1, .14, aW, .13, .68, .4);
  wheels(amb, tyre);

  sc.add(pol, amb); ctx.patrol = [pol, amb];
  // soft glow over each light bar, so the flashing reads at a distance and at night
  const gc = document.createElement('canvas'); gc.width = gc.height = 64;
  { const x = gc.getContext('2d')!, gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
  const gtex = new T.CanvasTexture(gc);
  const glow = (g: THREE.Object3D) => { const s = new T.Sprite(new T.SpriteMaterial({ map: gtex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); s.position.set(0, .75, 0); s.scale.set(1.4, 1.4, 1); g.add(s); return s; };
  const glows = [glow(pol), glow(amb)];
  const units = [{ g: pol, a: .8, r: 21.2, v: .07, L: [pR, pB], C: [0xff3030, 0x3070ff] }, { g: amb, a: 3.9, r: 21.8, v: -.09, L: [aR, aW], C: [0xff3030, 0xfff2d0] }];
  // two-wheelers: 4 motorbikes on the ring road, 2 bicycles on the outer dirt ring
  const rider = (g: THREE.Object3D, shirt: number, helmet: number) => {
    box(g, .16, .3, .14, plain(shirt), 0, .55, -.04).castShadow = false;
    const h = new T.Mesh(new T.SphereGeometry(.09, 8, 6), plain(helmet)); h.position.set(0, .78, -.02); g.add(h);
  };
  const two: { g: THREE.Group; a: number; r: number; v: number }[] = [];
  const mkMoto = (col: number, shirt: number, helmet: number) => {
    const g = new T.Group(); box(g, .14, .16, .5, plain(col, { roughness: .4 }), 0, .2, 0); box(g, .12, .06, .22, tyre, 0, .3, -.08);
    [.2, -.2].forEach(z => { const w = new T.Mesh(new T.CylinderGeometry(.09, .09, .05, 10).rotateZ(Math.PI / 2), tyre); w.position.set(0, .09, z); g.add(w); });
    rider(g, shirt, helmet); sc.add(g); return g;
  };
  const mkBike = (shirt: number) => {
    const g = new T.Group(), frame = plain(0x2f6fb3);
    [.2, -.2].forEach(z => { const w = new T.Mesh(new T.TorusGeometry(.11, .015, 4, 12), tyre); w.rotation.y = Math.PI / 2; w.position.set(0, .12, z); g.add(w); });
    box(g, .03, .03, .38, frame, 0, .22, 0); box(g, .03, .2, .03, frame, 0, .3, -.06);
    rider(g, shirt, 0xf1c9a5); sc.add(g); return g;
  };
  [[0xe2412f, 0x2f6fb3, 0xffc23d], [0xf4f4f0, 0x11896f, 0xe2412f], [0x2b2f36, 0xd96aa0, 0xf4f4f0], [0x2f6fb3, 0xffc23d, 0x2b2f36]].forEach(([c, sh, he], i) =>
    two.push({ g: mkMoto(c, sh, he), a: i * 1.6 + .3, r: i % 2 ? 12.55 : 13.45, v: (i % 2 ? -1 : 1) * (.14 + i * .015) }));
  [0x11896f, 0xe2412f].forEach((sh, i) => two.push({ g: mkBike(sh), a: i * 3 + 1, r: 29.5 + (i ? .25 : -.25), v: (i ? -1 : 1) * .035 }));

  ctx.patrol.push(...two.map(u => u.g));
  ctx.tickers.push((now, dt) => {
    two.forEach((u, i) => {
      if (!ctx.red) u.a += u.v * dt;
      u.g.position.set(Math.cos(u.a) * u.r, .83, Math.sin(u.a) * u.r); u.g.rotation.y = -u.a + (u.v > 0 ? 0 : Math.PI);
      u.g.rotation.z = ctx.red ? 0 : Math.sin(now / 300 + i) * .04; // a little wobble
    });
  });
  ctx.tickers.push((now, dt) => {
    const sp = ctx.red ? 0 : dt, base = 1.2 + ctx.nf * 2.5;
    units.forEach((u, i) => {
      u.a += u.v * sp;
      u.g.position.set(Math.cos(u.a) * u.r, .83, Math.sin(u.a) * u.r); u.g.rotation.y = -u.a + (u.v > 0 ? 0 : Math.PI);
      const on = Math.floor(now / (i ? 260 : 200)) % 2; // alternate the two lamps
      u.L[0].emissiveIntensity = on ? base : 0; u.L[1].emissiveIntensity = on ? 0 : base;
      const gl = glows[i]; gl.material.color.setHex(u.C[on ? 0 : 1]); gl.material.opacity = .35 + ctx.nf * .6;
    });
  });
}
