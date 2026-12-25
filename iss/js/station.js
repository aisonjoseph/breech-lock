/* The station as a function of time: where every part is, which craft is visiting, how far the wings are out.
   update(t) can be called with any time in any order, so the slider, the year buttons and the video all use it. */
import * as THREE from 'three';
import { EL, POSE, PORT, EVENTS, TODAY, DOCKS, TOTAL } from './data.js';
import { buildPart, buildCraft, nameplate, tinted } from './craft.js';

const V = (a) => new THREE.Vector3(...a);
const clamp = (x) => Math.min(1, Math.max(0, x));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pose = (o) => { const x = V(o.u), y = V(o.d), z = x.clone().cross(y); return { p: V(o.p), d: y, u: x, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; };
const POSES = Object.fromEntries(Object.entries(POSE).map(([k, v]) => [k, pose(v)])), PORTS = Object.fromEntries(Object.entries(PORT).map(([k, v]) => [k, pose(v)]));
const bez = (a, b, c, d, t) => { const s = 1 - t; return a.clone().multiplyScalar(s * s * s).addScaledVector(b, 3 * s * s * t).addScaledVector(c, 3 * s * t * t).addScaledVector(d, t * t * t); };
const LEN = { unity: 5.4, destiny: 8.5, z1: 4.6, p6: 13.7, p34: 13.7, s34: 13.7, s6: 13.7, s0: 13.4, s1: 13.7, p1: 13.7, p5: 3.4, s5: 3.4, harmony: 6.9, columbus: 6.9, kibo: 11.2, jlp: 4.1, tranquility: 6.9, leonardo: 6.5, quest: 5.5, rassvet: 6, jef: 6.4, nauka: 13.1, zarya: 12.5, zvezda: 13.1, prichal: 4.9 };
const OUT = { s0: [0, 1, 0], p5: [0, 1, 0], s5: [0, 1, 0] };       // pieces slid in from above
const SUNTILT = 0.36;                                              // wings turned this far towards the Sun
const OUTER = { p34: 1, p5: 1, p6: 1, s34: -1, s5: -1, s6: -1 };
const HOST = Object.fromEntries(EVENTS.flatMap((e) => e.add.filter(([id]) => id.startsWith('irosa'))));
const local = (id) => new THREE.Vector3(0, HOST[id] ? 9 : (LEN[id] || 1) / 2, 0);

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
            const [a, b] = e.win || [.33, .78], n = list.length, w = (b - a) / (1 + (n - 1) * .75), t0 = a + k * w * .75, h = ease(t0, t0 + w, u), c = local(id), cEnd = c.clone().applyQuaternion(to.q).add(to.p);
            if (id === 'arm') open = 1;
            else if (shipPose) {
              const N = shipPose.u, D = shipPose.d, shuttle = e.craft === 'shuttle'; let start, q0, P1;
              const base = ship.position.clone();
              if (shuttle) { const gap = k ? (LEN[list[0][0]] || 2) + 1 : 0, L = LEN[id] || 2; start = base.addScaledVector(N, -2.6 - gap - L / 2).addScaledVector(D, 3.2); q0 = pose({ p: [0, 0, 0], d: N.clone().negate().toArray(), u: D.clone().negate().toArray() }).q; P1 = start.clone().addScaledVector(D, -7).add(V([0, 0, (to.p.z < 0 ? -1 : 1) * 12])); }
              else { start = base.addScaledVector(D, 6.4); q0 = to.q; P1 = start.clone().addScaledVector(D, 5).add(V([0, 0, (cEnd.z < 0 ? -1 : 1) * 10])); if (!HOST[id]) o.scale.setScalar(id === 'beam' ? .45 : 1); }
              const out = OUT[id] ? V(OUT[id]) : HOST[id] ? V([0, 1, 0]) : to.d;
              const cp = bez(start, P1, cEnd.clone().addScaledVector(out, 12), cEnd, h);
              o.quaternion.copy(q0).slerp(to.q, ease(.1, .75, h)); o.position.copy(cp).sub(c.applyQuaternion(o.quaternion));
              if (shuttle && u < .02) vis = true;
              if (!shuttle) vis = u > .3;
            }
            open = ease(t0 + w, t0 + w + .13, u); roll = Math.max(.012, open); if (id === 'beam') o.scale.setScalar(.45 + .55 * open); tilt = ease(t0 + w - .05, t0 + w + .1, u);
          }
        }
        if (id === 'era' && e === ev) { const n = this.parts.nauka; o.position.copy(n.position); vis = n.visible; }
        for (const m of ev.move) if (m[0] === id && u > m[3] && u < m[4]) {
          const A = POSES[m[1]], B = POSES[m[2]], h = ease(m[3], m[4], u), c = local(id), a = c.clone().applyQuaternion(A.q).add(A.p), b = c.clone().applyQuaternion(B.q).add(B.p), far = id === 'p6' ? 22 : 7;
          o.quaternion.copy(A.q).slerp(B.q, ease(.15, .85, h)); o.position.copy(bez(a, a.clone().addScaledVector(A.d, far), b.clone().addScaledVector(B.d, far), b, h)).sub(c.applyQuaternion(o.quaternion));
        }
        if (id === 'p6') { const m = EVENTS.find((x) => x.move.some((y) => y[0] === 'p6')); if (t < m.t0) tilt = 0; else if (ev === m) { open = u < .6 ? 1 - ease(.42, .5, u) : ease(.78, .9, u); tilt = ease(.7, .85, u); } }
        if (id === 'zarya') open *= 1 - .72 * ease(EVENTS[18].t0, EVENTS[18].t0 + 2, t);
        if (drop) { const de = EVENTS.indexOf(drop); if (ev.i > de) vis = false; else if (ev.i === de) { const s = ease(drop.drop[1], drop.drop[2], u); o.position.y -= s * s * 60; vis = s < 1; } }
      }
      o.visible = vis;
      for (const w of d.wings) { const s = Math.max(.012, open), r = OUTER[id] ? 3 : 1.5; w.scale.x = s; w.visible = true; if (OUTER[id]) w.position.x = (w.userData.side ??= w === d.wings[0] ? 1 : -1) * r * (1 - s); else { w.scale.x = 1; w.scale.z = s; } }
      for (const w of d.rolls) w.scale.x = roll;
      const sg = OUTER[HOST[id] || id]; if (sg) d.outer.rotation.y = SUNTILT * sg * (HOST[id] ? 1 : tilt);
    }
    if (demo) this.demo(demo);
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
  armTo(ev, u, ship, isDemo) {
    const arm = this.parts.arm; if (!arm.visible) return; const A = arm.userData.arm;
    const park = (i) => (i < 12 ? { b: [2.6, 1.55, 1.55], n: [0, .7, .7], t: [6.6, 6.8, 6], m: [0, 1, 0], e: [0, 1, .3] } : { b: [T0.x + 3.6, 5.1, -2.5], n: [1, 0, 0], t: [6.4, 7.6, 8.2], m: [0, 1, 0], e: [.2, 1, 0] });
    const side = { b: [3.2, -1.35, 1.75], n: [0, -.6, .8] };
    let s = park(isDemo ? 40 : ev.i);
    if (!isDemo && ev.i === 8) { const k = ease(.35, .75, u); s = { ...s, t: [3.4 + 3.2 * k, 3 + 3.8 * k, 3.2 + 2.8 * k] }; }
    if (ev.grab && ship) {
      const y = ev.craft === 'cygnus' ? 6.9 : 1.6, r = ev.craft === 'cygnus' ? 1.6 : 1.62, tip = new THREE.Vector3(0, y, -r).applyQuaternion(ship.quaternion).add(ship.position), hold = isDemo ? [.3, .42] : [.1, .2], k = ease(...hold, u), rest = V([4, -7, 7.5]);
      const back = isDemo ? 0 : ease(.8, .9, u); A.set(V(side.b), V(side.n).normalize(), rest.lerp(tip, k * (1 - back)), V([0, 0, 1]), V([.25, -.5, 1])); return;
    }
    A.set(V(s.b), V(s.n).normalize(), V(s.t), V(s.m), V(s.e));
  }

  /* ---------- colours ---------- */
  dress(o, key) {
    const l = this.look[key]; o.traverse((m) => { if (!m.isMesh || m.userData.fixed) return; const b = m.userData.base; m.material = l && l.color ? tinted(b, l.color, l.ghost) : b; m.castShadow = !(l && l.ghost); });
  }
  paint(fn) {       // fn(id or null, craft type or null) → null or { color, ghost }
    for (const [id, o] of Object.entries(this.parts)) { const l = fn(id, null); if (same(l, this.look[id])) continue; this.look[id] = l; this.dress(o, id); }
    this.craftLook = fn; for (const [c, o] of Object.entries(this.craft)) { this.look['craft:' + c] = fn(null, c); this.dress(o, 'craft:' + c); }
    for (const x of this.extra) { this.look['x:' + x.name] = fn(null, x.c); this.dress(x.o, 'x:' + x.name); }
  }
  anchor(id, out = new THREE.Vector3()) { const o = this.parts[id]; if (id === 'arm') return out.copy(o.userData.arm.j[1].position); const c = local(id); if (OUTER[id] && LEN[id] > 10) c.y = 9; if (HOST[id]) { const w = o.userData.rolls[0]; return w.localToWorld(out.set(9, 0, 0)); } return out.copy(c.applyQuaternion(o.quaternion)).add(o.position); }
}
const PI = Math.PI, T0 = { x: -0.5 };
const e2 = (x) => 1 - (1 - clamp(x)) ** 3;
const same = (a, b) => (!a && !b) || (a && b && a.color === b.color && !!a.ghost === !!b.ghost);
