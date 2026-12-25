/* Shapes. Every part starts at its inboard face (the origin) and grows along its own +y axis.
   A part is built from geometry sorted by material, then merged, so each part draws in a few calls. */
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------- surfaces ---------- */
function tex(w, h, draw, { repeat = true, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const grey = (v) => { const g = Math.round(v); return `rgb(${g},${g},${g})`; };
const panels = (n, base, vary, line) => (x, w, h) => {
  const s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = grey(base + (rnd() - 0.5) * vary); x.fillRect(i * s, j * s, s, s); }
  x.strokeStyle = grey(line); x.lineWidth = w / 170;
  for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
  x.fillStyle = grey(line + 30);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { x.beginPath(); x.arc((i + a) * s, (j + b) * s, w / 300, 0, 7); x.fill(); }
};
const quilt = (x, w, h) => {
  x.fillStyle = grey(226); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { const r = 10 + rnd() * 40, a = rnd() * w, b = rnd() * h; const g = x.createRadialGradient(a, b, 0, a, b, r); const v = rnd() > .5 ? 255 : 120; g.addColorStop(0, `rgba(${v},${v},${v},.16)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); }
  x.strokeStyle = 'rgba(90,90,90,.5)'; x.lineWidth = 2;
  for (const p of [0, .5]) { x.beginPath(); x.moveTo(p * w, 0); x.lineTo(p * w, h); x.moveTo(0, p * h); x.lineTo(w, p * h); x.stroke(); }
};
const cells = (bg, cell, bus, nx, ny) => (x, w, h) => {
  x.fillStyle = bus; x.fillRect(0, 0, w, h);
  const a = w / nx, b = h / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { x.fillStyle = (i + j) % 5 ? cell : bg; x.fillRect(i * a + 1.5, j * b + 1.5, a - 3, b - 3); }
};
let M = null;
export function materials() {
  if (M) return M;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const pan = tex(512, 512, panels(4, 232, 26, 150)), panB = tex(512, 512, panels(4, 128, 18, 60), { color: false });
  const quil = tex(512, 512, quilt), radT = tex(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9ced4'; for (let i = 0; i < 8; i++) x.fillRect(i * w / 8, 0, 2, h); x.fillRect(0, 0, w, 5); });
  const wingF = tex(256, 256, cells('#33264a', '#2b2142', '#c98a3c', 8, 8)), wingL = tex(256, 256, cells('#ffffff', '#f4f4f4', '#8a8a8a', 8, 8));
  const ruA = tex(256, 256, cells('#26305e', '#1c2650', '#7d8bb0', 6, 6)), tile = tex(256, 256, panels(8, 60, 14, 30));
  M = {
    us: std({ color: '#d9dde2', map: pan, bumpMap: panB, bumpScale: 1.2, metalness: .45, roughness: .42 }),
    smooth: std({ color: '#e6e8ea', map: pan, metalness: .35, roughness: .35 }),
    ru: std({ color: '#d5d2c2', map: quil, bumpMap: quil, bumpScale: 2, metalness: .05, roughness: .8 }),
    ruDark: std({ color: '#8d9a86', map: quil, metalness: .05, roughness: .85 }),
    white: std({ color: '#f3f4f5', metalness: .05, roughness: .5 }),
    metal: std({ color: '#aab1b9', metalness: .8, roughness: .35 }),
    truss: std({ color: '#c3c8ce', metalness: .6, roughness: .45 }),
    dark: std({ color: '#33383f', metalness: .4, roughness: .6 }),
    black: std({ color: '#3a3d42', map: tile, metalness: .05, roughness: .8 }),
    foil: std({ color: '#d2a24c', map: quil, bumpMap: quil, bumpScale: 2, metalness: .75, roughness: .35 }),
    glass: std({ color: '#0f1c28', metalness: .9, roughness: .08 }),
    rad: std({ color: '#f6f7f8', map: radT, metalness: .05, roughness: .4, side: THREE.DoubleSide }),
    wing: std({ color: '#ffffff', map: wingF, metalness: .5, roughness: .32, emissive: '#4a2a14', emissiveIntensity: .4, side: THREE.DoubleSide }),
    wingBack: std({ color: '#d98f3a', metalness: .3, roughness: .5, emissive: '#7a4210', emissiveIntensity: .35, side: THREE.DoubleSide }),
    roll: std({ color: '#9fb2ff', map: wingF, metalness: .5, roughness: .25, emissive: '#14204a', emissiveIntensity: .5, side: THREE.DoubleSide }),
    ruWing: std({ color: '#ffffff', map: ruA, metalness: .45, roughness: .32, emissive: '#101a3c', emissiveIntensity: .5, side: THREE.DoubleSide }),
    beam: std({ color: '#eceae4', map: quil, bumpMap: quil, bumpScale: 3, metalness: 0, roughness: .85 }),
    orange: std({ color: '#e0642e', metalness: .1, roughness: .6 }),
    skin: std({ color: '#c08a68', roughness: .7 }), blue: std({ color: '#2f6bb3', roughness: .75 }), khaki: std({ color: '#8f8672', roughness: .85 }), rack: std({ color: '#cfd4d6', map: pan, roughness: .7 }), lamp: std({ color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 1.6 }), sand: std({ color: '#8d8b80', roughness: .95 }), soot: std({ color: '#8b8580', roughness: .85 }), canopy: std({ color: '#ffffff', roughness: .8, side: THREE.DoubleSide }), canopyO: std({ color: '#ff6b2e', roughness: .8, side: THREE.DoubleSide }),
    light: wingL,
  };
  for (const [k, m] of Object.entries(M)) if (m.isMaterial) m.name = k;
  return M;
}
const GRID = new Set(['wing', 'roll', 'ruWing', 'wingBack']);
const tints = new Map();
/** The same surface in one flat colour, for the country and year views. */
export function tinted(mat, color, ghost) {
  const key = mat.uuid + color + (ghost ? 'g' : '');
  if (tints.has(key)) return tints.get(key);
  const m = mat.clone();
  m.color.set(color);
  if (GRID.has(mat.name)) { m.map = M.light; m.metalness = .15; m.roughness = .5; m.emissive.set(color); m.emissiveIntensity = .22; }
  else { m.metalness = Math.min(.25, m.metalness); m.emissive.set(color); m.emissiveIntensity = .1; if (['dark', 'glass', 'black'].includes(mat.name)) m.color.multiplyScalar(.45); }
  if (ghost) { m.transparent = true; m.opacity = .13; m.depthWrite = false; m.emissiveIntensity = .05; }
  tints.set(key, m);
  return m;
}

/* ---------- builder ---------- */
function merge(list) {
  let n = 0; const gs = list.map((g) => (g.index ? g.toNonIndexed() : g)); gs.forEach((g) => { n += g.attributes.position.count; });
  const p = new Float32Array(n * 3), m = new Float32Array(n * 3), u = new Float32Array(n * 2); let o = 0;
  for (const g of gs) { p.set(g.attributes.position.array, o * 3); m.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(m, 3)); r.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return r;
}
export class Kit {
  constructor() { this.by = {}; this.g = new THREE.Group(); this.m = new THREE.Matrix4(); }
  add(mat, geo, m) { if (m) geo.applyMatrix4(m); geo.applyMatrix4(this.m); (this.by[mat] ||= []).push(geo); return this; }
  /** lathe: [radius, y] pairs, with panel-sized texture coordinates */
  lathe(mat, pts, m, seg = 40) {
    const flat = []; pts.forEach((p, i) => { flat.push(new THREE.Vector2(p[0], p[1])); if (i && i < pts.length - 1) flat.push(new THREE.Vector2(p[0], p[1])); });
    for (let i = 0; i < flat.length - 1; i += 2) {           // one band at a time keeps the shoulders crisp
      const a = flat[i], b = flat[i + 1], g = new THREE.LatheGeometry([a, b], seg), R = Math.max(a.x, b.x), uv = g.attributes.uv, pos = g.attributes.position, reps = Math.max(1, Math.round(2 * PI * R / 4.4));
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * reps, Math.abs(a.y - b.y) < .3 ? Math.hypot(pos.getX(k), pos.getZ(k)) / 4.4 : pos.getY(k) / 4.4);
      const nn = g.attributes.normal; const sl = V(b.y - a.y, -(b.x - a.x), 0).normalize();
      for (let k = 0; k < nn.count; k++) { const an = Math.atan2(pos.getX(k), pos.getZ(k)); nn.setXYZ(k, Math.sin(an) * sl.x, sl.y, Math.cos(an) * sl.x); }
      this.add(mat, g, m);
    }
    return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return this.add(mat, g.translate(x, y, z)); }
  cyl(mat, r0, r1, h, x = 0, y = 0, z = 0, axis = 'y', seg = 20) { const g = new THREE.CylinderGeometry(r1, r0, h, seg); if (axis === 'x') g.rotateZ(-PI / 2); if (axis === 'z') g.rotateX(PI / 2); return this.add(mat, g.translate(x, y, z)); }
  ball(mat, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { return this.add(mat, new THREE.SphereGeometry(r, 28, 18).scale(sx, sy, sz).translate(x, y, z)); }
  rod(mat, a, b, r = .07, seg = 6) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true);
    return this.add(mat, g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
  }
  /** flat sheet in the x-y plane of a wing: x along its length, y across, facing z */
  sheet(mat, x0, x1, y0, y1, z, tileSize, flip) {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (x1 - x0) / tileSize, uv.getY(k) * (y1 - y0) / tileSize);
    if (flip) g.rotateX(PI);
    return this.add(mat, g.translate((x0 + x1) / 2, (y0 + y1) / 2, z));
  }
  done(into = this.g) {
    const mats = materials();
    for (const [k, list] of Object.entries(this.by)) { const me = new THREE.Mesh(merge(list), mats[k]); me.castShadow = me.receiveShadow = true; me.userData.base = mats[k]; into.add(me); }
    this.by = {}; return into;
  }
}
const ring = (k, mat, r, y, w = .12) => k.lathe(mat, [[r, y - w / 2], [r + .06, y - w / 2], [r + .06, y + w / 2], [r, y + w / 2]]);
/** handrails: short bars standing off the hull */
function rails(k, r, y0, y1, n = 6, phase = .3) {
  for (let i = 0; i < n; i++) { const a = phase + i / n * 2 * PI, x = Math.cos(a) * (r + .14), z = Math.sin(a) * (r + .14); k.rod('metal', [x, y0, z], [x, y1, z], .035, 5); }
}

/* ---------- pressurised modules ---------- */
function can(k, R, L, mat = 'us', { cone = .75, neck = 1.15, rings = 2, rail = 6 } = {}) {
  k.lathe('metal', [[.01, 0], [neck, 0], [neck, .28]]);
  k.lathe(mat, [[neck, .28], [R * .93, cone], [R, cone + .12], [R, L - cone - .12], [R * .93, L - cone], [neck, L - .28]]);
  k.lathe('metal', [[neck, L - .28], [neck, L], [.01, L]]);
  for (let i = 0; i <= rings; i++) ring(k, 'metal', R, cone + .2 + i / Math.max(1, rings) * (L - 2 * cone - .4));
  if (rail) rails(k, R, cone + .5, L - cone - .5, rail);
}
/** radial berthing ports of a node */
function ports(k, y, R, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  for (const [x, z] of dirs) { const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(x, 0, z))); m.setPosition(0, y, 0);
    k.lathe('metal', [[1.25, R - .5], [1.25, R + .08], [1.1, R + .1], [1.1, R - .1], [.95, R - .1], [.95, R + .02], [.01, R + .02]], m); }
}
function pma(k) {
  k.lathe('black', [[1.05, 0], [1.05, .15], [.95, .3], [.8, 1.4], [.8, 1.6]]);
  k.lathe('metal', [[.8, 1.6], [.72, 1.6], [.72, 1.86], [.55, 1.86], [.55, 1.5], [.01, 1.5]]);
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; k.box('metal', .12, .4, .3, Math.cos(a) * .72, 1.9, Math.sin(a) * .72, -a); }
}
function russianWing(k, x0, x1, y, w, z = 0) {
  for (const s of [1, -1]) {
    const m = k.m.clone(); if (s < 0) k.m.multiply(new THREE.Matrix4().makeRotationY(PI));
    k.rod('metal', [.8, y, z], [x1, y, z], .06);
    const n = 4, step = (x1 - x0) / n;
    for (let i = 0; i < n; i++) k.sheet('ruWing', x0 + i * step + .06, x0 + (i + 1) * step - .06, y - w / 2, y + w / 2, z + .05, 1.6);
    k.m.copy(m);
  }
}
/** Zarya and Nauka share a hull shape. */
function fgb(k, L) {
  k.lathe('ru', [[.01, 0], [.75, 0], [.95, .25], [1.25, .6], [1.25, 1.6], [1.45, 2.0], [1.45, 4.6], [2.05, 5.5], [2.05, L - 1.9], [1.5, L - 1.1], [1.1, L - .9], [1.1, L - .2], [.7, L], [.01, L]]);
  for (const y of [2.1, 3.3, 4.5, 5.6, L - 2]) ring(k, 'metal', y > 5 ? 2.05 : 1.45, y);
  rails(k, 2.05, 5.8, L - 2.2, 8); rails(k, 1.45, 2.2, 4.4, 6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .2; k.cyl('ruDark', .24, .24, 3.4, Math.cos(a) * 1.72, 3.2, Math.sin(a) * 1.72); }
}

const make = {
  zarya(k) { fgb(k, 12.56); k.ball('ru', 1.25, 0, 1.4, 0); k.cyl('metal', .7, .7, 1.5, 0, 0, 0); },
  unity(k) { can(k, 2.2, 5.45, 'us', { rail: 8 }); ports(k, 2.35, 2.2); },
  pma1: pma, pma2: pma, pma3: pma,
  zvezda(k) {
    k.ball('ru', 1.15, 0, 1.3, 0);
    k.lathe('metal', [[.01, 0], [.75, 0], [.75, .4]]);
    for (const s of [1, -1]) k.cyl('metal', .72, .72, .5, s * 1.1, 1.3, 0, 'x');
    k.lathe('ru', [[1.05, 1.9], [1.45, 2.5], [1.45, 5.9], [2.1, 7.0], [2.1, 12.4], [1.7, 12.9], [.8, 12.9], [.75, 13.1], [.01, 13.1]]);
    for (const y of [2.6, 4.2, 5.8, 7.1, 9.6, 12.2]) ring(k, 'metal', y > 6 ? 2.1 : 1.45, y);
    rails(k, 2.1, 7.4, 12, 9); rails(k, 1.45, 2.8, 5.6, 6);
    for (const s of [1, -1]) k.cyl('dark', .25, .42, .7, s * 1.15, 13.1, .9);
    for (let i = 0; i < 3; i++) k.cyl('glass', .22, .22, .08, 2.12, 8 + i * 1.3, 0, 'x');
    k.rod('metal', [2.1, 11.6, 0], [3.4, 12.6, 0], .06); k.cyl('white', .6, .6, .08, 3.4, 12.7, 0);
  },
  z1(k) {
    k.lathe('metal', [[.01, 0], [1.15, 0], [1.15, .4]]);
    k.box('truss', 3.5, .25, 3.3, 0, .5, 0); k.box('white', 3.1, 2.7, 2.9, 0, 2, 0);
    for (const s of [1, -1]) for (const y of [1.4, 2.7]) k.cyl('smooth', .55, .55, .5, s * 1.65, y, .6, 'x');
    for (const x of [-1.5, 1.5]) for (const z of [-1.4, 1.4]) k.rod('truss', [x, .5, z], [x, 4.6, z], .11);
    k.box('truss', 3.3, .22, 3, 0, 4.5, 0); k.cyl('white', .9, .9, .1, -1.2, 5, 1.7, 'z'); k.rod('metal', [-1.2, 4.3, 1.4], [-1.2, 5, 1.6], .06);
  },
  destiny(k) { can(k, 2.2, 8.5, 'us', { rings: 4, rail: 8 }); k.cyl('glass', .32, .32, .12, -2.2, 5.6, 0, 'x'); for (const z of [-1.5, 1.5]) k.box('dark', .5, .7, .6, 1.7, 2.2, z); },
  quest(k) {
    can(k, 2, 3.2, 'us', { rings: 1, rail: 6 });
    k.lathe('us', [[1.05, 3.1], [1.05, 5.3], [.8, 5.5], [.01, 5.5]]); ring(k, 'metal', 1.05, 5.2);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; k.cyl('white', .42, .42, 1.6, Math.cos(a) * 2.25, 1.6, Math.sin(a) * 2.25); k.ball('white', .42, Math.cos(a) * 2.25, 2.4, Math.sin(a) * 2.25); }
  },
  pirs(k) { k.lathe('ru', [[.01, 0], [.7, 0], [.95, .4], [1.28, .9], [1.28, 3.6], [.95, 4.2], [.7, 4.9], [.01, 4.9]]); for (const y of [1, 2.2, 3.5]) ring(k, 'metal', 1.28, y); k.cyl('white', .5, .5, .1, 0, 2.2, 1.3, 'z'); rails(k, 1.28, 1.2, 3.4, 6); },
  poisk(k) { k.lathe('ru', [[.01, 0], [.7, 0], [.95, .3], [1.28, .7], [1.28, 3], [.95, 3.5], [.7, 4.05], [.01, 4.05]]); for (const y of [.8, 1.8, 2.9]) ring(k, 'metal', 1.28, y); k.cyl('white', .5, .5, .1, 0, 1.8, 1.3, 'z'); rails(k, 1.28, 1, 2.8, 6); },
  s0: (k) => truss(k, 13.4, { boxes: 5 }), s1: (k) => { truss(k, 13.7, { boxes: 4, f: -1 }); radiators(k, -1); }, p1: (k) => { truss(k, 13.7, { boxes: 4 }); radiators(k, 1); },
  p5: (k) => spacer(k), s5: (k) => spacer(k, -1),
  mbs(k) { k.box('truss', .5, 3.2, 4.4, .25, 0, 0); k.box('white', .9, 2.2, 2.6, .8, 0, 0); for (const z of [-1.9, 1.9]) k.cyl('metal', .3, .3, .8, .9, .8, z, 'x'); k.rod('white', [.8, -1, -1.2], [2, -1.6, -2], .15); },
  harmony(k) { can(k, 2.2, 6.9, 'smooth', { rings: 3, rail: 8 }); ports(k, 4.95, 2.2); },
  columbus(k) { can(k, 2.24, 6.9, 'smooth', { rings: 3, rail: 8 }); for (const x of [-1, 1]) k.box('truss', 1.2, .9, 1.4, x * 1.3, 7.1, 0); k.box('foil', .8, .8, .8, 1.3, 7.7, 0); },
  jlp(k) { can(k, 2.2, 4.1, 'smooth', { rings: 1, rail: 6 }); },
  kibo(k) {
    can(k, 2.2, 11.2, 'smooth', { rings: 5, rail: 10 });
    for (const x of [-.9, .9]) k.cyl('glass', .3, .3, .1, x, 11.02, .3); k.cyl('metal', .8, .8, .5, 0, 11.3, -.7);
    k.cyl('white', .35, .35, .6, 0, 11, 1.5, 'z'); k.rod('white', [0, 11, 1.8], [2.6, 11.6, 3.6], .17, 10); k.rod('white', [2.6, 11.6, 3.6], [2.2, 14.8, 2], .15, 10); k.ball('metal', .28, 2.6, 11.6, 3.6);
  },
  jef(k) {
    k.cyl('metal', .8, .8, .7, 0, .2, 0); k.box('smooth', 4.6, 5.2, 2.6, 0, 3.2, 0);
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) k.box(i % 2 ? 'white' : 'foil', 1.1, 1.05, 1.5, s * 2.95, 1.6 + i * 1.6, .3);
    k.box('white', 1.5, 1.1, 1.6, -.9, 6.4, .2); k.box('foil', 1.2, .9, 1.4, 1.1, 6.3, .2);
  },
  dextre(k) { k.cyl('white', .3, .3, 1.6, 0, .8, 0); k.box('white', 1.9, .45, .5, 0, 1.4, 0); for (const s of [1, -1]) { k.rod('white', [s * .9, 1.4, 0], [s * 1.5, 2.6, .5], .13, 8); k.rod('white', [s * 1.5, 2.6, .5], [s * .9, 3.7, .2], .12, 8); k.box('metal', .25, .5, .25, s * .9, 3.8, .2); } k.cyl('white', .25, .25, 1.6, 0, 2.4, 0); },
  tranquility(k) { can(k, 2.24, 6.9, 'smooth', { rings: 3, rail: 8 }); ports(k, 5, 2.24); },
  cupola(k) {
    k.lathe('metal', [[1.2, -.05], [1.48, 0], [1.48, .35]]);
    k.add('smooth', new THREE.CylinderGeometry(.62, 1.48, 1, 6, 1).translate(0, .85, 0)); k.cyl('smooth', .62, .55, .12, 0, 1.4, 0, 'y', 6); k.cyl('glass', .42, .42, .08, 0, 1.45, 0);
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 2 * PI, g = new THREE.BoxGeometry(.72, .66, .05); g.rotateX(-.7); g.translate(0, .86, .955); g.rotateY(a); k.add('glass', g); }
  },
  rassvet(k) { k.lathe('ru', [[.01, 0], [.7, 0], [.95, .5], [1.17, .9], [1.17, 4.9], [.9, 5.4], [.7, 6], [.01, 6]]); for (const y of [1, 2.9, 4.8]) ring(k, 'metal', 1.17, y); rails(k, 1.17, 1.2, 4.6, 6); k.box('white', .15, 2.6, 1.2, 1.35, 3, 0); },
  leonardo(k) { can(k, 2.28, 6.5, 'smooth', { rings: 3, rail: 6 }); },
  beam(k) { k.lathe('metal', [[.01, 0], [1.15, 0], [1.15, .4]]); const p = []; for (let i = 0; i <= 12; i++) { const s = i / 12; p.push([1.1 + .52 * Math.sin(Math.min(1, s * 1.25) * PI * .85 + .15), .4 + s * 3.3]); } k.lathe('beam', p); k.lathe('metal', [[p[12][0], 3.7], [1.1, 3.9], [.01, 4]]); },
  bishop(k) { k.lathe('metal', [[.01, 0], [1.1, 0], [1.1, .25]]); k.lathe('smooth', [[1.1, .25], [1.05, 1.2], [.75, 1.65], [.3, 1.8], [.01, 1.8]]); rails(k, 1.05, .4, 1.2, 6); },
  elc1: elc, elc2: elc, elc3: elc, elc4: elc,
  ams(k) { k.box('truss', 4.4, .35, 3.4, 0, .3, 0); k.cyl('white', 1.35, 1.35, 1.9, 0, 1.6, 0); k.cyl('foil', 1.6, 1.2, .7, 0, 2.9, 0); for (const x of [-1.9, 1.9]) k.box('rad', .1, 2.6, 2.8, x, 1.9, 0); k.lathe('dark', [[1.1, 3.25], [1.1, 3.4], [.01, 3.4]]); },
  ida2: ida, ida3: ida,
  nauka(k) { fgb(k, 13.1); k.lathe('metal', [[.01, 12.8], [.8, 12.8], [.8, 13.1], [.01, 13.1]]); k.box('white', 1.3, 3.4, .2, 2.3, 8, 0); for (const s of [1, -1]) k.cyl('foil', .3, .3, 2.2, s * 1.6, 11, .9); },
  prichal(k) { k.lathe('metal', [[.01, 0], [.7, 0], [.7, .8]]); k.ball('ru', 1.65, 0, 2.3, 0); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.cyl('metal', .68, .68, .5, x * 1.7, 2.3, z * 1.7, x ? 'x' : 'z'); k.lathe('metal', [[.72, 3.6], [.72, 4.9], [.01, 4.9]]); },
};
function elc(k) { k.box('truss', 4.4, .3, 3.4, 0, .2, 0); const c = ['white', 'foil', 'smooth', 'white', 'dark', 'smooth']; c.forEach((m, i) => k.box(m, 1.1, .9 + (i % 3) * .3, 1.2, -1.4 + (i % 3) * 1.4, .95, i < 3 ? -.8 : .8)); }
function ida(k) { k.lathe('white', [[.8, 0], [.8, .18], [.72, .42], [.72, .55], [.5, .55], [.5, .2]]); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + .4; k.box('metal', .1, .34, .3, Math.cos(a) * .62, .68, Math.sin(a) * .62, -a); } }

/* ---------- truss and solar wings ---------- */
function truss(k, L, { boxes = 4, w = 2.2, h = 1.9, f = 1 } = {}) {       // f = -1 on the starboard side, where local x points aft
  const hex = [[w, -h * .35], [w, h * .55], [w * .45, h], [-w * .75, h * .8], [-w, -h * .2], [-w * .2, -h]].map(([x, z]) => [x * f, z]), n = Math.max(1, Math.round(L / 2.3));
  for (let i = 0; i <= n; i++) { const y = .1 + i / n * (L - .2); hex.forEach((p, j) => { const q = hex[(j + 1) % 6]; k.rod('truss', [p[0], y, p[1]], [q[0], y, q[1]], i % n ? .08 : .13); if (i < n) { const y2 = .1 + (i + 1) / n * (L - .2); k.rod('truss', [p[0], y, p[1]], [p[0], y2, p[1]], .12); (i + j) % 2 ? k.rod('truss', [p[0], y, p[1]], [q[0], y2, q[1]], .055) : k.rod('truss', [q[0], y, q[1]], [p[0], y2, p[1]], .055); } }); }
  for (let i = 0; i < boxes; i++) { const y = (i + .5) / boxes * L; k.box(['white', 'smooth', 'foil'][i % 3], 1.5, L / boxes * .55, 1.3, (i % 2 ? .5 : -.5), y, (i % 2 ? .3 : -.3)); }
  for (const z of [-.5, .7]) k.box('smooth', .16, L, .22, f * (w + .12), L / 2, z);
  k.rod('dark', [f * w * .5, 0, h * .4], [f * w * .5, L, h * .4], .1); k.rod('white', [-f * w * .5, 0, -h * .5], [-f * w * .5, L, -h * .5], .12);
}
function radiators(k, f) {
  k.box('white', 1.2, 10.6, .7, -f * 2.6, 6.9, 0);
  for (let i = 0; i < 3; i++) { const y = 3.4 + i * 3.6; for (let j = 0; j < 7; j++) k.box('rad', 2.75, 3.2, .1, -f * (4.7 + j * 2.85), y, 0); k.rod('metal', [-f * 3, y, 0], [-f * 23.2, y, 0], .09); }
}
function spacer(k, f = 1) { truss(k, 3.37, { boxes: 1, w: 1.9, h: 1.6, f }); }
const WY = 9;       // where the wings sit along a solar array segment
function pvModule(k, g, hasJoint, f) {
  if (hasJoint) { truss(k, 5.4, { boxes: 2, f }); k.done(g.inner); k.cyl('metal', 1.75, 1.75, .5, 0, 5.7, 0); k.cyl('dark', 1.55, 1.55, .9, 0, 5.8, 0); } else truss(k, 6, { boxes: 2, w: 1.7, h: 1.5, f });
  k.box('truss', 4.6, .2, 4.2, 0, 6.6, 0); k.box('smooth', 4.2, 4.6, 1.5, 0, 9, -.5); k.box('white', 3.6, 3.6, .8, 0, 9, .75);
  for (const x of [-2.1, 2.1]) for (const z of [-1.5, 1.4]) k.rod('truss', [x, 6.6, z], [x, 12.2, z], .1);
  for (const x of [-1.5, 1.5]) for (const z of [-1.2, 1.2]) k.rod('truss', [x, 12, z], [x * .8, 13.6, z * .8], .1);
  for (let j = 0; j < 6; j++) k.box('rad', 3.3, .1, 2.1, 0, 7.6, -2.6 - j * 2.2);       // power system radiator, facing along the truss
  k.done(g.outer);
  for (const s of [1, -1]) {
    const w = new Kit(), wing = new THREE.Group(); wing.userData.wing = 1;
    if (s < 0) w.m.makeRotationZ(PI);
    w.cyl('metal', .5, .5, 1.2, 3, 0, 0, 'x'); w.box('white', .5, 11.4, .55, 3.8, 0, 0); w.box('white', .35, 11.4, .4, 36.6, 0, 0);
    for (const a of [-.32, .32]) w.rod('metal', [3.6, a, .1], [36.6, a, .1], .05); for (let i = 0; i < 22; i++) w.rod('metal', [4 + i * 1.48, i % 2 ? .32 : -.32, .1], [5.48 + i * 1.48, i % 2 ? -.32 : .32, .1], .04, 4);
    for (const a of [1, -1]) { const y0 = a > 0 ? .8 : -5.6, y1 = a > 0 ? 5.6 : -.8; w.sheet('wing', 4.05, 36.4, y0, y1, .02, 2.4); w.sheet('wingBack', 4.05, 36.4, y0, y1, -.02, 2.4, true); }
    w.done(wing); wing.position.set(0, WY, 0); g.outer.add(wing);
  }
}
function rollout(k, side) {
  const w = new THREE.Group(), q = new Kit(); w.userData.roll = 1;
  q.cyl('white', .25, .25, 6.3, 0, 0, 0); q.sheet('roll', .1, 18.2, -2.9, 2.9, .02, 2); for (const y of [-3.05, 3.05]) q.rod('dark', [0, y, 0], [18.4, y, 0], .09); q.rod('white', [18.3, -3.05, 0], [18.3, 3.05, 0], .12);
  q.done(w);
  const h = new THREE.Group(); h.add(w); h.rotation.y = -10 * PI / 180; h.position.set(4.6, 0, 1.0);
  const s = new THREE.Group(); s.add(h); s.position.y = WY; if (side < 0) s.rotation.z = PI;
  return s;
}
const ROLL = { irosa2b: 1, irosa4b: -1, irosa3a: 1, irosa1a: -1, irosa4a: 1, irosa2a: -1, irosa1b: 1, irosa3b: -1 };

/** Build one part. userData.outer is the half that turns with the Sun; wings and rolls are scaled as they deploy. */
export function buildPart(id) {
  const root = new THREE.Group(), outer = new THREE.Group(), inner = new THREE.Group(); root.add(inner, outer); root.userData = { id, outer, inner, wings: [], rolls: [] };
  const k = new Kit();
  if (['p6', 's6', 'p34', 's34'].includes(id)) pvModule(k, { inner, outer }, id.includes('34'), id[0] === 's' ? -1 : 1);
  else if (ROLL[id]) outer.add(rollout(k, ROLL[id]));
  else if (id === 'arm') { root.userData.arm = new Arm(inner); }
  else if (id === 'era') { k.cyl('white', .2, .2, .5, 2.5, 3.6, .3); k.rod('white', [2.5, 3.6, .5], [3.3, 8.6, 1], .15, 10); k.ball('metal', .26, 3.3, 8.6, 1); k.rod('white', [3.3, 8.6, 1], [2.6, 12.6, .3], .14, 10); k.box('metal', .3, .6, .3, 2.5, 12.8, .3); k.done(inner); }
  else {
    make[id](k); k.done(['p5', 's5'].includes(id) ? outer : inner);
    if (['zarya', 'zvezda', 'nauka'].includes(id)) {
      const wing = new THREE.Group(); wing.userData.wing = 1; const q = new Kit();
      if (id === 'zarya') { q.m.makeRotationY(PI / 2); russianWing(q, 2.6, 13, 0, 3.3); wing.position.y = 9.3; }
      if (id === 'zvezda') { q.m.makeRotationY(PI / 2); russianWing(q, 2.8, 14.8, 0, 3.4); wing.position.y = 9.4; }
      if (id === 'nauka') { q.m.makeRotationY(PI / 2); russianWing(q, 2.8, 14.8, 0, 3); wing.position.y = 5.2; }
      q.done(wing); inner.add(wing);
    }
  }
  root.traverse((o) => { if (o.userData.wing) root.userData.wings.push(o); if (o.userData.roll) root.userData.rolls.push(o); if (o.isMesh) o.userData.part = id; });
  return root;
}

/* ---------- Canadarm2: two booms that reach from a base to a target ---------- */
export class Arm {
  constructor(g, { L = 7.3, r = 1 } = {}) {
    this.g = g; this.L = L;
    const mk = (f) => { const k = new Kit(); f(k); const o = new THREE.Group(); k.done(o); g.add(o); return o; };
    const boom = (k) => { k.cyl('white', .19 * r, .19 * r, 1, 0, .5, 0, 'y', 16); if (r > 1) for (const y of [.12, .88]) k.cyl('dark', .2 * r, .2 * r, .02, 0, y, 0, 'y', 16); };
    this.a = mk(boom); this.b = mk(boom);
    const joint = () => mk((k) => { k.ball('white', .36); k.cyl('metal', .24, .24, .9, 0, 0, 0, 'z'); });
    this.j = [joint(), joint(), joint()];
    this.end = mk((k) => { k.cyl('white', .26, .26, 1, 0, .5, 0); k.cyl('metal', .3, .3, .15, 0, 1, 0); });
    this.root = mk((k) => { k.cyl('white', .26, .26, 1, 0, .5, 0); k.cyl('metal', .3, .3, .15, 0, 0, 0); });
  }
  /** base and tip with their outward normals; bend chooses which way the elbow points */
  set(base, bn, tip, tn, bend) {
    const Y = V(0, 1, 0), L = this.L, S = base.clone().addScaledVector(bn, 1), E = tip.clone().addScaledVector(tn, 1), d = E.clone().sub(S); let D = d.length();
    if (D > 2 * L - .05) { E.copy(S).addScaledVector(d.normalize(), 2 * L - .05); D = 2 * L - .05; d.copy(E).sub(S); }
    const dir = d.clone().normalize(), h = Math.sqrt(Math.max(0, L * L - D * D / 4)), up = bend.clone().addScaledVector(dir, -bend.dot(dir)).normalize(), K = S.clone().addScaledVector(dir, D / 2).addScaledVector(up, h);
    const put = (o, p, q, len) => { const v = q.clone().sub(p); o.position.copy(p); o.quaternion.setFromUnitVectors(Y, v.clone().normalize()); if (len) o.scale.y = v.length(); };
    put(this.root, base, S); put(this.a, S, K, 1); put(this.b, K, E, 1); put(this.end, E, E.clone().sub(tn));
    [S, K, E].forEach((p, i) => this.j[i].position.copy(p));
  }
}

/* ---------- visiting craft: docking face at the origin, body along +y ---------- */
function loft(secs, n = 28) {
  const pos = [], idx = [], uv = [];
  secs.forEach(([x, w, top, bot, sq = 2.4], i) => { for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, c = Math.cos(a), s = Math.sin(a), f = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e); const v = f(s, s < 0 ? sq + 1.4 : sq); pos.push(x, v > 0 ? v * top : v * -bot, f(c, sq) * w); uv.push(j / n * 4, x / 4); } if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * (n + 1) + j, b = i * (n + 1) + j; idx.push(a, a + 1, b, b, a + 1, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** split a shape into the part above and below a height, for white tops and black bellies */
function split(g, at) {
  const s = g.index ? g.toNonIndexed() : g, p = s.attributes.position, out = [[], []];
  for (let i = 0; i < p.count; i += 3) out[(p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 > at(p.getX(i)) ? 0 : 1].push(i, i + 1, i + 2);
  return out.map((ix) => { const r = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = s.attributes[n], arr = new Float32Array(ix.length * a.itemSize); ix.forEach((v, k) => { for (let c = 0; c < a.itemSize; c++) arr[k * a.itemSize + c] = a.array[v * a.itemSize + c]; }); r.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); } return r; });
}
function slab(pts, th) { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: th * .45, bevelThickness: th * .45, bevelSegments: 2, steps: 1 }); return g.translate(0, 0, -th / 2); }

const craft = {
  /* Orbiter drawn nose to +x, bay to +y, then turned so the bay faces the port. */
  shuttle(k) {
    k.m.set(1, 0, 0, 0, 0, -1, 0, 3.5, 0, 0, -1, 0, 0, 0, 0, 1);
    const top = (x) => (x > 7 ? -.95 + (x - 7) * .16 : -1.35);
    const nose = loft([[10.55, .05, .05, -.05], [10.3, .55, .42, -.5], [9.4, 1.25, .95, -1.1], [8, 1.95, 1.3, -1.7], [6.6, 2.35, 1.75, -2.05], [5.4, 2.5, 2.35, -2.2, 2.6], [4, 2.6, 2.6, -2.3, 2.7], [2.2, 2.6, 2.6, -2.3, 2.8]].map((s) => [...s]));
    const [a, b] = split(nose, top); k.add('white', a); k.add('black', b);
    const aft = loft([[-16.2, 2.6, 2.6, -2.3, 2.8], [-18.5, 2.7, 2.6, -2.3, 2.8], [-21.6, 2.75, 2.5, -2.2, 2.9], [-22.1, 2.3, 2.1, -1.8, 2.9]]); const [c, d] = split(aft, top); k.add('white', c); k.add('black', d);
    k.box('white', .15, 4.5, 4.9, 2.2, .1, 0); k.box('white', .15, 4.5, 4.9, -16.2, .1, 0); k.box('white', .2, 3.6, 4.2, -22, .1, 0);
    // cargo bay: outer hull, liner, sills
    const hull = new THREE.CylinderGeometry(2.62, 2.62, 18.4, 28, 1, true, 0, PI).rotateZ(-PI / 2); hull.scale(1, .9, 1).translate(-7, .15, 0);
    const [e, f] = split(hull, () => -1.25); k.add('white', e); k.add('black', f);
    const liner = new THREE.CylinderGeometry(2.36, 2.36, 18.4, 24, 1, true, 0, PI).rotateZ(-PI / 2); liner.scale(1, .85, 1).translate(-7, .15, 0); const ix = liner.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; liner.computeVertexNormals(); k.add('smooth', liner);
    k.box('black', 18.8, .6, 5.5, -7, -1.98, 0);
    for (const s of [1, -1]) {
      k.box('white', 18.4, .3, .34, -7, .25, s * 2.5); k.box('metal', 18.2, .1, .12, -7, .45, s * 2.35);
      const door = new THREE.CylinderGeometry(2.45, 2.45, 18.2, 18, 1, true, 0, PI / 2 * .98).rotateZ(-PI / 2); door.rotateX(s > 0 ? 2.6 : PI * 1.68); k.add('rad', door.translate(-7, .1, s * 4.75).scale(1, 1, 1));
      // wing, with a glove running forward
      const w = slab([[4.2, 2.3], [-5.6, 4.2], [-14.2, 11.9], [-18.3, 11.9], [-19.4, 2.3]], .42).rotateX(PI / 2); if (s < 0) w.scale(1, 1, -1); const wi = w.index ? w.toNonIndexed() : w; if (s < 0) { const p = wi.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let c = 0; c < 3; c++) [p[i + c], p[i + 3 + c]] = [p[i + 3 + c], p[i + c]]; wi.computeVertexNormals(); }
      wi.translate(0, -1.75, 0); const [wt, wb] = split(wi, () => -1.72); k.add('white', wt); k.add('black', wb);
      k.rod('dark', [4.1, -1.75, s * 2.4], [-5.6, -1.75, s * 4.3], .24, 10); k.rod('dark', [-5.6, -1.75, s * 4.3], [-14.2, -1.75, s * 12], .24, 10);
      k.ball('white', 1, -19.2, 2.35, s * 1.9, 3.1, 1.15, 1.1); k.cyl('dark', .35, .6, 1, -22.4, 2.2, s * 1.9, 'x');
      k.box('glass', .5, .34, .7, 6.15, 1.72, s * .45); k.box('glass', .5, .34, .6, 5.95, 1.62, s * 1.2);
      for (const z of [1.25, -1.25]) k.cyl('glass', .2, .2, .06, 2.1, 1.5, z, 'x');
    }
    for (const [y, z] of [[1.35, 0], [-.6, 1.35], [-.6, -1.35]]) { const g = new THREE.CylinderGeometry(.55, 1.15, 2.2, 24, 1, true).rotateZ(-PI / 2); k.add('dark', g.translate(-23.1, y, z)); k.cyl('metal', .4, .4, .3, -22.1, y, z, 'x'); }
    k.add('white', slab([[-15.8, 2.4], [-20.6, 9.1], [-23.4, 9.1], [-22, 2.4]], .4)); k.rod('black', [-15.8, 2.4, 0], [-20.7, 9.1, 0], .26, 8); k.box('black', 2.4, .22, 5, -23, -2.1, 0);
    // docking system in the front of the bay
    k.cyl('white', 1, 1, 2.4, 0, .4, 0); k.cyl('metal', .8, .72, 1.8, 0, 2.6, 0); for (const z of [-1, 1]) k.rod('metal', [0, 0, z * 2.3], [0, 1.6, z * .9], .08);
  },
  soyuz(k) { soyuzBody(k, 'ruDark'); },
  progress(k) { soyuzBody(k, 'ru'); },
  dragon2(k) {
    k.lathe('metal', [[.01, 0], [.68, 0], [.68, .35]]); k.lathe('white', [[.68, .35], [1.15, .5], [1.3, .75], [1.98, 3.6], [2.0, 4.0]]); k.lathe('dark', [[2.0, 4.0], [1.92, 4.35]]);
    k.lathe('white', [[1.85, 4.35], [1.85, 7.9], [1.7, 7.9], [1.7, 7.4], [.01, 7.4]]);
    const s = new THREE.CylinderGeometry(1.88, 1.88, 3.3, 24, 1, true, 0, PI); k.add('ruWing', s.translate(0, 6.15, 0)); const f = slab([[1.8, 5.6], [3, 6.9], [3, 7.9], [1.8, 7.9]], .12); for (let i = 0; i < 4; i++) k.add(i % 2 ? 'white' : 'dark', f.clone().rotateY(i * PI / 2 + PI / 4));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.box('dark', .55, 1.15, .8, Math.cos(a) * 1.68, 2.75, Math.sin(a) * 1.68, -a); }
    for (const a of [.35, -.35, PI - .35, PI + .35]) k.box('glass', .1, .5, .42, Math.cos(a) * 1.63, 1.95, Math.sin(a) * 1.63, -a);
    const cap = new THREE.SphereGeometry(1.1, 24, 12, 0, 2 * PI, 0, PI / 2).scale(1, .9, 1).rotateX(-1.9); k.add('white', cap.translate(0, .45, 2)); k.box('metal', .5, .12, .7, 0, .62, 1.25);
  },
  dragon1(k) {
    k.lathe('metal', [[.01, 0], [1.1, 0], [1.1, .2]]); k.lathe('white', [[1.1, .2], [1.85, 2.75], [1.85, 3.1]]); k.lathe('dark', [[1.85, 3.1], [1.8, 3.35]]); k.lathe('white', [[1.83, 3.35], [1.83, 5.9], [1.7, 5.9], [1.7, 5.4], [.01, 5.4]]);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .6; k.box('dark', .35, .6, .7, Math.cos(a) * 1.62, 2.3, Math.sin(a) * 1.62, -a); }
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) k.box('ruWing', 1.5, 2.2, .06, s * (2.75 + i * 1.6), 4.6, 0); k.rod('metal', [s * 1.8, 4.6, 0], [s * 8.3, 4.6, 0], .06); }
    k.cyl('metal', .2, .2, .15, 0, 1.6, 1.55, 'z');
  },
  cygnus(k) {
    k.lathe('metal', [[.01, 0], [1.15, 0], [1.15, .2]]); k.lathe('smooth', [[1.15, .2], [1.53, .55], [1.53, 6.0], [1.25, 6.3]]); for (const y of [.8, 2.4, 4, 5.8]) ring(k, 'metal', 1.53, y); k.lathe('foil', [[1.25, 6.3], [1.6, 6.5], [1.6, 7.7], [.9, 7.9], [.01, 7.9]]); k.cyl('dark', .25, .5, .6, 0, 8.2, 0);
    for (const s of [1, -1]) { k.rod('metal', [s * 1.5, 7.1, 0], [s * 2.3, 7.1, 0], .09); k.add('ruWing', new THREE.CylinderGeometry(1.9, 1.9, .06, 10).rotateX(PI / 2).translate(s * 4.1, 7.1, 0)); }
  },
};
craft.cargo2 = craft.dragon2;
function soyuzBody(k, body) {
  k.lathe('metal', [[.01, 0], [.65, 0], [.65, .3]]); k.ball(body, 1.12, 0, 1.4, 0, 1, 1.12, 1); k.lathe(body, [[.7, 2.5], [.95, 2.9], [1.09, 4.4], [1.09, 4.65]]); k.lathe('metal', [[1.05, 4.65], [1.05, 4.9]]); k.lathe(body, [[1.05, 4.9], [1.05, 6.4], [1.35, 7.0], [1.35, 7.3], [.01, 7.3]]); ring(k, 'metal', 1.05, 5); k.cyl('dark', .3, .5, .4, 0, 7.4, 0);
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) k.box('ruWing', .95, 1.2, .05, s * (1.7 + i * 1.02), 5.8, 0); k.rod('metal', [s, 5.8, 0], [s * 5.3, 5.8, 0], .05); }
  k.rod('metal', [0, 2.2, 1], [0, 2.2, 1.9], .05); k.cyl('white', .35, .35, .06, 0, 2.2, 1.9, 'z'); k.cyl('glass', .2, .2, .06, 1.08, 1.4, 0, 'x');
}
export function buildCraft(type) {
  const g = new THREE.Group(), k = new Kit(); craft[type](k); k.done(g);
  g.traverse((o) => { if (o.isMesh) o.userData.craft = type; });
  g.userData = { craft: type };
  return g;
}
/** A name painted on both sides of the Shuttle's cabin. */
export function nameplate(text) {
  const t = tex(512, 96, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#23262b'; x.font = '600 70px Barlow, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2); }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });
}
