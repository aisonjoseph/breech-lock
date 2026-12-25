/* The station as a function of time: where every part is, which craft is visiting, how far the wings are out.
   update(t) can be called with any time in any order, so the slider, the year buttons and the video all use it. */
import * as THREE from 'three';
import { ARM, EL, POSE, PORT, EVENTS, TODAY, DOCKS, TOTAL } from './data.js';
import { PLAN } from './arms.js';
import { buildPart, buildCraft, nameplate, tinted, Arm } from './craft.js';

const V = (a) => new THREE.Vector3(...a);
const clamp = (x) => Math.min(1, Math.max(0, x));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pose = (o) => { const x = V(o.u), y = V(o.d), z = x.clone().cross(y); return { p: V(o.p), d: y, u: x, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; };
export const POSES = Object.fromEntries(Object.entries(POSE).map(([k, v]) => [k, pose(v)]));
export const PORTS = Object.fromEntries(Object.entries(PORT).map(([k, v]) => [k, pose(v)]));
const bez = (a, b, c, d, t) => { const s = 1 - t; return a.clone().multiplyScalar(s * s * s).addScaledVector(b, 3 * s * s * t).addScaledVector(c, 3 * s * t * t).addScaledVector(d, t * t * t); };
export const LEN = { unity: 5.4, destiny: 8.5, z1: 4.6, p6: 13.7, p34: 13.7, s34: 13.7, s6: 13.7, s0: 13.4, s1: 13.7, p1: 13.7, p5: 3.4, s5: 3.4, harmony: 6.9, columbus: 6.9, kibo: 11.2, jlp: 4.1, tranquility: 6.9, leonardo: 6.5, quest: 5.5, rassvet: 6, jef: 6.4, nauka: 13.1, zarya: 12.5, zvezda: 13.1, prichal: 4.9 };
const OUT = { s0: [0, 1, 0], p5: [0, 1, 0], s5: [0, 1, 0] };       // pieces slid in from above
const SUNTILT = 0.36;                                              // wings turned this far towards the Sun
const OUTER = { p34: 1, p5: 1, p6: 1, s34: -1, s5: -1, s6: -1 };
const HOST = Object.fromEntries(EVENTS.flatMap((e) => e.add.filter(([id]) => id.startsWith('irosa'))));
const local = (id) => new THREE.Vector3(0, HOST[id] ? 9 : (LEN[id] || 1) / 2, 0);

const HOME = POSE.mbs.p[2];
/** the lifts in one step, in order, with the part of the step each one takes and the arms that share it */
export function carries(e) {
  if (e._c) return e._c; const out = [], n = e.add.length, [a, b] = e.win || [.3, .82], w = (b - a) / Math.max(1, n + (n - 1) * .12);
  if (e.craft && !e.rigid) e.add.forEach(([id, to], k) => { const s = e.arm ? e.arm.seq[id] || e.arm.all : ''; out.push({ id, k, to, a: a + k * w * 1.12, b: a + k * w * 1.12 + w, seq: s, key: id }); });
  e.move.forEach((m, k) => !m[5] && out.push({ id: m[0], m, a: m[3], b: m[4], seq: e.arm ? e.arm.seq[m[0]] || (e.arm.all.length > 1 ? 'C' : e.arm.all) : '', key: m[0] + '_m' + k }));
  return (e._c = out.sort((x, y) => x.a - y.a));
}
/** the legs of one lift: where along the path the part changes hands, and how long each leg takes. The part waits a moment at each handover. */
function legs(c, plan) { const cut = (plan && plan.cut) || [...c.seq].slice(1).map((_, i) => (i + 1) / c.seq.length), h = [0, ...cut, 1], g = .1, w = h.slice(1).map((v, i) => v - h[i] + .25), sum = w.reduce((x, y) => x + y, 0), k = (1 - g * cut.length) / sum; let t = 0; return w.map((d, i) => { const r = { a: t, b: t + d * k, h0: h[i], h1: h[i + 1] }; t = r.b + g; return r; }); }
/** how far along its path a part is */
export function stage(c, u, plan) { const x = clamp((u - c.a) / (c.b - c.a)); let h = 0; for (const l of legs(c, plan)) h += (l.h1 - l.h0) * ease(l.a, l.b, x); return h; }
/** when each arm holds the part */
export function holds(c, plan) { const d = c.b - c.a, l = legs(c, plan), n = l.length; return [...c.seq].map((arm, i) => ({ arm, a: c.a + d * (l[i].a - (i ? .055 : 0)), b: c.a + d * (l[i].b + (i < n - 1 ? .055 : 0)) })); }
/** where a part is at stage h of its lift; plan holds the bend of the path */
export function travel(e, c, h, plan) {
  const { lat = 12, up = 7, out = 12 } = plan || {}, id = c.id, mid = local(id), r = {};
  if (c.m) {
    const A = POSES[c.m[1]], B = POSES[c.m[2]], a = mid.clone().applyQuaternion(A.q).add(A.p), b = mid.clone().applyQuaternion(B.q).add(B.p), far = plan ? out : 7;
    r.q = A.q.clone().slerp(B.q, ease(.15, .85, h)); r.p = bez(a, a.clone().addScaledVector(A.d, far), b.clone().addScaledVector(B.d, far), b, h);
  } else {
    const P = PORTS[e.at], N = P.u, D = P.d, to = POSES[c.to], base = P.p.clone(), cEnd = mid.clone().applyQuaternion(to.q).add(to.p); let start, P1;
    if (e.craft === 'shuttle') { const L = LEN[id] || 2, gap = c.k ? (LEN[e.add[0][0]] || 2) + 1 : 0; start = base.addScaledVector(N, -2.6 - gap - L / 2).addScaledVector(D, 3.2); r.q = pose({ p: [0, 0, 0], d: N.clone().negate().toArray(), u: D.clone().negate().toArray() }).q; P1 = start.clone().addScaledVector(D, -up).add(V([0, 0, (to.p.z < 0 ? -1 : 1) * lat])); }
    else { start = base.addScaledVector(D, 6.4); r.q = to.q.clone(); P1 = start.clone().addScaledVector(D, 5).add(V([0, 0, (cEnd.z < 0 ? -1 : 1) * lat])); }
    const o = OUT[id] ? V(OUT[id]) : HOST[id] ? V([0, 1, 0]) : to.d; r.p = bez(start, P1, cEnd.clone().addScaledVector(o, out), cEnd, h); r.q.slerp(to.q, ease(.1, .75, h));
  }
  r.p.sub(mid.applyQuaternion(r.q)); return r;
}
const lift = (e, c, u) => { const p = (PLAN[e.i] || {})[c.key]; return travel(e, c, stage(c, u, p), p); };
/** places on the station where Canadarm2 can stand, with a waiting pose for its free end */
export const FEET = {
  front: { b: [3.2, -1.35, 1.75], n: [0, -.6, .8], t: [4, -7, 7.5], m: [0, 0, 1], e: [.25, -.5, 1] },
  frontPort: { b: [3.2, -1.35, -1.75], n: [0, -.6, -.8], t: [4, -7, -7.5], m: [0, 0, -1], e: [.25, -.5, -1] },
  top: { b: [2.6, 1.55, 1.55], n: [0, .7, .7], t: [6.6, 6.8, 6], m: [0, 1, 0], e: [0, 1, .3] },
  back: { b: [-2.8, -1.5, 1.65], n: [0, -.67, .74], t: [-1, -7.4, 7.5], m: [0, 0, 1], e: [-.2, -.5, 1] },
  node: { b: [10.6, -1.55, 1.65], n: [0, -.67, .74], t: [9.6, -7.4, 7.5], m: [0, 0, 1], e: [.25, -.5, 1] },
  cart: { b: [3.1, 5.1, HOME], n: [1, 0, 0], t: [6.4, 7.6, HOME + 10.7], m: [0, 1, 0], e: [.2, 1, 0] },
};
export const SHIP_ARM = { b: V([1.5, 3.05, 2.35]), n: V([0, -1, 0]), t: V([-13, 3.0, 2.35]), m: V([0, -1, 0]) };   // in the Shuttle's own frame, bay side
export const RADIUS = { cupola: 1.2, elc1: 1.6, elc2: 1.6, elc3: 1.6, elc4: 1.6, ams: 1.5, dextre: .8, mbs: 1.2, ida2: 1, ida3: 1, pma2: 1, pma3: 1, bishop: 1, beam: 1.2, pirs: 1.3, rassvet: 1.15, zarya: 2.05, jef: 1.5, z1: 1.9, s0: 2.3, s1: 2.3, p1: 2.3, s34: 2.2, p34: 2.2, s6: 2, p6: 2, p5: 1.5, s5: 1.5 };
/** a grapple point on a part: g = [angle round it, height, bend] */
export const grip = (id, g) => { const r = HOST[id] ? .5 : RADIUS[id] || 2.2, n = V([Math.cos(g[0]), 0, Math.sin(g[0])]); return { p: n.clone().multiplyScalar(r).add(V([0, HOST[id] ? 9 : g[1] * (LEN[id] || 1.4), 0])), n }; };

export class Station {
  constructor(renderer) {
    this.group = new THREE.Group(); this.parts = {}; this.craft = {}; this.look = {}; this.born = {}; this.renderer = renderer; this.names = {};
    for (const id of Object.keys(EL)) { const o = buildPart(id); o.visible = false; this.parts[id] = o; this.group.add(o); }
    for (const e of EVENTS) for (const [id] of e.add) this.born[id] = e;
    this.extra = TODAY.map(([c, at, name]) => { const o = buildCraft(c); o.userData.label = name; this.group.add(o); return { o, at, name, c }; });
  }
  visitor(type) {
    if (!this.craft[type]) {
      const o = this.craft[type] = buildCraft(type); this.group.add(o);
      if (type === 'shuttle') { this.plate = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .86), null); m.position.set(4.4, 2.95, s * 2.66); m.rotation.set(s > 0 ? PI : 0, s > 0 ? 0 : PI, 0); m.userData.fixed = 1; o.add(m); return m; }); }
      this.dress(o, 'craft:' + type);
    }
    return this.craft[type];
  }
  /** where a part sits once step i is finished, ignoring anything mid-move */
  settled(id, i) { let at = null; for (const e of EVENTS) { if (e.i > i) break; for (const [a, p] of e.add) if (a === id) at = p; for (const m of e.move) if (m[0] === id) at = m[2]; } return at; }

  update(t, demo) {
    t = Math.min(TOTAL - 1e-4, Math.max(0, t));
    let ev = EVENTS[0]; for (const e of EVENTS) if (t >= e.t0) ev = e;
    const u = demo ? 1 : (t - ev.t0) / ev.dur; this.ev = ev; this.u = u;
    for (const o of Object.values(this.craft)) o.visible = false;
    for (const x of this.extra) x.o.visible = false;

    /* visiting craft in this step */
    let ship = null, shipPose = null, hold = 0;
    if (!demo) {
      const show = (e, s, side) => { const o = this.visitor(e.craft), P = PORTS[e.at]; if (e.orb) this.name(e.orb); o.visible = true; o.position.copy(P.p).addScaledVector(P.d, s * 70).addScaledVector(side, s * s * 26); o.quaternion.copy(P.q); return { o, P }; };
      if (ev.craft) {
        const inn = e2(u / .3), out = ev.stay ? 0 : clamp((u - .84) / .16) ** 2; let s = u < .5 ? (1 - inn) : out;
        if (ev.grab && u < .34) { s = u < .18 ? .13 + .87 * (1 - e2(u / .18)) : .13 * (1 - ease(.22, .34, u)); hold = 1; }
        const r = show(ev, s, V(u < .5 ? [0, -1, 0] : [0, .4, .5])); ship = r.o; shipPose = r.P;
      }
      const before = EVENTS[ev.i - 1]; if (before && before.stay && u < .3) show(before, ease(0, .3, u) ** 2, V([0, .3, 0]));
      if (ev.today) this.extra.forEach((x, k) => {
        const P = PORTS[x.at], s = 1 - e2((u - k * .03) / .3); x.o.visible = u > k * .03;
        if (k < 5) { x.o.position.copy(P.p).addScaledVector(P.d, s * 60); x.o.quaternion.copy(P.q); }
        else { const A = PORTS.harmonyFwdIda, h = ease(.4, .72, u); x.o.position.copy(A.p).addScaledVector(A.d, s * 60); x.o.quaternion.copy(A.q); if (h > 0) { x.o.position.copy(bez(A.p, A.p.clone().add(V([22, 0, 0])), P.p.clone().add(V([6, 24, 0])), P.p, h)); x.o.quaternion.copy(A.q).slerp(P.q, ease(.2, .8, h)); } }
      });
    } else if (demo.today) this.extra.forEach((x, k) => { const P = PORTS[x.at]; x.o.visible = x.at !== demo.skip; if (k === 5 && demo.skip === x.at) x.o.visible = false; x.o.position.copy(P.p); x.o.quaternion.copy(P.q); });

    /* parts */
    for (const [id, o] of Object.entries(this.parts)) {
      const e = this.born[id], d = o.userData; let vis = t >= e.t0, open = 1, roll = 1, tilt = 1;
      const drop = EVENTS.find((x) => x.drop && x.drop[0] === id);
      o.scale.setScalar(1);
      if (vis) {
        const home = POSES[HOST[id] ? this.at(HOST[id], ev, u) || HOST[id] : this.at(id, ev, u) || e.add.find((a) => a[0] === id)[1]];
        o.position.copy(home.p); o.quaternion.copy(home.q);
        if (e === ev && u < 1) {
          const list = e.add, k = list.findIndex((a) => a[0] === id), to = POSES[list[k][1]];
          if (e.rigid) { const P = PORTS[e.at]; o.position.addScaledVector(P.d, ship.position.clone().sub(P.p).dot(P.d)).add(new THREE.Vector3(0, ship.position.y - P.p.y, 0)); if (u > .3) { o.position.copy(to.p); } }
          else if (e.self) { const [a, b] = e.selfAt || [0, .72], s = 1 - e2((u - a) / (b - a)); vis = u >= a; o.position.addScaledVector(to.d, s * 60); open = id === 'zarya' ? ease(.25, .6, u) : 1; }
          else {
            const c = carries(e).find((q) => q.id === id), t0 = c.a, w = c.b - c.a;
            if (id === 'arm') open = 1;
            else if (shipPose) {
              const r = lift(e, c, u); o.quaternion.copy(r.q); o.position.copy(r.p); if (id === 'beam') o.scale.setScalar(.45);
              if (e.craft !== 'shuttle') vis = u > c.a - .1;
            }
            open = ease(t0 + w, t0 + w + .13, u); roll = Math.max(.012, open); if (id === 'beam') o.scale.setScalar(.45 + .55 * open); tilt = ease(t0 + w - .05, t0 + w + .1, u);
          }
        }
        if (id === 'era' && e === ev) { const n = this.parts.nauka; o.position.copy(n.position); vis = n.visible; }
        for (const c of carries(ev)) if (c.id === id && c.m && !c.m[5] && u > c.a && u < c.b) { const r = lift(ev, c, u); o.quaternion.copy(r.q); o.position.copy(r.p); }
        for (const m of ev.move) if (m[0] === id && m[5] && u > m[3] && u < m[4]) this.riders = [o, this.parts[m[5]]];
        if (id === 'p6') { const m = EVENTS.find((x) => x.move.some((y) => y[0] === 'p6')); if (t < m.t0) tilt = 0; else if (ev === m) { open = u < .6 ? 1 - ease(.36, .45, u) : ease(.72, .84, u); tilt = ease(.68, .78, u); } }
        if (id === 'zarya') open *= 1 - .72 * ease(EVENTS[18].t0, EVENTS[18].t0 + 2, t);
        if (drop) { const de = EVENTS.indexOf(drop); if (ev.i > de) vis = false; else if (ev.i === de) { const s = ease(drop.drop[1], drop.drop[2], u); o.position.y -= s * s * 60; vis = s < 1; } }
      }
      o.visible = vis;
      for (const w of d.wings) { const s = Math.max(.012, open), r = OUTER[id] ? 3 : 1.5; w.scale.x = s; w.visible = true; if (OUTER[id]) w.position.x = (w.userData.side ??= w === d.wings[0] ? 1 : -1) * r * (1 - s); else { w.scale.x = 1; w.scale.z = s; } }
      for (const w of d.rolls) w.scale.x = roll;
      const sg = OUTER[HOST[id] || id]; if (sg) d.outer.rotation.y = SUNTILT * sg * (HOST[id] ? 1 : tilt);
    }
    if (this.riders) { const [a, b] = this.riders; a.quaternion.copy(b.quaternion); a.position.set(0, 6.9, 0).applyQuaternion(b.quaternion).add(b.position); this.riders = null; }
    if (demo) this.demo(demo);
    const cart = demo ? HOME : this.cart(ev, u); for (const id of ['mbs', 'dextre']) if (this.parts[id].visible && this.born[id] !== ev) this.parts[id].position.z += cart - HOME;
    this.armTo(demo ? demo.d : ev, demo ? demo.k : u, demo ? demo.ship : ship, !!demo);
  }
  at(id, ev, u) { const m = ev.move.filter((x) => x[0] === id); let at = this.settled(id, ev.i - 1) || (this.born[id] === ev ? ev.add.find((a) => a[0] === id)[1] : null); for (const x of m) if (u >= x[4]) at = x[2]; return at; }
  name(n) { this.names[n] ||= nameplate(n); if (this.plate) this.plate.forEach((m) => { m.material = this.names[n]; }); }

  /** docking close-up, k from 0 to 1 */
  demo(demo) {
    const { d, k } = demo, P = PORTS[d.at], o = demo.ship = this.visitor(d.craft); if (d.orb) this.name(d.orb); o.visible = true;
    const q = P.q.clone(), at = P.p.clone(); let dist;
    if (d.craft === 'shuttle') {
      const below = P.p.clone().add(V([6, -62, 0])), front = P.p.clone().add(V([34, -6, 0])), flip = ease(.02, .3, k), arc = ease(.3, .55, k);
      at.copy(below).lerp(P.p.clone().add(V([12, -52, 0])), ease(0, .3, k)); at.copy(bez(at, at.clone().add(V([26, 6, 0])), front.clone().add(V([10, -14, 0])), front, arc));
      if (k > .55) at.copy(front).lerp(P.p.clone().add(V([4, 0, 0])), ease(.55, .72, k)).lerp(P.p, ease(.7, .86, k));
      q.premultiply(new THREE.Quaternion().setFromAxisAngle(V([0, 0, 1]), (1 - flip) * -2 * PI + (1 - arc) * -.9));
    } else if (d.grab) at.addScaledVector(P.d, k < .42 ? 9 + 46 * (1 - e2(k / .3)) : 9 * (1 - ease(.52, .86, k)));
    else { at.addScaledVector(P.d, k < .55 ? 9 + 50 * (1 - e2(k / .3)) - 5 * ease(.38, .55, k) : 4 * (1 - ease(.55, .82, k))); q.multiply(new THREE.Quaternion().setFromAxisAngle(V([0, 1, 0]), .7 * (1 - ease(.3, .5, k)))); }
    dist = at.distanceTo(P.p); o.position.copy(at); o.quaternion.copy(q); demo.dist = dist; demo.shipAt = at;
  }
  /** where the cart is on its rails */
  cart(ev, u) { const p = PLAN[ev.i]; if (!p || !p.cart) return HOME; const k = p.cart; let z = k[0][1]; for (let i = 1; i < k.length; i++) z += (k[i][1] - k[i - 1][1]) * ease(k[i - 1][0], k[i][0], u); return z; }
  /** a working arm takes its own colour, so it is easy to follow */
  glow() { for (const [k, o, key] of [['S', this.sGroup, 'craft:arm'], ['C', this.parts.arm, 'arm']]) { if (!o) continue; const on = this.showArms && this.busy[k] ? 1 : 0; if (o.userData.on === on && o.userData.lk === this.look[key]) continue; o.userData.on = on; o.userData.lk = this.look[key]; o.traverse((m) => { if (m.isMesh) m.material = on ? tinted(m.userData.base, ARM[k].color, false) : this.look[key] && this.look[key].color ? tinted(m.userData.base, this.look[key].color, this.look[key].ghost) : m.userData.base; }); } }
  footOf(name, z) { const f = FEET[name], d = name === 'cart' ? z - HOME : 0, v = (a, s = 0) => V(a).add(new THREE.Vector3(0, 0, s)); return { b: v(f.b, d), n: V(f.n).normalize(), t: v(f.t, d), m: V(f.m).normalize(), e: V(f.e) }; }
  armTo(...a) { this.arms(...a); this.glow(); }
  arms(ev, u, ship, isDemo) {
    const arm = this.parts.arm, plan = (!isDemo && PLAN[ev.i]) || {}; this.busy = {};
    /* the free end through the step: held poses joined by smooth swings */
    const swing = (keys, rest, lift) => {
      let p = null, n = null; for (const k of keys) { if (u >= k.a && u <= k.b) return { ...k.at(u), held: k }; if (k.b < u) p = k; else if (!n && k.a > u) n = k; }
      const go = .1; if (n && u < n.a - go) n = null; if (p && u > p.b + go) p = null; if (n && p && false) return null;
      const mix = (A, B, k, up) => { const m = A.m.clone().lerp(B.m, k); if (m.lengthSq() < .05) m.set(0, 1, 0); m.normalize(); return { t: A.t.clone().lerp(B.t, k).addScaledVector(m, Math.sin(k * Math.PI) * up), m, e: A.e.clone().lerp(B.e, k) }; };
      if (p && n) return mix(p.at(p.b, 1), n.at(n.a, 1), ease(p.b, n.a, u), lift);
      if (n) return mix(rest, n.at(n.a, 1), ease(n.a - go, n.a, u), 0); if (p) return mix(p.at(p.b, 1), rest, ease(p.b, p.b + go, u), 0); return rest;
    };
    /* pose of a part at any moment of this step, so an arm can reach for it early */
    const keysFor = (who) => (isDemo ? [] : carries(ev)).flatMap((c) => holds(c, plan[c.key]).map((h, i) => ({ ...h, c, i }))).filter((h) => h.arm === who && plan[h.c.key] && plan[h.c.key].g[h.i]).map((h) => {
      const g = plan[h.c.key].g[h.i], G = grip(h.c.id, g), key = { a: h.a, b: g[3] ? h.a + (h.b - h.a) * g[3] : h.b, id: h.c.id };
      key.at = (x, early) => { const r = lift(ev, h.c, x); if (!early && x === u) { r.q = this.parts[h.c.id].quaternion; r.p = this.parts[h.c.id].position; } return { t: G.p.clone().applyQuaternion(r.q).add(r.p), m: G.n.clone().applyQuaternion(r.q), e: V(g[2]) }; };
      return key;
    }).sort((x, y) => x.a - y.a);

    /* the Shuttle's arm */
    const shuttle = this.craft.shuttle; if (shuttle && !this.sArm) { this.sArm = new Arm(this.sGroup = new THREE.Group(), { L: 7.2, r: 1.05 }); this.group.add(this.sGroup); this.sGroup.traverse((o) => { if (o.isMesh) o.userData.craft = 'shuttle'; }); this.look['craft:arm'] = this.craftLook && this.craftLook(null, 'shuttle'); this.dress(this.sGroup, 'craft:arm'); }
    if (this.sGroup) {
      this.sGroup.visible = shuttle.visible;
      if (shuttle.visible) {
        const q = shuttle.quaternion, w = (v) => v.clone().applyQuaternion(q), at = (v) => w(v).add(shuttle.position), rest = { t: at(SHIP_ARM.t), m: w(SHIP_ARM.m), e: w(V([0, -1, .3])) }; let keys = ship === shuttle ? keysFor('S') : [];
        for (const x of plan.touch || []) keys.push({ a: x.a, b: x.b, id: x.id, at: () => ({ t: V(x.t), m: V(x.m).normalize(), e: V(x.e) }) }); keys.sort((x, y) => x.a - y.a);
        const s = swing(keys, rest, 3); if (s.held) this.busy.S = s.held.id || 1; this.sArm.set(at(SHIP_ARM.b), w(SHIP_ARM.n), s.t, s.m, s.e);
      }
    }
    /* Canadarm2 */
    if (!arm.visible) return; const A = arm.userData.arm, cart = isDemo ? HOME : this.cart(ev, u), name = isDemo ? 'cart' : plan.foot || (ev.i < 12 ? 'top' : 'cart');
    if (ev.grab && ship) {
      const y = ev.craft === 'cygnus' ? 6.9 : 1.6, r = ev.craft === 'cygnus' ? 1.6 : 1.62, tip = new THREE.Vector3(0, y, -r).applyQuaternion(ship.quaternion).add(ship.position), F = this.footOf(isDemo ? 'front' : name, cart);
      const hold = isDemo ? [.3, .42] : [.1, .2], off = ev.add && ev.add.length ? [.35, .42] : isDemo ? [2, 3] : [.8, .9], k = ease(...hold, u) * (1 - ease(...off, u));
      if (k > 0) { if (k > .98) this.busy.C = 'craft'; A.set(F.b, F.n, F.t.lerp(tip, k), F.m.lerp(V([0, 0, 1]), k).normalize(), F.e.lerp(V([.25, -.5, 1]), k)); return; }
    }
    const F = this.footOf(name, cart), w = plan.walk;
    if (ev.i === 8) { const S = this.sArm, k = ease(.42, .6, u); F.t.lerpVectors(V([4.4, 3.4, 3.4]), F.t, k); if (plan.shake) { const q = ease(plan.shake.a - .12, plan.shake.a, u) * (1 - ease(plan.shake.b, plan.shake.b + .1, u)); F.t.lerp(V(plan.shake.t), q); F.m.lerp(V(plan.shake.m), q).normalize(); F.e.lerp(V(plan.shake.e), q); if (q > .5) this.busy.C = 1; } }
    if (w && u > w.a) {      // walk end over end: plant the free end, let go behind, swing it round
      const n = w.via.length, x = (u - w.a) / (1 - w.a) * n, i = Math.min(n - 1, Math.floor(x)), h = x - i, z = (q) => (q === 'cart' ? cart : HOME), a = this.footOf(i ? w.via[i - 1] : name, z(name)), b = this.footOf(w.via[i], w.z ?? HOME);
      if (h < .5) { const k = ease(0, .48, h); A.set(a.b, a.n, a.t.clone().lerp(b.b, k).addScaledVector(b.n, (1 - k) * 2 * k), a.m.lerp(b.n, k).normalize(), a.e.clone().lerp(b.e, k)); }
      else { const k = ease(.52, 1, h); A.set(b.b, b.n, a.b.clone().lerp(b.t, k).addScaledVector(b.n, Math.sin(k * Math.PI) * 4), a.n.clone().lerp(b.m, k).normalize(), b.e); }
      this.busy.C = 'walk'; return;
    }
    const s = swing(ship || !ev.craft ? keysFor('C') : [], F, 3); if (s.held) this.busy.C = s.held.id; A.set(F.b, F.n, s.t, s.m, s.e);
  }

  /* ---------- colours ---------- */
  dress(o, key) {
    const l = this.look[key]; o.traverse((m) => { if (!m.isMesh || m.userData.fixed) return; const b = m.userData.base; m.material = l && l.color ? tinted(b, l.color, l.ghost) : b; m.castShadow = !(l && l.ghost); });
  }
  paint(fn) {       // fn(id or null, craft type or null) → null or { color, ghost }
    for (const [id, o] of Object.entries(this.parts)) { const l = fn(id, null); if (same(l, this.look[id])) continue; this.look[id] = l; this.dress(o, id); }
    this.craftLook = fn; for (const [c, o] of Object.entries(this.craft)) { this.look['craft:' + c] = fn(null, c); this.dress(o, 'craft:' + c); }
    if (this.sGroup) { this.look['craft:arm'] = fn(null, 'shuttle'); this.dress(this.sGroup, 'craft:arm'); }
    for (const x of this.extra) { this.look['x:' + x.name] = fn(null, x.c); this.dress(x.o, 'x:' + x.name); }
  }
  armAnchor(k, out = new THREE.Vector3()) { return out.copy((k === 'S' ? this.sArm : this.parts.arm.userData.arm).j[1].position); }
  anchor(id, out = new THREE.Vector3()) { const o = this.parts[id]; if (id === 'arm') return out.copy(o.userData.arm.j[1].position); const c = local(id); if (OUTER[id] && LEN[id] > 10) c.y = 9; if (HOST[id]) { const w = o.userData.rolls[0]; return w.localToWorld(out.set(9, 0, 0)); } return out.copy(c.applyQuaternion(o.quaternion)).add(o.position); }
}
const PI = Math.PI, T0 = { x: -0.5 };
const e2 = (x) => 1 - (1 - clamp(x)) ** 3;
const same = (a, b) => (!a && !b) || (a && b && a.color === b.color && !!a.ghost === !!b.ghost);
