import { createCore } from './core.js';
import { buildTrack } from './track.js';
import { createLayout } from './layout.js';
import { createBuildings } from './buildings.js';
import { buildCity } from './city.js';
import { buildOutskirts } from './outskirts.js';
import { buildVillage } from './village.js';
import { runAudit, createPlaceNear } from './audit.js';
import { buildLife } from './life.js';
import { buildLandmark, buildAirport, buildDepots } from './landmarks.js';
import { buildStations } from './stations.js';
import { buildTrain } from './train.js';
import { buildSky } from './sky.js';
import { createCamera } from './camera.js';
import { buildHorizon } from './horizon.js';
import { buildStreets } from './streets.js';
import { buildParks } from './parks.js';
import { buildPatrol } from './patrol.js';
import { createFader } from './fader.js';
import type * as THREE from 'three';
import type { Ctx } from './ctx.js';
import type { AppStore } from '../state/store.js';
import type { Station } from '../types.js';

/** Builds the 3D island and connects it to the store. Throws if WebGL is unavailable. */
export function createScene(canvas: HTMLCanvasElement, store: AppStore, stations: Station[], heroEl: HTMLElement) {
  const N = stations.length;
  // the builders below fill in the rest of the context in order (see ctx.ts)
  const ctx = createCore(canvas) as Ctx;
  const { T, R, sc, cam, domeM } = ctx;

  // build order matters: it fixes the seeded random sequence (see core.ts)
  buildTrack(ctx, stations);
  createLayout(ctx, stations);
  createBuildings(ctx);
  buildCity(ctx);
  buildOutskirts(ctx);
  buildVillage(ctx);
  runAudit(ctx);
  ctx.placeNear = createPlaceNear(ctx);
  const updateLife = buildLife(ctx);
  buildLandmark(ctx);
  const stationsView = buildStations(ctx, stations);
  buildAirport(ctx);
  buildDepots(ctx);
  buildParks(ctx);   // own random seed too; before the street props so they keep out of the parks
  buildPatrol(ctx);
  buildStreets(ctx); // own random seed: safe to sit anywhere after the stations
  ctx.train = buildTrain(ctx);
  const sky = buildSky(ctx, store, heroEl);
  buildHorizon(ctx);
  const camera = createCamera(ctx, store, N);
  camera.bind(stationsView.picks);
  ctx.view = camera.v; // labels read the zoom so they do not balloon when zoomed in
  const { train } = ctx;
  // start at the station the store already holds (for example from ?station= in the URL)
  train.m.pos = train.m.target = ctx.SU[store.getState().station];
  // the 3D can load after a ride was already chosen (for example from the recruiter view): the stops behind the train count as passed
  { const st = store.getState(), v = new Set(st.visited); for (let i = 0; i < st.station; i++) v.add(i); if (v.size !== st.visited.size) store.setState({ visited: v }); }
  // first visit at the first stop: the train rolls in to Hometown (the camera follows it)
  if (store.getState().station === 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { train.m.pos = Math.max(-.02, ctx.SU[0] - .03); train.rideTo(ctx.SU[0]); }

  const fade = createFader(ctx); // copies tall buildings' materials: must run before the material pass
  const ctr = new T.Vector3();

  // material pass: colours to linear space, textures to sRGB, metals toned down
  const seenM = new Set<THREE.Material>();
  sc.traverse(o => {
    const mat = (o as THREE.Mesh).material, ms = mat ? (Array.isArray(mat) ? mat : [mat]) : [];
    ms.forEach(mm => {
      const m = mm as THREE.MeshStandardMaterial & Record<'map' | 'emissiveMap', THREE.Texture | null>;
      if (seenM.has(mm) || mm === domeM) return; seenM.add(mm);
      if (m.color && !(mm as THREE.SpriteMaterial).isSpriteMaterial) m.color.convertSRGBToLinear();
      if (m.isMeshStandardMaterial && m.metalness >= .2) m.metalness *= .4; // no reflection map: keep metal and glass from going dark
      if (m.emissive) m.emissive.convertSRGBToLinear();
      (['map', 'emissiveMap'] as const).forEach(k => { const tx = m[k]; if (tx) { tx.encoding = T.sRGBEncoding; tx.needsUpdate = true; } });
      m.needsUpdate = true;
    });
  });
  ctx.trainLamp.color.convertSRGBToLinear();

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    R.setPixelRatio(Math.min(devicePixelRatio, ctx.dprCap)); R.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = store.getState().cabView ? 72 : 50; cam.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(canvas); size();

  // store -> scene
  let leaveT = 0, tour = 0, tourSteps = 0, tourLoops = 0;
  store.subscribe((s, p) => {
    if (s.rideId !== p.rideId) { train.rideTo(ctx.SU[s.station], ctx.red ? [] : ctx.SU.slice(0, N)); // a short stop at each station on the way
      leaveT = 0; camera.v.idle = 0; camera.v.pan.set(0, 0); } // a new ride re-centres on the train
    if (s.cabView !== p.cabView) { camera.v.fpYaw = 0; size(); }
    if (s.autoTour && !p.autoTour) { tour = 0; tourSteps = 0; tourLoops = 0; }
  });

  // only draw while the island is on screen and the tab is visible
  let onScreen = true, running = false, last = performance.now();
  const wake = () => { if (!running && onScreen && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  // the map is pinned and gets covered by the next section, so "on screen" means: not fully covered
  const coverEl = heroEl.nextElementSibling;
  const check = () => { onScreen = !coverEl || coverEl.getBoundingClientRect().top > 2; wake(); };
  addEventListener('scroll', check, { passive: true }); addEventListener('resize', check);
  document.addEventListener('visibilitychange', wake);
  const loop = (now: number) => {
    if (!onScreen || document.hidden) { running = false; return; }
    const rdt = Math.min(1, (now - last) / 1000), dt = Math.min(.05, rdt); last = now; camera.v.idle += dt;
    const s = store.getState(), cur = s.station;
    train.step(rdt);
    train.place();
    const m = train.m;
    // at the last stop, wait a moment, then roll on into the tunnel
    if (cur === N - 1 && Math.abs(m.target - m.pos) < 1e-4 && m.target < 1) { leaveT += dt; if (leaveT > 1.6) train.exit(); }
    // auto tour: a new stop every 6 s; after two full loops it pauses at the last stop
    if (s.autoTour) {
      tour += dt;
      if (tour > 6 && (Math.abs(m.target - m.pos) < 1e-3 || m.pos > 1)) {
        tour = 0;
        if (cur === N - 1 && tourSteps > 0 && ++tourLoops >= 2) s.setTour(false);
        else { tourSteps++; s.next(); }
      }
    }
    // trainMoving: riding to a station (not the roll into the tunnel after the last stop)
    const riding = train.moving && m.target <= 1;
    if (s.trainMoving !== riding) store.setState({ trainMoving: riding, rideP: riding ? 0 : 1 });
    // a ticket is validated as soon as the train passes its station, even without stopping there
    if (riding) for (let i = 0; i < N; i++) {
      if (m.dir > 0 && i !== s.station && !s.visited.has(i) && ctx.SU[i] > m.s0 && ctx.SU[i] <= m.pos + 1e-6) { store.setState({ visited: new Set(store.getState().visited).add(i) }); break; }
      // riding back, the stops the train leaves behind lose their stamp, so the tickets match the line
      if (m.dir < 0 && i > s.station && s.visited.has(i) && ctx.SU[i] > m.pos + 1e-4) { const v = new Set(store.getState().visited); v.delete(i); store.setState({ visited: v }); break; }
    }
    if (riding) { const rp = Math.round(Math.max(0, Math.min(1, (m.pos - m.s0) / ((m.target - m.s0) || 1))) * 100) / 100; if (rp !== s.rideP) store.setState({ rideP: rp }); }
    stationsView.update(now, cur, s.cabView);
    camera.update(rdt, dt);
    sky.update(now);
    updateLife(now, dt);
    ctx.tickers.forEach(f => f(now, dt));
    ctx.plane.update(cur === N - 1 && m.pos >= ctx.SU[N - 1] - 1e-3, rdt); // at the last stop, or rolling on into the tunnel
    ctr.copy(stationsView.st[cur].p).setY(stationsView.st[cur].p.y + 1);
    fade(cam.position, s.cabView ? [] : [ctr, ctx.camT], rdt);
    R.render(sc, cam);
    requestAnimationFrame(loop);
  };
  train.place(); ctx.camT.copy(train.cars[0].position); wake();
  if (location.search.includes('debugctx')) window.__ctx = { ctx, camera }; // test hook: ?debugctx=1 exposes the scene for screenshots
  return ctx;
}
