import type * as THREE from 'three';
import type { Ctx } from './ctx.js';
import type { AppStore } from '../state/store.js';

/** Camera state. npitch: tilt used on narrow (phone) screens; zoom: pinch factor; endK: 0..1 blend into the airport framing. */
export interface CameraView {
  yaw: number; pitch: number; npitch: number; zoom: number; dist: number; idle: number; fpYaw: number; /** 0 = front cab, 1 = rear cab (train running back) */ rev: number;
  drag: { x: number; y: number; yaw: number; pitch: number; fy: number } | null;
  pan: THREE.Vector2;
  panDrag: { x: number; y: number } | null;
  endK?: number;
}

/**
 * Camera: orbit around the train (drag to look), auto framing on narrow screens and at the last stop,
 * cab view from the driver's seat, and click/tap on a station to ride there.
 */
export function createCamera(ctx: Ctx, store: AppStore, stationsCount: number) {
  const { T, cam, canvas: cv, camT, red, train, curve, SU, AP, gapU: gap } = ctx;
  const N = stationsCount;
  // npitch: tilt used on narrow (phone) screens; zoom: two-finger pinch factor
  const v: CameraView = { yaw: 0.6, pitch: 0.62, npitch: .95, zoom: 1, dist: 46, idle: 0, fpYaw: 0, rev: 0, drag: null, pan: new T.Vector2(), panDrag: null };
  const lp = new T.Vector3();
  const ray = new T.Raycaster(), mv = new T.Vector2(); let downAt: [number, number] | null = null;
  const pts = new Map<number, { x: number; y: number }>(); // active pointers, for two-finger tilt and pinch zoom
  let pinch: { d: number; y: number; zoom: number; np: number; p: number } | null = null;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), y: (a.y + b.y) / 2 }; };

  const bind = (picks: THREE.Object3D[]) => {
    // desktop: Ctrl + wheel (or a trackpad pinch) zooms; a plain wheel keeps scrolling the page
    cv.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      v.zoom = Math.max(.45, Math.min(1.5, v.zoom * Math.exp(e.deltaY * .0015))); v.idle = 0;
    }, { passive: false });
    // desktop: hold the middle button and drag to move the view around
    cv.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); // no auto-scroll cursor
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button === 1) { cv.setPointerCapture(e.pointerId); v.panDrag = { x: e.clientX, y: e.clientY }; return; }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId);
      if (pts.size === 2) { const t = two(); pinch = { d: t.d, y: t.y, zoom: v.zoom, np: v.npitch, p: v.pitch }; v.drag = null; downAt = null; return; }
      v.drag = { x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch, fy: v.fpYaw }; downAt = [e.clientX, e.clientY];
    });
    cv.addEventListener('pointermove', e => {
      if (v.panDrag) {
        const k = v.dist * v.zoom * .0016, dx = (e.clientX - v.panDrag.x) * k, dy = (e.clientY - v.panDrag.y) * k, c = Math.cos(v.yaw), sn = Math.sin(v.yaw);
        v.pan.x += -c * dx - sn * dy; v.pan.y += sn * dx - c * dy; // grab the map: it follows the cursor
        if (v.pan.length() > 35) v.pan.setLength(35);
        v.panDrag = { x: e.clientX, y: e.clientY }; v.idle = 0; return;
      }
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2) {
        // two fingers: pinch to zoom, move up/down together to tilt
        const t = two(), dy = (t.y - pinch.y) * 0.005;
        v.zoom = Math.max(.55, Math.min(1.4, pinch.zoom * pinch.d / Math.max(t.d, 1)));
        v.npitch = Math.max(.35, Math.min(1.25, pinch.np + dy)); v.pitch = Math.max(.25, Math.min(1.25, pinch.p + dy)); v.idle = 0;
        return;
      }
      const d = v.drag; if (!d) return;
      if (store.getState().cabView) { v.fpYaw = d.fy - (e.clientX - d.x) * 0.005; v.idle = 0; return; }
      v.yaw = d.yaw - (e.clientX - d.x) * 0.006; v.pitch = Math.max(.25, Math.min(1.25, d.pitch + (e.clientY - d.y) * 0.004)); v.idle = 0;
    });
    const end = (e: PointerEvent) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
    cv.addEventListener('pointerup', e => {
      if (v.panDrag && e.button === 1) { v.panDrag = null; return; }
      end(e); v.drag = null;
      if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6) {
        const r = cv.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mv, cam);
        const h = ray.intersectObjects(picks, false).find(x => x.object.visible); if (h) store.getState().goTo(h.object.userData.i);
      }
      downAt = null;
    });
    cv.addEventListener('pointercancel', e => { end(e); v.drag = null; v.panDrag = null; downAt = null; });
  };

  const update = (rdt: number, dt: number) => {
    const { station: cur, cabView: fp } = store.getState();
    const pos = train.m.pos, drag = v.drag;
    // the wide airport framing only once the train has arrived at the last stop: while riding, the camera follows the lead car
    const arrived = cur === N - 1 && (!train.moving || train.m.target > 1); // also while it rolls on into the end tunnel
    v.endK = (v.endK || 0) + ((arrived ? 1 : 0) - (v.endK || 0)) * (1 - Math.exp(-rdt * 2));
    if (arrived && !drag && v.idle < 6) { const d = Math.atan2(Math.sin(.12 - v.yaw), Math.cos(.12 - v.yaw)); v.yaw += d * (red ? 1 : 1 - Math.exp(-rdt * 1.6)); }
    else if (!drag && v.idle > 4 && !red) v.yaw += dt * .05;
    const narrow = cam.aspect < 1.1;
    lp.copy(train.head.position); lp.lerp(AP, .5 * v.endK);
    if (pos <= SU[N - 1] + .004 || cur === N - 1 && pos < 1) camT.lerp(lp, 1 - Math.exp(-rdt * 3.2)); // follow the train, also with reduced motion
    const hf = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), fit = 27.5 / Math.sin(Math.min(hf, cam.fov * Math.PI / 180) / 2);
    const dd = (narrow ? fit : v.dist) * (1 + .3 * v.endK) * v.zoom, pp = narrow ? v.npitch : v.pitch, yaw = v.yaw;
    const ok = narrow ? 0 : 1 - v.endK, ox = ok * (-Math.cos(yaw) * 6 + Math.sin(yaw) * 1.5), oz = ok * (Math.sin(yaw) * 6 + Math.cos(yaw) * 1.5), fx = camT.x + ox + (fp ? 0 : v.pan.x), fz = camT.z + oz + (fp ? 0 : v.pan.y);
    cam.position.set(fx + Math.sin(yaw) * Math.cos(pp) * dd, camT.y + Math.sin(pp) * dd, fz + Math.cos(yaw) * Math.cos(pp) * dd);
    cam.lookAt(fx, camT.y - 2, fz);
    for (const k of [0, 3]) { const hl = train.cars[k].userData.hl; if (hl) hl.visible = !fp; }
    // cab view sits in the cab at the front of the ride: going back, the driver moves to the rear cab, like a real metro
    const rt = train.m.dir < 0 ? 1 : 0;
    v.rev = red ? rt : v.rev + Math.sign(rt - v.rev) * Math.min(Math.abs(rt - v.rev), rdt / .5);
    if (fp) {
      if (!drag) v.fpYaw *= Math.exp(-rdt * .8);
      const pose = (front: boolean) => {
        const u = Math.min(.994, Math.max(.006, front ? pos + gap : pos - 2 * gap)), p = curve.getPointAt(u), a = curve.getPointAt(Math.min(.999, u + .01)), b = curve.getPointAt(Math.max(.001, u - .01));
        const sg = front ? 1 : -1, dx = (a.x - b.x) * sg, dz = (a.z - b.z) * sg, dl = Math.hypot(dx, dz) || 1;
        return { x: p.x + dx / dl * 1.7, y: p.y + 1.9, z: p.z + dz / dl * 1.7, dx: dx / dl, dz: dz / dl, ly: (front ? a.y : b.y) + 1.2 };
      };
      const f = pose(true), r = pose(false), k = v.rev * v.rev * (3 - 2 * v.rev);
      // the switch is a short arc over the roof, turning to face the new direction
      const hy = Math.atan2(f.dx, f.dz) + v.fpYaw, ry = Math.atan2(r.dx, r.dz) + v.fpYaw, dy = Math.atan2(Math.sin(ry - hy), Math.cos(ry - hy)), h = hy + dy * k;
      const x = f.x + (r.x - f.x) * k, y = f.y + (r.y - f.y) * k + Math.sin(k * Math.PI) * 2.2, z = f.z + (r.z - f.z) * k;
      cam.position.set(x, y, z); cam.lookAt(x + Math.sin(h) * 3, f.ly + (r.ly - f.ly) * k, z + Math.cos(h) * 3);
    }
  };
  return { v, bind, update };
}
