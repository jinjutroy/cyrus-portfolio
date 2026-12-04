import type { Ctx, LanePath } from './ctx.js';

type XZ = { x: number; z: number };

/** The hometown village west of the city: lanes, houses, rice paddies, bamboo, haystacks, buffalo, palms. */
export function buildVillage(ctx: Ctx) {
  const { T, rnd, add, plain, putG, placed, onRoad, ribbon, slotOK, free, grassM, leafM, palmLeaf, home } = ctx;
  const VPATHS: LanePath[] = [];
  const VX = -80;
  add(new T.CylinderGeometry(30, 32, 2, 48), plain(0xead2a0), VX, -.8, 0, false);
  add(new T.CylinderGeometry(28, 29.5, 1.4, 48), grassM, VX, .1, 0, false);
  const dirtM = plain(0xc9a77c, { roughness: 1 });
  const laneZ = (lz: number, x: number, x0: number, x1: number) => lz + 1.4 * Math.sin((x - x0) / (x1 - x0) * Math.PI * 1.6);
  const lanes: [number, number, number][] = [[11, -102, -62], [-11, -100, -60]];
  lanes.forEach(([lz, x0, x1]) => VPATHS.push((t, sd) => { const x = x0 + 3 + (x1 - x0 - 6) * t; return { x, z: laneZ(lz, x, x0, x1) + sd * .38 }; }));
  lanes.forEach(([lz, x0, x1]) => { const pts: XZ[] = []; for (let x = x0; x <= x1; x += .6) pts.push({ x, z: laneZ(lz, x, x0, x1) }); ribbon(pts, 1.2, .835, dirtM); });
  [-90, -70].forEach((x, j) => { const pts: XZ[] = [], za = laneZ(-11, x, -100, -60), zb = laneZ(11, x, -102, -62); for (let q = 0; q <= 34; q++) { const z = za + (zb - za) * q / 34; pts.push({ x: x + (j ? 1 : -1) * .9 * Math.sin(q / 34 * Math.PI), z }); } ribbon(pts, 1, .835, dirtM); });
  lanes.forEach(([lz, x0, x1]) => {
    for (let x = x0 + 2; x < x1 - 1; x += 4.2) [-1, 1].forEach(sd => {
      const z = laneZ(lz, x, x0, x1) + sd * 2.7;
      if (Math.hypot(x - VX, z) > 25 || rnd() < .45 || onRoad(x, z, 1.5) || !slotOK(x, z, 1.6)) return; placed.push([x, z, 1.9]); const [g] = home(); putG(g, x, z, sd > 0 ? Math.PI : 0);
      { const z0 = laneZ(lz, x, x0, x1), pts: XZ[] = []; for (let q = 0; q <= 4; q++) pts.push({ x, z: z0 + sd * (.3 + q / 4 * 1.3) }); ribbon(pts, .7, .832, dirtM, 1); }
    });
  });
  const paddy = [plain(0x9fd46c), plain(0xb9df7e), plain(0x86bfc4, { roughness: .25, metalness: .1 }), plain(0xd8cf6a)];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = VX + i * 3.6, z = j * 2.9; if (Math.hypot(x - VX, z) > 24 || !free(x, z, 1.4) || Math.abs(z) < 1.6 || onRoad(x, z, 1.9)) continue; add(new T.BoxGeometry(3.2, .1, 2.5), paddy[(i * 7 + j * 3 + 9) % 4], x, .83, z, false); }
  // bamboo clumps
  for (let k = 0; k < 12; k++) {
    const a = rnd() * 7, r = 5 + rnd() * 21, x = VX + Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 1)) continue; placed.push([x, z, 1]); const g = new T.Group();
    for (let b = 0; b < 7; b++) {
      const h = 3 + rnd() * 2.5, c = new T.Mesh(new T.CylinderGeometry(.05, .07, h, 5), plain(0x7fae4a)); c.position.set((rnd() - .5) * .8, h / 2, (rnd() - .5) * .8); c.rotation.set((rnd() - .5) * .25, 0, (rnd() - .5) * .25); g.add(c);
      const l = new T.Mesh(new T.IcosahedronGeometry(.45, 0), leafM[b % 3]); l.position.set(c.position.x, h, c.position.z); l.scale.y = 1.6; g.add(l);
    }
    putG(g, x, z, 0);
  }
  // haystacks
  for (let k = 0; k < 7; k++) { const a = rnd() * 7, r = 6 + rnd() * 18, x = VX + Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, .7)) continue; placed.push([x, z, .7]); const g = new T.Group(), h = new T.Mesh(new T.ConeGeometry(.6, 1.1, 9), plain(0xe2c36a)); h.position.y = .55; g.add(h); putG(g, x, z, 0); }
  // water buffalo
  for (let k = 0; k < 3; k++) {
    const x = VX + 6 + k * 3, z = 10 + k * 2.2; if (!free(x, z, .8)) continue; const g = new T.Group(), dk = plain(0x4a4a50);
    const b = new T.Mesh(new T.BoxGeometry(.55, .5, 1.1), dk); b.position.y = .55; g.add(b); const hd = new T.Mesh(new T.BoxGeometry(.35, .35, .4), dk); hd.position.set(0, .7, .7); g.add(hd);
    ([[-.2, .4], [.2, .4], [-.2, -.4], [.2, -.4]] as [number, number][]).forEach(([lx, lz]) => { const lg = new T.Mesh(new T.CylinderGeometry(.06, .06, .35, 5), dk); lg.position.set(lx, .17, lz); g.add(lg); });
    [-.18, .18].forEach(hx => { const hn = new T.Mesh(new T.ConeGeometry(.05, .3, 5), plain(0xe8e2d0)); hn.position.set(hx, .95, .75); hn.rotation.z = hx > 0 ? -.9 : .9; g.add(hn); });
    putG(g, x, z, rnd() * 6);
  }
  // palms on the village shore
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2, r = 27 + rnd() * 1.5, x = VX + Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, .8)) continue; const g = new T.Group(), h = 2.4 + rnd();
    const tr = new T.Mesh(new T.CylinderGeometry(.1, .16, h, 7), plain(0x9c7a55)); tr.position.y = h / 2; tr.rotation.z = .15; g.add(tr);
    for (let q = 0; q < 7; q++) { const l = new T.Mesh(palmLeaf, leafM[q % 3]); l.position.set(.18, h, 0); l.rotation.set(.45, q / 7 * Math.PI * 2, 0, 'YXZ'); g.add(l); }
    putG(g, x, z, rnd() * 6);
  }
  ctx.VPATHS = VPATHS;
}
