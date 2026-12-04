import * as THREE from 'three';

export type Col = THREE.Color | string | number;

/**
 * Renderer, scene, camera, base lights and the small helpers every builder uses.
 * Everything is collected on one shared context object `ctx`.
 * NOTE: the seeded random `rnd` is consumed in build order. Keep builders in the
 * same order in scene/index.ts or houses and trees move to new spots.
 */
export function createCore(canvas: HTMLCanvasElement) {
  const T = THREE;
  const red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // lite: phones and small screens get hard shadows, a smaller shadow map and a lower pixel ratio
  const lite = matchMedia('(pointer: coarse)').matches || innerWidth < 700, dprCap = lite ? 1.5 : 2;
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, dprCap)); R.shadowMap.enabled = true; R.shadowMap.type = lite ? T.PCFShadowMap : T.PCFSoftShadowMap;
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .82;
  const sc = new T.Scene();
  const domeM = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(0x69bde6) }, bot: { value: new T.Color(0xdcf2f8) } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float k=smoothstep(-.05,.6,vP.y);gl_FragColor=vec4(mix(bot,top,k),1.);}',
  });
  const dome = new T.Mesh(new T.SphereGeometry(320, 32, 16), domeM); sc.add(dome); sc.fog = new T.Fog(0xbfe0ea, 70, 150);
  const cam = new T.PerspectiveCamera(45, 1, 0.1, 400);
  const hemi = new T.HemisphereLight(0xfff1dc, 0x3d7f8a, 0.75); sc.add(hemi);
  const sunL = new T.DirectionalLight(0xffd3a1, 1.0); sunL.position.set(-30, 45, 25); sunL.castShadow = true;
  sunL.shadow.mapSize.setScalar(lite ? 1024 : 2048); sunL.shadow.bias = -.0004; sunL.shadow.normalBias = .03;
  Object.assign(sunL.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 120 }); sc.add(sunL); sc.add(sunL.target);

  const M = (c: Col, o: THREE.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, flatShading: true }, o));
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; sc.add(o); return o; };
  const rnd = (s => () => (s = (s * 9301 + 49297) % 233280) / 233280)(7);
  const blds: THREE.MeshStandardMaterial[] = []; // emissive materials that glow at night
  const cnv = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
  const grain = (x: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => { for (let i = 0; i < n; i++) { x.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };

  // facade texture: kind 0 glass tower, 1 tube house, 2 home
  const FC: Record<string, THREE.MeshStandardMaterial> = {};
  /** kind 0 glass tower, 1 tube house, 2 home */
  const facade = (base: string, floors: number, cols: number, kind: 0 | 1 | 2) => {
    const key = [base, floors, cols, kind].join(); if (FC[key]) return FC[key];
    const W = 128, H = 256, [c, x] = cnv(W, H), [e, y] = cnv(W, H); x.fillStyle = base; x.fillRect(0, 0, W, H); grain(x, W, H, 900, .05); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
    const fh = H / floors, cw = W / cols;
    for (let f = 0; f < floors; f++) {
      x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, f * fh, W, kind ? 3 : 2);
      for (let k = 0; k < cols; k++) {
        const g = kind === 1 && f === floors - 1;
        const wx = k * cw + cw * (kind ? .18 : .06), wy = f * fh + fh * (kind ? .2 : .12), ww = cw * (kind ? .64 : .88), wh = fh * (g ? .75 : kind ? .55 : .76);
        if (g) { x.fillStyle = '#8d949b'; x.fillRect(wx, wy, ww, wh); x.fillStyle = 'rgba(0,0,0,.18)'; for (let l = wy; l < wy + wh; l += 4) x.fillRect(wx, l, ww, 1); continue; }
        const gr = x.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, '#33485c'); gr.addColorStop(.55, '#7fa3bd'); gr.addColorStop(1, '#2a3b4c'); x.fillStyle = gr; x.fillRect(wx, wy, ww, wh);
        x.strokeStyle = kind ? '#f4efe6' : '#c9d3da'; x.lineWidth = kind ? 3 : 1.5; x.strokeRect(wx, wy, ww, wh);
        if (kind) { x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke(); }
        if (rnd() < .55) { y.fillStyle = rnd() < .7 ? '#ffcf80' : '#fff1d0'; y.fillRect(wx + 1, wy + 1, ww - 2, wh - 2); }
      }
    }
    const tm = new T.CanvasTexture(c), te = new T.CanvasTexture(e);
    const m = new T.MeshStandardMaterial({ map: tm, emissiveMap: te, emissive: 0xffc870, emissiveIntensity: 0, roughness: kind ? .85 : .45, metalness: kind ? 0 : .25 });
    blds.push(m); return FC[key] = m;
  };
  const plain = (c: Col, o: THREE.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o));
  const roofM = plain(0xc9c4bb), tileM = plain(0xb5523b, { roughness: .7 }), railM = plain(0xf4f4f4), darkM = plain(0x3a3f45, { roughness: .95 });
  const PUTS: THREE.Object3D[] = [];
  const putG = <G extends THREE.Object3D>(g: G, x: number, z: number, ry: number): G => { PUTS.push(g); g.position.set(x, .8, z); g.rotation.y = ry; g.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = o.receiveShadow = true; } }); sc.add(g); return g; };
  const bx = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };

  // floating name label (sprite)
  const label = (txt: string, col: number) => {
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 512; c.height = 128;
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(40, 8); x.arcTo(504, 8, 504, 120, 40); x.arcTo(504, 120, 8, 120, 40); x.arcTo(8, 120, 8, 8, 40); x.arcTo(8, 8, 504, 8, 40); x.fill();
    x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.beginPath(); x.arc(64, 64, 26, 0, 7); x.fill();
    x.fillStyle = '#13161c'; x.font = '700 54px "Be Vietnam Pro", sans-serif'; x.textBaseline = 'middle';
    // long names shrink to fit the pill instead of being cut off
    const fs = Math.min(54, Math.floor(54 * 370 / Math.max(1, x.measureText(txt).width))); x.font = `700 ${fs}px "Be Vietnam Pro", sans-serif`; x.fillText(txt, 108, 68);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, toneMapped: false })); s.scale.set(8, 2, 1); s.renderOrder = 9; sc.add(s); return s;
  };

  return {
    T, R, sc, cam, dome, domeM, hemi, sunL, red, canvas, lite, dprCap,
    M, add, rnd, blds, cnv, grain, facade, plain, roofM, tileM, railM, darkM, PUTS, putG, bx, label,
    camT: new T.Vector3(), // camera focus point, shared by camera and sky
    nf: 0,                 // night factor 0..1, written by sky
    tickers: [] as ((now: number, dt: number) => void)[],           // small per-frame animations: (now, dt) => void
    Q: innerWidth < 700 ? .6 : 1, // fewer cars/people on small screens
  };
}
