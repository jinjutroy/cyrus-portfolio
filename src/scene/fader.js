/**
 * Fades tall buildings (Landmark 81, glass towers, mid-rise offices) that stand between the
 * camera and the current station, so they never hide the stop the card is talking about.
 * Each tall building gets its own copy of its materials, so fading one leaves the others alone.
 * Call before the material pass in scene/index.js, so the copies get the same colour treatment.
 */
export function createFader(ctx) {
  const { T, PUTS, blds } = ctx;
  const groups = PUTS.filter(g => g.parent && g.userData.tall);
  if (ctx.landmark) groups.push(ctx.landmark);
  const bb = new T.Box3();
  const items = groups.map(g => {
    g.updateMatrixWorld(true); bb.setFromObject(g);
    const mats = [], own = new Map();
    g.traverse(o => {
      if (!o.isMesh) return;
      const swap = m => { if (!own.has(m)) { const c = m.clone(); own.set(m, c); mats.push(c); if (blds.includes(m)) blds.push(c); } return own.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    });
    return { g, mats, x: (bb.min.x + bb.max.x) / 2, z: (bb.min.z + bb.max.z) / 2, r: Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, top: bb.max.y + .5, op: 1 };
  });
  const a = new T.Vector3(), p = new T.Vector3();
  const blocks = (it, from, to) => {
    for (let k = 1; k < 16; k++) {
      p.lerpVectors(from, to, k / 16);
      if (p.y < it.top && Math.hypot(p.x - it.x, p.z - it.z) < it.r) return true;
    }
    return false;
  };
  /** from: camera position; targets: points that must stay visible (station and train). */
  return (from, targets, dt) => {
    items.forEach(it => {
      const hide = targets.some(t => blocks(it, from, t)), goal = hide ? .18 : 1;
      if (Math.abs(goal - it.op) < .005 && (it.op === 1 || hide)) return;
      it.op += (goal - it.op) * Math.min(1, dt * 6); if (Math.abs(goal - it.op) < .005) it.op = goal;
      const solid = it.op >= .999;
      it.mats.forEach(m => { m.opacity = it.op; m.transparent = !solid; m.depthWrite = solid; });
    });
  };
}
