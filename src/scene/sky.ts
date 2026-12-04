import type * as THREE from 'three';
import { SKY_MODES, type AppStore } from '../state/store.js';
import type { Ctx } from './ctx.js';

// colour keys: [domeTop, domeBottom, fog, hemiSky, hemiGround, hemiI, sun, sunI, night, water]
type Key = 'night' | 'dawn' | 'day' | 'dusk';
type Pal = [string, string, number, number, number, number, number, number, number, number];
const PAL: Record<Key, Pal> = {
  night: ['#0b1430', '#2a3a66', 0x1c2a4a, 0x6a7fb8, 0x0d1a2a, .42, 0xaac4ff, .38, 1, 0x24476a],
  dawn: ['#f2a07e', '#ffe1c0', 0xf3cfb0, 0xffe0c4, 0x5a6f7a, .65, 0xffb36b, .9, .15, 0x6fb3c4],
  day: ['#69bde6', '#dcf2f8', 0xbfe0ea, 0xfff8ee, 0x3d7f8a, .8, 0xfff1d8, 1.1, 0, 0x5fb7c9],
  dusk: ['#d9607a', '#ffc28a', 0xf0b490, 0xffc9a8, 0x4a5a7a, .6, 0xff8a4a, .85, .3, 0x5a8fae],
};
const KEYS: [number, Key][] = [[0, 'night'], [5, 'night'], [6.5, 'dawn'], [9, 'day'], [16, 'day'], [17.8, 'dusk'], [19.2, 'night'], [24, 'night']];
const FIX: Record<'day' | 'sunset' | 'night', number> = { day: 12.5, sunset: 17.7, night: 22.5 };
const nameOf = (h: number) => h < 5 || h >= 19.2 ? 'night' : h < 8 ? 'sunrise' : h < 16.5 ? 'day' : 'sunset';

