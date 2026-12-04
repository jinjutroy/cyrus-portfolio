import type * as THREE from 'three';
import type { Ctx } from './ctx.js';
import type { Station } from '../types.js';

/** One built station: curve position, platform group, bobbing roof, label, far-away dot, rest heights and track point. */
interface StationView { u: number; g: THREE.Group; roof: THREE.Mesh; lb: THREE.Sprite; dt: THREE.Sprite; by: number; ly: number; p: THREE.Vector3 }

const hex = (c: string) => parseInt(c.replace('#', ''), 16);

/** Station platforms, roofs, name labels, company buildings with rooftop signs, and the location pin. */
export function buildStations(ctx: Ctx, stations: Station[]) {
  const { T, sc, M, plain, facade, roofM, bx, label, curve, SU } = ctx;
  const placeNear = ctx.placeNear;
  const st: StationView[] = [], picks: THREE.Object3D[] = [];

  // rooftop company sign: a board with the name on both faces, so recruiters can tell the stops apart
  const roofSign = (o: THREE.Object3D, txt: string, col: number, y: number, w = 3.4) => {
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 512; c.height = 128;
    x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#fff'; x.fillRect(8, 8, 496, 112);
    x.fillStyle = '#13161c'; x.font = '700 60px "Be Vietnam Pro", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = 60; while (x.measureText(txt).width > 460 && fs > 30) { fs -= 4; x.font = `700 ${fs}px "Be Vietnam Pro", sans-serif`; }
    x.fillText(txt, 256, 68);
    const face = new T.MeshStandardMaterial({ map: new T.CanvasTexture(c), roughness: .6 }), edge = plain(col);
    const h = w / 4, b = new T.Mesh(new T.BoxGeometry(w, h, .14), [edge, edge, edge, edge, face, face]); b.position.y = y + h / 2 + .25; o.add(b);
    [-w * .35, w * .35].forEach(px => bx(o, .08, .3, .08, plain(0x3a3f45), px, y + .15, 0));
    return b;
  };
  // small coloured dot shown instead of the full label for stations far from the current one
  const dot = (col: number) => {
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = 64;
    x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill();
    x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.beginPath(); x.arc(32, 32, 20, 0, 7); x.fill();
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, toneMapped: false })); sp.scale.set(1.3, 1.3, 1); sp.renderOrder = 9; sc.add(sp); return sp;
  };
  stations.forEach((s, i) => {
    const col = hex(s.color);
    const u = SU[i], p = curve.getPointAt(u), tg = curve.getTangentAt(u), side = new T.Vector3(-tg.z, 0, tg.x).normalize();
    const q = p.clone().add(side.multiplyScalar(2.4)); const g = new T.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(tg.x, tg.z); sc.add(g);
    const base = new T.Mesh(new T.BoxGeometry(3.2, .5, 6), M(0xeeeeee)); base.position.y = p.y - .3; base.castShadow = base.receiveShadow = true; g.add(base);
    const roof = new T.Mesh(new T.BoxGeometry(3.6, .35, 6.6), M(col)); roof.position.y = p.y + 3; roof.castShadow = true; g.add(roof);
    [-2.6, 2.6].forEach(z => { const c = new T.Mesh(new T.CylinderGeometry(.18, .18, 3, 6), M(0xffffff)); c.position.set(1.2, p.y + 1.4, z); g.add(c); });
    const stair = new T.Mesh(new T.BoxGeometry(1.4, p.y, 1.4), M(0xd9dfe2)); stair.position.set(1.4, p.y / 2, 0); stair.castShadow = true; g.add(stair);
    const lb = label(s.name, col); lb.position.set(q.x, p.y + 5.4, q.z);
    if (s.scale) g.scale.set(...s.scale);
    if (s.building === 'office') {
      const o = new T.Group(), fm = facade('#dfe8f2', 9, 6, 0), w = 7, h = 8.2, d = 4.4; const b = new T.Mesh(new T.BoxGeometry(w, h, d), [fm, fm, roofM, roofM, fm, fm]); b.position.y = h / 2; o.add(b);
      bx(o, w + .3, .4, d + .3, plain(col), 0, h + .2, 0); bx(o, 2.2, .5, .2, plain(col), 0, h - .6, d / 2 + .12);
      (s.tabs || []).slice(0, 2).forEach((t, k) => {
        const x = k ? 1.8 : -1.8, c = hex(t.signColor ?? s.color);
        bx(o, 1.3, 1.8, .12, plain(0x24333a, { roughness: .2, metalness: .4 }), x, .9, d / 2 + .06); bx(o, 1.8, .12, .9, plain(c), x, 2, d / 2 + .4).rotation.x = .18;
        const sg = label(t.sign ?? t.name, c); sg.scale.set(4.4, 1.1, 1); sg.position.set(x, 2.9, d / 2 + .5); o.add(sg);
      });
      if (s.roofSign) roofSign(o, s.roofSign, col, h + .4, 5.6);
      o.userData.stb = 4.4; placeNear(o, p, side, 7.4, 4.8, 6.2);
    }
    if (s.building === 'kit') {
      const o = new T.Group(), c = plain(col); bx(o, 3, 2.6, 3, plain(0xf3eefc), 0, 1.3, 0); bx(o, 3.2, .3, 3.2, c, 0, 2.75, 0);
      for (let k = 0; k < 3; k++) bx(o, .7, .7, .7, plain([0xe2412f, 0xffc23d, 0x11896f][k]), -0.9 + k * .9, 3.25, 0);
      if (s.roofSign) roofSign(o, s.roofSign, col, 3.6, 3.2);
      o.userData.stb = 2.4; placeNear(o, p, side, 3.4, 3.4, 5);
    }
    if (s.building === 'tower') {
      // ad-tech office: glass block with a band in the station colour and a sign on the roof
      const o = new T.Group(), fm = facade('#d6e2ea', 10, 5, 0), w = 4.4, h = 7.2, d = 3.6; const b = new T.Mesh(new T.BoxGeometry(w, h, d), [fm, fm, roofM, roofM, fm, fm]); b.position.y = h / 2; o.add(b);
      bx(o, w + .3, .35, d + .3, plain(col), 0, h + .17, 0); bx(o, w + .06, .3, d + .06, plain(col), 0, 2.4, 0);
      bx(o, 1.8, 1.4, .12, plain(0x24333a, { roughness: .2, metalness: .4 }), 0, .7, d / 2 + .06); bx(o, 2.4, .12, .9, plain(col), 0, 1.6, d / 2 + .4).rotation.x = .18;
      if (s.roofSign) roofSign(o, s.roofSign, col, h + .35, 3.6);
      o.userData.stb = 3.2; placeNear(o, p, side, 4.8, 4, 5.6);
    }
    g.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.userData.i = i; picks.push(o); } }); lb.userData.i = i; picks.push(lb);
    const dt = dot(col); dt.position.copy(lb.position); dt.userData.i = i; picks.push(dt);
    st.push({ u, g, roof, lb, dt, by: roof.position.y, ly: lb.position.y, p });
  });

  // location pin that marks the active station, shown under its name
  const pinC = document.createElement('canvas'); pinC.width = 128; pinC.height = 176;
  {
    const x = pinC.getContext('2d')!;
    x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(64, 166, 22, 7, 0, 0, 7); x.fill();
    x.fillStyle = '#e2412f'; x.beginPath(); x.arc(64, 58, 46, Math.PI * .82, Math.PI * .18); x.quadraticCurveTo(84, 110, 64, 156); x.quadraticCurveTo(44, 110, 26, 85); x.closePath(); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 58, 18, 0, 7); x.fill();
  }
  const pin = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(pinC), depthTest: false, toneMapped: false })); pin.scale.set(1.9, 2.6, 1); pin.renderOrder = 10; sc.add(pin);

  const red = ctx.red;
  const update = (now: number, cur: number, fp: boolean) => {
    st.forEach((s, i) => {
      const on = i === cur;
      s.roof.position.y = s.by + (on && !red ? Math.sin(now / 300) * .25 : 0);
      const k = (fp ? .45 : 1) * (ctx.view ? Math.min(1, ctx.view.zoom) : 1); s.lb.scale.set((on ? 9.5 : 8) * k, (on ? 2.4 : 2) * k, 1);
      // full names only for the current stop and its neighbours; the rest become dots
      const near = Math.abs(i - cur) <= 1; s.lb.visible = near; s.dt.visible = !near;
      s.lb.position.y += ((s.ly + (on ? 2.6 : 0)) - s.lb.position.y) * .15;
    });
    const a = st[cur].lb; pin.position.set(a.position.x, st[cur].ly - .4 + (red ? 0 : Math.abs(Math.sin(now / 350)) * .45), a.position.z);
  };
  return { st, picks, update };
}
