import type * as THREE from 'three';
import type { Core, Track, Layout } from './ctx.js';

/** A building kind: makes one, returns it with its footprint radius. */
export type Kind = () => [THREE.Group, number];

/** Grass texture and the building kinds: glass tower, mid-rise office, tube house, home. */
export function createBuildings(ctx: Core & Track & Layout) {
  const { T, rnd, cnv, facade, plain, roofM, tileM, railM, bx, grassMesh } = ctx;
  // grass texture (shared by the main island, suburbs and village)
  {
    const [c, x] = cnv(256, 256); x.fillStyle = '#86c47a'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { x.fillStyle = ['#7bb86e', '#93cf86', '#6fae63', '#9fd68f'][i % 4]; x.fillRect(rnd() * 256, rnd() * 256, 2, 2 + rnd() * 3); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 8);
    grassMesh.material = new T.MeshStandardMaterial({ map: t, roughness: 1 });
  }
  const tubeCols = ['#f6d7a7', '#f2b8a2', '#bfe0d8', '#f7e9b0', '#d9cdf0', '#f5c6c6', '#cfe3f5'];
  const tower: Kind = () => {
    const g = new T.Group(), w = 2.6 + rnd() * 1.4, d = 2.6 + rnd() * 1.2, fl = 8 + Math.floor(rnd() * 7), h = fl * .75, m = facade(['#d8dde2', '#e9e4da', '#cfd8dc'][fl % 3], fl, 5, 0);
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), [m, m, roofM, roofM, m, m]); o.position.y = h / 2; g.add(o);
    bx(g, w + .2, .25, d + .2, roofM, 0, h + .12, 0); const tk = new T.Mesh(new T.CylinderGeometry(.35, .35, .7, 12), plain(0x9aa5ad, { metalness: .5, roughness: .4 })); tk.position.set(w * .25, h + .6, d * .2); g.add(tk);
    for (let i = 0; i < 3; i++) bx(g, .45, .3, .35, plain(0xe6e8ea), -w * .3 + i * .5, h + .4, -d * .25);
    g.userData.bld = 1; g.userData.tall = h; return [g, Math.max(w, d) * .75];
  };
  const tube: Kind = () => {
    const g = new T.Group(), w = 1.3 + rnd() * .5, d = 3, fl = 3 + Math.floor(rnd() * 3), fh = 1, h = fl * fh, col = tubeCols[Math.floor(rnd() * tubeCols.length)], m = facade(col, fl, 2, 1);
    const side = plain(col); const o = new T.Mesh(new T.BoxGeometry(w, h, d), [side, side, roofM, roofM, m, side]); o.position.y = h / 2; g.add(o);
    for (let f = 1; f < fl; f++) { bx(g, w * .96, .08, .45, railM, 0, f * fh, d / 2 + .22); bx(g, w * .96, .32, .04, railM, 0, f * fh + .2, d / 2 + .44); if (rnd() < .6) { const pl = new T.Mesh(new T.IcosahedronGeometry(.13, 1), plain(0x3f9a4e)); pl.position.set((rnd() - .5) * w * .7, f * fh + .15, d / 2 + .3); g.add(pl); } }
    bx(g, w * .98, .06, .7, plain(['#e2412f', '#11896f', '#2f6fb3', '#f2a33a'][Math.floor(rnd() * 4)]), 0, fh * .82, d / 2 + .32).rotation.x = .25;
    if (rnd() < .5) { const rg = new T.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1); rg.rotateY(Math.PI / 4); const r = new T.Mesh(rg, tileM); r.scale.set(w + .2, .7, d + .2); r.position.y = h + .35; g.add(r); }
    else { bx(g, w, .25, .05, railM, 0, h + .12, d / 2); for (let i = 0; i < 2; i++) { const pl = new T.Mesh(new T.IcosahedronGeometry(.22, 1), plain(0x4caf50)); pl.position.set((i - .5) * w * .5, h + .2, d * .2); g.add(pl); } }
    g.userData.bld = 1; return [g, 1.9];
  };
  // mid-rise office block for the busy streets around the work stations (flat roof, glass facade)
  const midCols = ['#dfe6ec', '#e9e4da', '#d3dde3', '#e6e0ef'];
  const midrise: Kind = () => {
    const g = new T.Group(), w = 2 + rnd() * .5, d = 2 + rnd() * .5, fl = 5 + Math.floor(rnd() * 4), h = fl * .72, m = facade(midCols[fl % 4], fl, 3, 0);
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), [m, m, roofM, roofM, m, m]); o.position.y = h / 2; g.add(o);
    bx(g, w + .14, .2, d + .14, roofM, 0, h + .1, 0); bx(g, .5, .35, .4, plain(0xe6e8ea), w * .2, h + .35, -d * .15);
    g.userData.bld = 1; g.userData.tall = h; return [g, 1.9];
  };
  const home: Kind = () => {
    const g = new T.Group(), w = 2 + rnd() * .8, d = 2.2 + rnd() * .6, h = 1.5, col = ['#fff6e8', '#ffe8cc', '#e8f1f4'][Math.floor(rnd() * 3)], m = facade(col, 1, 2, 2);
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), [m, m, roofM, roofM, m, m]); o.position.y = h / 2; g.add(o);
    const sh = new T.Shape(); sh.moveTo(-w / 2 - .25, 0); sh.lineTo(w / 2 + .25, 0); sh.lineTo(0, 1.1); sh.lineTo(-w / 2 - .25, 0);
    const rg = new T.ExtrudeGeometry(sh, { depth: d + .4, bevelEnabled: false }); rg.translate(0, 0, -(d + .4) / 2); const rf = new T.Mesh(rg, tileM); rf.position.y = h; g.add(rf);
    bx(g, .5, .9, .05, plain(0x7a4a2e), 0, .45, d / 2 + .01); bx(g, .25, .6, .25, plain(0x9b8b7a), w * .25, h + .7, 0);
    g.userData.bld = 1; return [g, 1.9];
  };
  const parts = { grassM: grassMesh.material as THREE.MeshStandardMaterial, tower, tube, home, midrise };
  Object.assign(ctx, parts); return parts;
}