/** Sky that follows the viewer's local time (or a fixed mode): dome, fog, lights, sun, moon, stars, clouds, night glow. */
export function buildSky(ctx: Ctx, store: AppStore, heroEl: HTMLElement) {
  const { T, sc, rnd, cam, camT, domeM, hemi, sunL, water, blds, red, train } = ctx;
  // unused window texture: kept only because it consumes the seeded random in the original order
  for (let k = 0; k < 32; k++) rnd();
  const sg = new T.BufferGeometry(), sp: number[] = [];
  for (let i = 0; i < 700; i++) { const th = rnd() * Math.PI * 2, ph = rnd() * 1.35, r = 160; sp.push(Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * .6 + 10, Math.sin(th) * Math.sin(ph) * r); }
  sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  const starM = new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }); sc.add(new T.Points(sg, starM));
  // the moon: a soft disc with a few darker seas and a glow, drawn once into a small canvas (no random numbers used)
  const mc = document.createElement('canvas'); mc.width = mc.height = 128;
  { const g = mc.getContext('2d')!, glow = g.createRadialGradient(64, 64, 18, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,248,220,.55)'); glow.addColorStop(.45, 'rgba(200,215,255,.16)'); glow.addColorStop(1, 'rgba(200,215,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
    const disc = g.createRadialGradient(58, 58, 4, 64, 64, 22); disc.addColorStop(0, '#fffdf2'); disc.addColorStop(1, '#ebe6cf');
    g.fillStyle = disc; g.beginPath(); g.arc(64, 64, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(170,165,145,.35)'; for (const [x, y, r] of [[57, 58, 6], [70, 66, 4.5], [62, 73, 3.5], [72, 55, 2.5]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } }
  const moonTex = new T.CanvasTexture(mc);
  const moon = new T.Sprite(new T.SpriteMaterial({ map: moonTex, fog: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false })); moon.scale.setScalar(30); moon.renderOrder = 5; sc.add(moon);
  const mf = new T.Vector3(), mu = new T.Vector3(), mr = new T.Vector3();
  const cloudM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .5, depthWrite: false }), clouds: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const g = new T.Group(), n = 5 + Math.floor(rnd() * 4), m = cloudM.clone();
    for (let k = 0; k < n; k++) { const b = new T.Mesh(new T.IcosahedronGeometry(2 + rnd() * 2.2, 3), m); b.position.set(k * 2.4 - n * 1.2, rnd() * 1.4, (rnd() - .5) * 3); b.scale.y = .6; g.add(b); }
    g.userData = { m, a: i / 10 * Math.PI * 2, r: 30 + rnd() * 50, h: 34 + rnd() * 8, s: .012 + rnd() * .012 }; sc.add(g); clouds.push(g);
  }
  // ---- light rain that comes and goes by itself (about 50 s every 3+ minutes); ?rain=1 keeps it on, ?rain=0 off
  const rainQ = new URLSearchParams(location.search).get('rain'), RP = 200, R0 = 60, R1 = 110;
  let wet = rainQ === '1' ? 1 : 0;
  const rainTarget = (now: number) => { if (rainQ === '1') return 1; if (rainQ === '0') return 0; const t = (now / 1000) % RP; return t > R0 && t < R1 ? 1 : 0; };
  // extra, lower rain clouds (own random numbers, so the island layout stays the same)
  const rainClouds: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const g = new T.Group(), n = 6 + Math.floor(Math.random() * 4), m = cloudM.clone(); m.opacity = 0;
    for (let k = 0; k < n; k++) { const b = new T.Mesh(new T.IcosahedronGeometry(2.4 + Math.random() * 2.4, 2), m); b.position.set(k * 2.6 - n * 1.3, Math.random() * 1.4, (Math.random() - .5) * 4); b.scale.y = .55; g.add(b); }
    g.userData = { m, a: i / 10 * Math.PI * 2 + .3, r: 12 + Math.random() * 36, h: 26 + Math.random() * 5, s: .02 + Math.random() * .01 }; g.visible = false; sc.add(g); rainClouds.push(g);
  }
  // rain streaks: short lines in a box that travels with the camera focus
  const NR = ctx.lite ? 350 : 700, RB = 32, RH = 30, rp = new Float32Array(NR * 6);
  for (let i = 0; i < NR; i++) { const x = (Math.random() - .5) * 2 * RB, y = Math.random() * RH, z = (Math.random() - .5) * 2 * RB; rp.set([x, y, z, x + .12, y + .9, z + .05], i * 6); }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3));
  const rainM = new T.LineBasicMaterial({ color: 0xc9d6e2, transparent: true, opacity: 0, depthWrite: false });
  const rain = new T.LineSegments(rg, rainM); rain.frustumCulled = false; rain.visible = false; sc.add(rain);
  let lastNow = 0;

  const sunBall = new T.Mesh(new T.SphereGeometry(5, 24, 24), new T.MeshBasicMaterial({ color: 0xfff3c4, fog: false, transparent: true })); sc.add(sunBall);
  const haloC = document.createElement('canvas'); haloC.width = haloC.height = 256;
  { const x = haloC.getContext('2d')!, g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,190,.95)'); g.addColorStop(.25, 'rgba(255,214,140,.5)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(haloC), fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.set(48, 48, 1); sc.add(halo);
  const lamp = new T.PointLight(0xffe2a0, 0, 26, 2); train.cars[0].add(lamp); lamp.position.set(0, 1.6, 3); // train headlight
  ctx.trainLamp = lamp;

  const cA = new T.Color(), cB = new T.Color(), mixC = (a: number | string, b: number | string, t: number) => cA.set(a).lerp(cB.set(b), t).getHex(), mixS = (a: number | string, b: number | string, t: number) => '#' + mixC(a, b, t).toString(16).padStart(6, '0');
  let lastSky = '';
  store.subscribe((s, p) => { if (s.skyMode !== p.skyMode) lastSky = ''; });
  const hourNow = () => { const m = store.getState().skyMode; if (m !== 'auto') return FIX[m]; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

  // No reflection map (PMREM): on some GPUs it came out blown-out white (phones) or pitch black
  // (software renderers), turning glass buildings into solid blocks. index.ts tones metals down instead.

  const update = (now: number) => {
    const h = hourNow(); let i = 0; while (h >= KEYS[i + 1][0]) i++;
    const [h0, k0] = KEYS[i], [h1, k1] = KEYS[i + 1], t = (h - h0) / (h1 - h0), a = PAL[k0], b = PAL[k1];
    const dtR = Math.min(.1, (now - (lastNow || now)) / 1000); lastNow = now;
    wet += (rainTarget(now) - wet) * Math.min(1, dtR / 6); if (wet < .002) wet = 0; // ~6 s fade in and out
    const top = mixS(mixS(a[0], b[0], t), '#7d8a96', wet * .55), bot = mixS(mixS(a[1], b[1], t), '#b7c0c8', wet * .5), key = top + bot;
    if (key !== lastSky) {
      heroEl.style.background = `linear-gradient(${top},${bot} 72%)`; lastSky = key;
      domeM.uniforms.top.value.set(top).convertSRGBToLinear(); domeM.uniforms.bot.value.set(bot).convertSRGBToLinear();
      document.documentElement.dataset.sky = nameOf(h); // page colours follow the sky (styles.css)
      const mode = store.getState().skyMode, hh = Math.floor(h), mm = Math.round((h - hh) * 60) % 60;
      const skyLabel = `Sky: ${mode === 'auto' ? 'live ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') : mode} · ${nameOf(h)}${wet > .5 ? ' · rain' : ''}`;
      if (store.getState().skyLabel !== skyLabel) store.setState({ skyLabel });
    }
    const fog = sc.fog as THREE.Fog; fog.color.setHex(mixC(mixC(a[2], b[2], t), 0x9aa4ad, wet * .5)).convertSRGBToLinear(); fog.near = 70 - 25 * wet; fog.far = 150 - 35 * wet; hemi.color.setHex(mixC(a[3], b[3], t)).convertSRGBToLinear(); hemi.groundColor.setHex(mixC(a[4], b[4], t)).convertSRGBToLinear(); hemi.intensity = (a[5] + (b[5] - a[5]) * t) * .7;
    sunL.color.setHex(mixC(a[6], b[6], t)).convertSRGBToLinear(); sunL.intensity = (a[7] + (b[7] - a[7]) * t) * 1.45 * (1 - .5 * wet); hemi.intensity *= 1 - .15 * wet;
    const nf = a[8] + (b[8] - a[8]) * t; (water.material as THREE.MeshStandardMaterial).color.setHex(mixC(a[9], b[9], t)).convertSRGBToLinear();
    const isDay = h >= 6 && h < 18.6, ang = isDay ? (h - 6) / 12.6 * Math.PI : ((h + 24 - 18.6) % 24) / 11.4 * Math.PI;
    sunL.position.set(-Math.cos(ang) * 48 + camT.x, Math.max(9, Math.sin(ang) * 48), 16 + camT.z); sunL.target.position.copy(camT); sunL.shadow.radius = isDay ? 2 : 5;
    ctx.nf = nf; starM.opacity = nf; moon.material.opacity = isDay ? 0 : nf * (1 - .7 * wet); moon.visible = !isDay && nf > .02;
    // the moon hangs near the top of the view, wherever the camera looks (the map often fills the frame, so it is drawn over it)
    if (moon.visible) { cam.getWorldDirection(mf); mr.crossVectors(mf, cam.up).normalize(); mu.crossVectors(mr, mf).normalize(); moon.position.copy(cam.position).addScaledVector(mf, 190).addScaledVector(mu, 190 * Math.tan(cam.fov * Math.PI / 360) * (cam.aspect < 1.1 ? .82 : .74)).addScaledVector(mr, 190 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * (cam.aspect < 1.1 ? .74 : .12)); }
    sunBall.visible = halo.visible = isDay; sunBall.position.copy(sunL.position).sub(camT).multiplyScalar(2.6).add(camT); halo.position.copy(sunBall.position); halo.material.opacity = (1 - nf) * (1 - wet); if (wet > .6) sunBall.visible = halo.visible = false;
    sunBall.material.color.setHex(mixC(0xfff3c4, 0xff9a5a, Math.min(1, Math.abs(h - 12.3) / 6.3) ** 3)).convertSRGBToLinear();
    blds.forEach(m => m.emissiveIntensity = nf * 2.4); lamp.intensity = nf * 2.2;
    const cloudHex = mixC(mixC(0xffffff, 0x3b4a72, nf), 0x6f7a86, wet * .6);
    clouds.forEach(g => g.userData.m.color.setHex(cloudHex).convertSRGBToLinear());
    // rain: more, lower and darker clouds, and falling streaks
    rainClouds.forEach(g => {
      const u = g.userData; g.visible = wet > .01; if (!g.visible) return;
      u.a += u.s * (red ? 0 : 1) / 60; g.position.set(Math.cos(u.a) * u.r, u.h, Math.sin(u.a) * u.r); g.rotation.y = -u.a;
      const v = g.position.clone().project(cam), front = v.z < 1 && Math.abs(v.x) < .75 && Math.abs(v.y) < .75 && g.position.distanceTo(cam.position) < cam.position.distanceTo(camT);
      u.m.color.setHex(cloudHex).convertSRGBToLinear(); u.m.opacity = (front ? .15 : .7) * wet;
    });
    rain.visible = wet > .01; rainM.opacity = .45 * wet;
    if (rain.visible) {
      rain.position.set(camT.x, 0, camT.z);
      if (!red) { const fall = 26 * dtR; for (let i = 0; i < NR; i++) { const o = i * 6; let y = rp[o + 1] - fall; if (y < 0) y += RH; rp[o + 1] = y; rp[o + 4] = y + .9; } rg.attributes.position.needsUpdate = true; }
    }
    clouds.forEach(g => {
      const u = g.userData; u.a += u.s * (red ? 0 : 1) / 60; g.position.set(Math.cos(u.a) * u.r, u.h, Math.sin(u.a) * u.r); g.rotation.y = -u.a;
      const v = g.position.clone().project(cam), front = v.z < 1 && Math.abs(v.x) < .75 && Math.abs(v.y) < .75 && g.position.distanceTo(cam.position) < cam.position.distanceTo(camT);
      u.m.opacity += ((front ? .12 : .5 + .25 * wet) - u.m.opacity) * .08;
    });
  };
  return { update, SKY_MODES };
}
