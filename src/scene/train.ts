import type * as THREE from 'three';
import type { Ctx } from './ctx.js';

/** One ride: start, direction, length, accelerate/cruise times, speed, total time T and time so far t. */
interface Move { s0: number; dir: number; D: number; ta: number; tc: number; v: number; acc: number; T: number; t: number }

/**
 * The train: three cars on the curve (cab, middle, tail), with smooth motion
 * (accelerate out of a station, cruise, brake into the next).
 * Position is a curve parameter u in 0..1; values outside that range hide the train in the tunnels.
 */
export function buildTrain(ctx: Ctx) {
  const { T, sc, M, curve, gapU: gap } = ctx;
  const cars: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) {
    const car = new T.Group();
    // the lead car has the driver's cab; the train only runs forward, so the last car ends in a flat back with tail lights
    const cab = k === 0, tail = k === 2;
    const body = new T.Mesh(new T.BoxGeometry(1.8, 1.7, 3.4), M(cab ? 0xe2412f : 0xf4f4f0, { roughness: .5 })); body.position.y = 1.2; body.castShadow = true; car.add(body);
    const stripe = new T.Mesh(new T.BoxGeometry(1.84, .3, 3.42), M(cab ? 0xffc23d : 0xe2412f)); stripe.position.y = .7; car.add(stripe);
    const win = new T.Mesh(new T.BoxGeometry(1.86, .6, 2.6), M(0x24333a, { roughness: .2, metalness: .4 })); win.position.y = 1.5; car.add(win);
    if (cab) {
      const nose = new T.Mesh(new T.BoxGeometry(1.7, 1, 0.8), M(0xe2412f)); nose.position.set(0, 1, 1.9); car.add(nose);
      const lamp = new T.Mesh(new T.SphereGeometry(.18, 8, 8), new T.MeshBasicMaterial({ color: 0xfff2b0 })); lamp.position.set(0, 1.2, 2.32); car.add(lamp); car.userData.hl = lamp;
    }
    if (tail) {
      // flat end wall with a small door window and a gangway frame, plus two red tail lights
      const back = new T.Mesh(new T.BoxGeometry(1.82, 1.72, .08), M(0xd9dfe2, { roughness: .6 })); back.position.set(0, 1.2, -1.74); car.add(back);
      const door = new T.Mesh(new T.BoxGeometry(.6, .5, .04), M(0x24333a, { roughness: .2, metalness: .4 })); door.position.set(0, 1.55, -1.79); car.add(door);
      const tlM = new T.MeshBasicMaterial({ color: 0xff3b2f });
      [-.62, .62].forEach(x => { const t = new T.Mesh(new T.BoxGeometry(.22, .14, .05), tlM); t.position.set(x, .62, -1.8); car.add(t); });
    }
    sc.add(car); cars.push(car);
  }
  const LEN = curve.getLength(), ACC = 3.5, VMAX = 10;
  /** pos/target: now and the end of the ride; s0: where the ride began; legs: stops still ahead; wait: dwell left at a stop */
  const m: { pos: number; target: number; dir: number; tm: Move | null; s0: number; legs: number[]; wait: number } = { pos: ctx.SU[0], target: ctx.SU[0], dir: 0, tm: null, s0: ctx.SU[0], legs: [], wait: 0 };
  const DWELL = 1.1;
  const startMove = (to: number, quick = false) => {
    // the ride is always shown, even with reduced motion: the visitor asked for it, and the camera follows the train
    const D = Math.abs(to - m.pos) * LEN; if (D < .01) { m.pos = to; m.tm = null; return; }
    // an unhurried ride: gentle start and braking; only long hops speed up, so one ride stays under ~9 s
    // a ride with stops on the way keeps each leg to ~4 s, so the whole trip from the first stop stays around 20 s
    const vmax = Math.max(VMAX, D / (quick ? 3 : 7)), acc = Math.max(ACC, vmax / (quick ? 1.6 : 2.4));
    const ta = Math.min(vmax / acc, Math.sqrt(D / acc)), v = acc * ta, tc = Math.max(0, (D - acc * ta * ta) / v);
    m.dir = Math.sign(to - m.pos);
    m.tm = { s0: m.pos, dir: Math.sign(to - m.pos), D, ta, tc, v, acc, T: 2 * ta + tc, t: 0 };
  };
  const step = (dt: number) => {
    const tm = m.tm; if (!tm) return;
    tm.t = Math.min(tm.T, tm.t + dt); const { t, ta, tc, v, acc, T: TT, D } = tm;
    const sd = t < ta ? .5 * acc * t * t : t < ta + tc ? .5 * acc * ta * ta + v * (t - ta) : D - .5 * acc * (TT - t) ** 2;
    m.pos = tm.s0 + tm.dir * sd / LEN;
    if (tm.t >= TT) { m.pos = tm.s0 + tm.dir * D / LEN; m.tm = null; if (m.legs.length) m.wait = DWELL; else m.pos = m.target; }
  };
  const tick = (dt: number) => {
    if (!m.tm && m.legs.length) { m.wait -= dt; if (m.wait <= 0) startMove(m.legs.shift()!, true); return; }
    step(dt);
  };
  const place = () => {
    cars.forEach((c, k) => {
      const raw = m.pos + (1 - k) * gap, u = Math.min(.997, Math.max(.002, raw)), p = curve.getPointAt(u), ah = curve.getPointAt(Math.min(.999, u + .002));
      c.visible = raw > .006 && raw < .994; c.position.set(p.x, p.y + .45, p.z); c.lookAt(ah.x, ah.y + .45, ah.z);
    });
  };
  /**
   * Ride to curve position u, stopping briefly at the stations on the way. The train only runs forward:
   * to reach an earlier stop it starts a new trip from the depot tunnel before the first station,
   * after a short hold while the camera glides back to the start.
   */
  const rideTo = (u: number, stops: number[] = []) => {
    let hold = 0;
    if (u < m.pos - 1e-4) { m.pos = Math.max(-.02, ctx.SU[0] - .03); m.tm = null; hold = ctx.red ? 0 : .9; }
    m.target = u; m.s0 = m.pos; m.wait = hold;
    const on = stops.filter(x => x - m.pos > 1e-4 && u - x > 1e-4).sort((x, y) => x - y);
    if (hold) { m.legs = [...on, u]; return; }
    m.legs = on.length ? [...on.slice(1), u] : [];
    startMove(on.length ? on[0] : u, on.length > 0);
  };
  /** Leave the last station into the end tunnel. */
  const exit = () => { m.target = 1 + 2.5 * gap; m.s0 = m.pos; m.legs = []; startMove(m.target); };
  return { cars, m, step: tick, place, rideTo, exit, get moving() { return !!m.tm || m.legs.length > 0; }, get head() { return cars[0]; } };
}
