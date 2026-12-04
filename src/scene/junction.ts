import type * as THREE from 'three';
import type { Ctx } from './ctx.js';

/**
 * The junction in the city between Knorex and the last station: one faded branch runs off over the sea and fades out
 * (another possible direction); the main line on to "Your team" and the airport is the one this journey takes.
 * When the train sets off for the last stop, the signal turns green and that line lights up in emerald.
 */
export function buildJunction(ctx: Ctx) {
  const { T, sc, M, curve, SU, gapU: gap } = ctx;
  const J = SU[SU.length - 1] - gap * 2.6, P = curve.getPointAt(J), tg = curve.getTangentAt(J);
  const yaw = Math.atan2(tg.x, tg.z);
  const g = new T.Group(); sc.add(g);

  // the branch not taken: it curves away from the islands, sinks a little and fades into the sea haze
  const SEG = 7, away = Math.cos(yaw - .5) < Math.cos(yaw + .5) ? -1 : 1; // the side that heads north, out to open sea
  for (const side of [away]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, a = yaw + side * (.06 + .62 * t * t), d = t * 34;
      pts.push(new T.Vector3(P.x + Math.sin(a) * d, P.y - .9 * t, P.z + Math.cos(a) * d));
    }
    const c = new T.CatmullRomCurve3(pts);
    for (let s = 0; s < SEG; s++) {
      const u0 = s / SEG, u1 = (s + 1) / SEG, sub = c.getSpacedPoints(24).slice(Math.round(u0 * 24), Math.round(u1 * 24) + 1);
      const sc2 = new T.CatmullRomCurve3(sub), op = .95 * (1 - s / SEG) ** 1.1;
      const beam = new T.Mesh(new T.TubeGeometry(sc2, 8, .85, 8, false), M(0x3f9a84, { transparent: true, opacity: op, depthWrite: false }));
      const rail = new T.Mesh(new T.TubeGeometry(sc2, 8, .22, 6, false), M(0xe8eef0, { transparent: true, opacity: op * .9, depthWrite: false })); rail.position.y = .75;
      g.add(beam, rail);
      if (s < 4) { const p = sc2.getPointAt(.5); const pil = new T.Mesh(new T.CylinderGeometry(.07, .1, p.y + .6, 6), M(0xd9dfe2, { transparent: true, opacity: op })); pil.position.set(p.x, (p.y - .6) / 2, p.z); g.add(pil); }
    }
  }

  // the line taken: an emerald glow laid over the track from the junction to the airport
  const glowPts = curve.getSpacedPoints(400).filter((_, i) => i / 400 >= J - .004);
  const glowC = new T.CatmullRomCurve3(glowPts);
  const glowM = new T.MeshBasicMaterial({ color: 0x2fe3a9, transparent: true, opacity: 0, depthWrite: false });
  const glow = new T.Mesh(new T.TubeGeometry(glowC, 120, 1.05, 8, false), glowM); glow.renderOrder = 2; g.add(glow);

  // the switch signal at the fork: red while the train is elsewhere, green once it has chosen this line
  const post = new T.Mesh(new T.CylinderGeometry(.09, .09, 2.4, 6), M(0x3a3f45)); post.position.set(P.x - tg.z * 1.6, P.y + 1.2, P.z + tg.x * 1.6); g.add(post);
  const lampM = new T.MeshBasicMaterial({ color: 0xe2412f });
  const lamp = new T.Mesh(new T.SphereGeometry(.28, 10, 10), lampM); lamp.position.set(post.position.x, P.y + 2.5, post.position.z); g.add(lamp);

  let k = 0, t = 0;
  const red = new T.Color(0xe2412f), green = new T.Color(0x2fe3a9);
  /** chosen: the train is on its way to, or at, the last stop */
  const update = (dt: number, chosen: boolean) => {
    t += dt;
    k += ((chosen ? 1 : 0) - k) * Math.min(1, dt * (ctx.red ? 60 : 1.8));
    lampM.color.copy(red).lerp(green, k);
    glowM.opacity = k * (ctx.red ? .5 : .38 + .14 * Math.sin(t * 2.4));
    glow.visible = k > .01;
  };
  return { update, J };
}
