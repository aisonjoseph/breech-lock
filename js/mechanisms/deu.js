/* =========================================================================
   Mechanism: assembling a TEMA DEU shell and tube heat exchanger with a
   breech-lock (screw plug) channel closure, H-H type (high pressure on both sides).
     D = special high-pressure closure: threaded lock ring in a forged channel
     E = one-pass shell, welded dished rear head
     U = U-tube bundle, one internal tubesheet
   The closure follows the "Breech Lock Closure Arrangement" drawing (H-H type):
     - internal tubesheet sealed on a shoulder in the channel (tubesheet gasket)
     - compression sleeve: a barrel along the channel bore bearing on the tubesheet rim, with an
       inward flange at its front end; split ring in a groove of the channel bore just ahead of the
       flange, split-ring bolts pushing the flange to seat the tubesheet gasket
     - parts list follows the owner's 3D model (IVE102A cross section): the pass partition plate is
       part of the compression sleeve; a D-shaped partition box cover closes the lower (inlet) half
       over a D-shaped gasket, bolted into the sleeve flange and the pass plate; no channel boxes
     - tube-side nozzle spools and shell-side nozzle necks, each with a Class 1500 RTJ weld-neck
       flange (18 in and 20 in in the model)
     - diaphragm backing ring behind the diaphragm, sitting over the split-ring bolt heads
     - diaphragm whose tongue seats the diaphragm gasket on the channel shoulder ahead of the
       threads; loose inner and outer compression rings in front of it
     - channel cover inside the threaded ring, its larger-diameter flange inside the outer
       compression ring, bearing on the threaded ring
     - threaded ring (buttress thread) carrying both push-bolt rows:
       outer push rods & bolts -> outer compression ring -> diaphragm tongue -> diaphragm gasket
       inner push bolts -> inner push rods through the threaded ring -> inner compression ring -> diaphragm
                    -> backing ring -> split-ring bolt heads -> split ring -> sleeve flange
                    -> sleeve barrel -> tubesheet -> tubesheet gasket (retightened in service)
     - end thrust: diaphragm -> channel cover plate -> threaded ring -> channel threads
   Half section: one clipping plane (z = 0) cuts the channel and its internals; every cut part
   carries a hatched section cap (gaskets solid black, drafting convention).
   Exploded closure: every closure part slides out along the axis in stacking order.
   Bolt counts and proportions are illustrative. Driver theta = build progress, 360 = one build.
   ========================================================================= */
import { HUES, smooth } from '../kit.js?v=2612022348';

// ---------- dimensions (scene units, x along the axis, front of the unit at -x) ----------
const K = 0.8;               // whole unit drawn shorter along its axis (root.scale.x)
const RSI = 0.54, RSO = 0.57;            // shell bore / outside
const RCH = 0.6;             // channel chamber bore; tubesheet shoulder steps down to RSI at x = 0
const RSEAT = 0.66;          // bore ahead of the diaphragm gasket shoulder (at X_SEAT)
const RTH = 0.72;            // threaded bore (thread root in the channel)
const RBO = 0.92;            // channel forging outside
const X_MOUTH = -1.9, X_THREAD_IN = -1.34, X_SEAT = -1.12;
const BX = -6.65;            // where the bundle is built, in front of the channel mouth
const TS0 = -0.14, TS1 = -0.012;         // tubesheet faces (bundle frame); joint gasket from TS1 to 0
const XB = 4.2;              // straight legs end, U-bends start
const BAFFLES = [0.7, 1.35, 2.0, 2.65, 3.3, 3.95];
const BAFFLE_R = 0.525, BAFFLE_CUT = 0.26;
const cutTop = (k) => (BAFFLES.length - 1 - k) % 2 === 1;
const RODS = [[0.17, 0.44], [0.17, -0.44], [-0.17, 0.44], [-0.17, -0.44]];
const LOCK_TURNS = 4, LOCK_TRAVEL = 0.8;
const R_LOCK_ID = 0.42, R_INNER = 0.555, R_OUTER = 0.63;   // inner push row < outer push row < thread
// per the closure drawing: threaded ring outboard (mouth to X_RC), channel cover inboard of it (X_RC to the compression rings)
const X_RC = -1.62, R_RB = 0.45, RCV = 0.685;            // ring / cover interface, ring bore (cover hub inside it), cover radius in the threaded bore
const X_IC = -1.23;                                       // inner compression ring outboard face (thick, narrow ring)
// compression sleeve (flange + barrel) and split ring
const X_SL0 = -0.96, X_SL1 = -0.91;                       // sleeve flange faces
const R_SL_IN = 0.53, R_SL_OUT = 0.585, R_FL_IN = 0.505;  // barrel bore / outside, flange bore
const GR0 = -1.05, GR1 = -0.958, R_GROOVE = 0.665;        // split-ring groove in the channel bore
const SR_IN = 0.553, R_SB = 0.575;                        // split ring bore, split-ring bolt circle
// D-shaped partition box cover on the sleeve flange and pass plate
const PC0 = -1.012, PG0 = -0.972, R_PC = 0.548, R_PCB = 0.528;
// diaphragm backing ring
const BR0 = 0.53, BR1 = 0.593;          // out to the split-ring bolt circle: it sits over the bolt heads
// tube-side nozzles (spools with RTJ weld-neck flanges)
const X_NOZ = -0.6, R_BORE = 0.1;
// buttress thread drawn in section
const PITCH_T = 0.06, CREST_C = RTH - 0.028, ROOT_L = RTH - 0.034, CREST_L = RTH - 0.007;
// head + shank geometry of the push bolts
const HEAD0 = X_MOUTH - 0.12, HEAD1 = X_MOUTH - 0.05;

// ---------- U-tube layout: row +j pairs with row -j, bend radius = |y| ----------
const PITCH = 0.1;
const U_ROWS = [];
for (let j = 1; j <= 5; j++) {
  const a = j * PITCH * 0.866, zs = [];
  for (let i = -6; i <= 6; i++) {
    const z = i * PITCH + (j & 1 ? PITCH / 2 : 0);
    if (Math.hypot(a, z) < 0.45 && !RODS.some(([y, rz]) => Math.hypot(a - Math.abs(y), z - rz) < 0.06)) zs.push(z);
  }
  U_ROWS.push({ j, a, zs });
}
const NU = U_ROWS.reduce((n, r) => n + r.zs.length, 0);

// ---------- the build schedule ----------
const S = [
  { n: 'Tubesheet stood up', a: 0, b: 10, parts: 1 },
  { n: 'Tie rods screwed in', a: 10, b: 20, parts: 4 },
  { n: 'Baffles + spacers on', a: 20, b: 55, parts: 6 + 24 },
  { n: 'U-tubes slid in', a: 55, b: 110, parts: NU },
  { n: 'Shell + channel set down', a: 110, b: 126, parts: 1 },
  { n: 'Tubesheet gasket placed', a: 126, b: 134, parts: 1 },
  { n: 'Bundle pushed home', a: 134, b: 168, parts: 0 },
  { n: 'Compression sleeve in', a: 168, b: 180, parts: 1 },
  { n: 'Split ring segments in', a: 180, b: 197, parts: 4 },
  { n: 'Split ring bolts tightened', a: 197, b: 215, parts: 16 },
  { n: 'Partition box gasket in', a: 215, b: 219, parts: 1 },
  { n: 'Partition box cover bolted', a: 219, b: 235, parts: 1 + 11 },
  { n: 'Diaphragm backing ring in', a: 235, b: 241, parts: 1 },
  { n: 'Diaphragm gasket in', a: 241, b: 245, parts: 1 },
  { n: 'Diaphragm in', a: 245, b: 251, parts: 1 },
  { n: 'Compression rings in', a: 251, b: 262, parts: 2 },
  { n: 'Cover + lock ring in', a: 262, b: 302, parts: 2 },
  { n: 'Inner bolts + push rods', a: 302, b: 322, parts: 24 },
  { n: 'Outer bolts tightened', a: 322, b: 342, parts: 20 },
  { n: 'Ready for service', a: 342, b: 360, parts: 0 },
];
const PH = [0, 110, 168, 262];
const TOTAL_PARTS = S.reduce((n, s) => n + s.parts, 0);
const stepOf = (phi) => { let k = 0; for (let j = 0; j < S.length; j++) if (phi >= S[j].a) k = j; return k; };
const partsIn = (phi) => S.reduce((n, s) => n + s.parts * smooth(s.a, s.b, phi), 0);
const C = { bundle: HUES.ochre, insert: HUES.blue, inside: HUES.red, lock: HUES.grey };

// set a layer from code and keep its toggle button in step
function setLayer(key, on) {
  const sh = window.__sheet; if (!sh) return;
  sh.state.layers[key] = on;
  const b = document.querySelector(`.tog[data-layer="${key}"]`);
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  sh.model.setLayer?.(key, on);
}

export default {
  id: 'deu',
  meta: {
    pageTitle: 'How a TEMA DEU Breech-Lock Exchanger Is Assembled',
    fig: 'Fig. 04',
    chipTitle: 'Breech Lock Exchanger (HH Type)',     // float layout title chip (AISON)
    caption: 'TEMA DEU · H-H breech-lock (screw plug) closure · U-tube bundle · half section',
    title: 'How a <em>breech-lock</em> exchanger goes together',
    lede: 'D: a screw-plug channel closure. E: a one-pass shell. U: a U-tube bundle. H-H type, laid out to the breech-lock closure arrangement drawing: compression sleeve and split ring on the tubesheet, a pass partition plate in the sleeve closed by a D-shaped partition box cover, diaphragm and threaded ring, with the parts list taken from a SolidWorks model of the channel end. Nozzles are spools with Class 1500 RTJ weld-neck flanges. The channel is drawn in half section (hatched, gaskets solid black); use Explode closure to lay every closure part out along the axis. Bolt counts and proportions are illustrative; drawn short.',
    titleBlock: { title: 'DEU breech-lock', dwg: 'HX-DEU-004', scale: 'NTS' },
    alt: 'Interactive 3D assembly of a TEMA DEU breech-lock heat exchanger with half section and exploded closure',
    layout: 'sheet',
  },
  cycle: 360,
  start: 2,
  phases: [
    { name: 'Build the bundle', nick: 'stack', list: 'Bundle', short: 'BUNDLE', key: 'U-tube bundle', color: C.bundle, hidden: true,   // plays in 3D, no step card (AISON)
      text: 'The bundle starts at its only tubesheet. Tie rods screw in, baffles slide on with spacers between them, then the U-tubes go in row by row from the bend end, both legs at once, because a bend cannot pass through a hole. With no second tubesheet each tube is free to grow when it gets hot.' },
    { name: 'Into the shell', nick: 'slide', list: 'Insert', short: 'INSERT', key: 'Shell + insertion', color: C.insert,
      text: 'Shell and channel arrive as one welded piece, with the tube-side nozzle spools (RTJ weld-neck flanges) on the forged channel belt, so the closure never disturbs the pipework. The tubesheet gasket goes onto the shoulder deep inside the channel, and the bundle is pushed in through the threaded mouth until the tubesheet lands on it.' },
    { name: 'Channel internals', nick: 'fill', list: 'Internals', short: 'INTERNALS', key: 'Channel internals', color: C.inside,
      text: 'Everything goes in through the mouth. The compression sleeve slides in until its barrel lands on the tubesheet rim; split-ring segments drop into a groove in the channel bore ahead of its flange, and the split-ring bolts push the flange to seat the tubesheet gasket, so the shell side can be tested before the channel is closed. The sleeve carries the pass partition plate, which splits inlet from outlet; a D-shaped partition box cover closes the inlet half, on a D-shaped gasket, with bolts threaded into the sleeve flange and along the pass plate. Then come the diaphragm backing ring, which sits over the split-ring bolt heads, the diaphragm gasket, the diaphragm, and the loose inner and outer compression rings.' },
    { name: 'Cover + lock up', nick: 'screw', list: 'Lock', short: 'LOCK UP', key: 'Cover + lock ring', color: C.lock,
      text: 'Cover and lock ring go in together; the ring turns into the buttress thread while the cover stays still. Pressure on the diaphragm goes through the channel cover into the threaded ring, which bears on the cover plate, and its threads, so the bolts only seal. Outer push rods and bolts seat the diaphragm gasket; both push-bolt rows thread into the ring, and inner push bolts drive rods through the ring, past the cover, onto the inner compression ring, diaphragm and backing ring, which sits over the split-ring bolt heads, and through the split ring and compression sleeve down to the tubesheet gasket, and can be retightened in service.' },
  ],
  bounds: () => PH,
  holdAtEnd: true,                                 // stop on 'Ready for service' so the flow keeps running
  timeWarp: [[0, 0], [54, 110], [360, 360]],      // the bundle takes 15 % of the progress strip (inner 0-110 shown as 0-54)
  instances: { count: 1, label: 'Exchanger', short: 'HX', offset: [0] },
  driver: {
    inputLabel: 'Assembly pace',
    inputHint: 'How fast the fitters work, in build steps per minute.',
    input: 0.35,
    target: (x) => 4 + 26 * x,
    inputFormat: (x) => `${Math.round(4 + 26 * x)} steps/min`,
    inertia: 2,
    degPerSec: (spm) => (spm / 60) * (360 / S.length),
  },
  speeds: [4, 2, 1],
  speed: 2,
  // no gauge or plot: the instruments were removed at AISON's request (2026-12-01)
  chart: {
    label: 'Assembly progress',
    note: 'Drag to scrub through the build. Each tick is one step.',
    markers: S.filter((s) => !PH.includes(s.a)).map((s) => ({ at: s.a, kind: 'tick' })),
  },
  layers: [
    { key: 'shell', label: 'Shell + channel', on: true },
    { key: 'section', label: 'Half section', on: true },
    { key: 'explode', label: 'Explode closure', on: false },
    { key: 'flow', label: 'Flow', on: true },
  ],
  actions: [
    { label: 'Start over', run: () => { setLayer('explode', false); window.__sheet?.jumpTo(1, -1); } },
    { label: 'Cutaway', run: () => { setLayer('explode', false); setLayer('section', true); window.__sheet?.jumpTo(352, 0); } },
    { label: 'Closure parts', run: () => { setLayer('section', false); setLayer('explode', true); window.__sheet?.jumpTo(352, 0); } },
  ],
  view: { target: [-0.9, 0, 0], dir: [-0.45, 0.42, 1], radius: 5.0, radiusFigure: 4.9, radiusFloat: 3.4, radiusFloatCompact: 4.6, radiusCompact: 7.6, minDist: 3, maxDist: 60,
    box: [[-6.25, -1.15, -0.95], [4.1, 1.05, 0.95]] },
  compactCallouts: [1, 2, 5, 8, 11, 14, 15, 18, 21],

  build(kit, { state }) {
    const { THREE, part, ghost, M, xCyl, scene, camera, stream, markLine, lineMat, toon, renderer } = kit;
    renderer.localClippingEnabled = true;
    const root = new THREE.Group();
    root.scale.x = K;
    scene.add(root);
    const glassBits = [];
    const gasketM = toon('#3a404c');
    // one colour per part (gaskets stay black); section caps use the same colour under the hatch
    const PC = {
      tubesheet: '#93d3a6', baffle: '#f4e3a1', tieRod: '#8b95a6', sleeve: '#86b6ea', splitRing: '#b99de2', srBolt: '#e58383',
      pbox: '#63c8c8', pcBolt: '#d58fd3', backing: '#f1a96b', diaphragm: '#f2a3be', innerComp: '#a9d774', outerComp: '#e8d56c',
      cover: '#94a3e2', lock: '#cfa57d', pushRod: '#7fc6d8', innerBolt: '#6f7c94', outerBolt: '#525d72', tubeNoz: '#b6c6dc', shellNoz: '#c9cfd8',
      outerRod: '#4fa3c7', cbox: '#f0c27a', cbBolt: '#6f7c94',
    };
    const PM = Object.fromEntries(Object.entries(PC).map(([k, v]) => [k, toon(v)]));

    // ---------- geometry helpers ----------
    const at = (geo, x) => geo.translate(x, 0, 0);
    const cylX = (r, x0, x1, seg = 48, open = false) => at(xCyl(r, x1 - x0, seg, open), (x0 + x1) / 2);
    function extrudeX(shape, x0, x1, seg = 48) {      // shape drawn in (u, v) = (-z, y); depth becomes +x
      const g = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: seg });
      g.rotateY(Math.PI / 2);
      return at(g, x0);
    }
    function annulus(rIn, rOut, x0, x1, seg = 64) {
      const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(h);
      return extrudeX(s, x0, x1, seg);
    }
    function sector(rIn, rOut, x0, x1, a0, a1) {      // annular sector, angle measured from +y towards +z
      const s = new THREE.Shape();
      // shape plane is (u, v) = (-z, y): angle a from +y towards +z -> (u, v) = (-sin a, cos a)
      const P = (r, a) => [-r * Math.sin(a), r * Math.cos(a)];
      const N = 24;
      s.moveTo(...P(rOut, a0));
      for (let k = 1; k <= N; k++) s.lineTo(...P(rOut, a0 + (a1 - a0) * k / N));
      for (let k = N; k >= 0; k--) s.lineTo(...P(rIn, a0 + (a1 - a0) * k / N));
      s.closePath();
      return extrudeX(s, x0, x1, 24);
    }
    function sectorHoled(rIn, rOut, x0, x1, a0, a1, holes) {   // annular sector with round holes [[a, r, rh], ...]
      const s = new THREE.Shape();
      const P = (r, a) => [-r * Math.sin(a), r * Math.cos(a)];
      const N = 24;
      s.moveTo(...P(rOut, a0));
      for (let k = 1; k <= N; k++) s.lineTo(...P(rOut, a0 + (a1 - a0) * k / N));
      for (let k = N; k >= 0; k--) s.lineTo(...P(rIn, a0 + (a1 - a0) * k / N));
      s.closePath();
      for (const [a, r, rh] of holes) { const h = new THREE.Path(); h.absarc(...P(r, a), rh, 0, Math.PI * 2, true); s.holes.push(h); }
      return extrudeX(s, x0, x1, 24);
    }
    function holed(rOut, rIn, x0, x1, holes) {        // disc or ring with a pattern of holes
      const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      if (rIn) { const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(h); }
      for (const [y, z, r] of holes) { const h = new THREE.Path(); h.absarc(-z, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
      return extrudeX(s, x0, x1, 48);
    }
    function baffleGeo(top) {
      const s = new THREE.Shape(), r = BAFFLE_R, a = Math.asin(BAFFLE_CUT / r);
      if (top) { s.moveTo(r * Math.cos(a), BAFFLE_CUT); s.absarc(0, 0, r, a, Math.PI - a, true); }
      else { s.moveTo(r * Math.cos(a), -BAFFLE_CUT); s.absarc(0, 0, r, -a, Math.PI + a, false); }
      s.closePath();
      return extrudeX(s, -0.015, 0.015, 48);
    }
    function dish(r, depth, x0) {
      const g = new THREE.SphereGeometry(r, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateZ(-Math.PI / 2); g.scale(depth / r, 1, 1);
      return at(g, x0);
    }
    function merge(geos) {
      const pos = [], nor = [];
      for (const g0 of geos) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        const p = g.attributes.position.array, n = g.attributes.normal.array;
        for (let k = 0; k < p.length; k++) { pos.push(p[k]); nor.push(n[k]); }
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      return out;
    }
    const circle = (n, r, f, phase = 0.5) => Array.from({ length: n }, (_, k) => { const a = (k + phase) / n * Math.PI * 2; return f(r * Math.cos(a), r * Math.sin(a)); });
    const holesOn = (n, r, rh, phase) => circle(n, r, (y, z) => [y, z, rh], phase);
    const rodRing = (n, r, x0, x1, rb, mat = M.dark, phase = 0.5) => part(merge(circle(n, r, (y, z) => cylX(rb, x0, x1, 8).translate(0, y, z), phase)), mat, { edges: false });
    // bolts: hex head at the front (x0..x1), round shank to the tip
    // a threaded rod along x: 60-degree helical thread, rows alternate root and crest, one pitch per turn (pitch illustrative)
    function threadX(rc, rr, x0, x1, p, N = 10) {
      const len = x1 - x0, rows = Math.ceil(len / (p / 2)) + 6, pos = [], idx = [];
      for (let k = 0; k < rows; k++) for (let j = 0; j <= N; j++) {
        const t = j / N, x = Math.min(len / 2, Math.max(-len / 2, -len / 2 - 1.5 * p + k * p / 2 + p * t)), r = k % 2 ? rc : rr;
        pos.push(x, r * Math.cos(2 * Math.PI * t), r * Math.sin(2 * Math.PI * t));
      }
      for (let k = 0; k < rows - 1; k++) for (let j = 0; j < N; j++) { const a = k * (N + 1) + j, c = a + N + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
      for (const e of [-1, 1]) {                              // flat ends
        const c0 = pos.length / 3; pos.push(e * len / 2, 0, 0);
        for (let j = 0; j <= N; j++) { const t = j / N; pos.push(e * len / 2, rr * Math.cos(2 * Math.PI * t), rr * Math.sin(2 * Math.PI * t)); }
        for (let j = 0; j < N; j++) e > 0 ? idx.push(c0, c0 + j + 1, c0 + j + 2) : idx.push(c0, c0 + j + 2, c0 + j + 1);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return at(g, (x0 + x1) / 2);
    }
    // the threaded ring's outside: a real helical thread band (no end discs), plus ink along its crest
    function ringThread(rc, rr, x0, x1, p, N = 120) {
      const len = x1 - x0, rows = Math.ceil(len / (p / 2)) + 6, pos = [], idx = [], ink = [];
      const xr = (k, t) => -len / 2 - 1.5 * p + k * p / 2 + p * t;
      for (let k = 0; k < rows; k++) for (let j = 0; j <= N; j++) {
        const t = j / N, x = Math.min(len / 2, Math.max(-len / 2, xr(k, t))), r = k % 2 ? rc : rr;
        pos.push(x + (x0 + x1) / 2, r * Math.cos(2 * Math.PI * t), r * Math.sin(2 * Math.PI * t));
      }
      for (let k = 0; k < rows - 1; k++) for (let j = 0; j < N; j++) { const a = k * (N + 1) + j, c = a + N + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
      for (let k = 1; k < rows; k += 2) for (let j = 0; j < N; j++) {
        const xa = xr(k, j / N), xb = xr(k, (j + 1) / N);
        if (xa < -len / 2 + 0.004 || xb > len / 2 - 0.004) continue;
        for (const [x, t] of [[xa, j / N], [xb, (j + 1) / N]]) ink.push(x + (x0 + x1) / 2, (rc + 0.0008) * Math.cos(2 * Math.PI * t), (rc + 0.0008) * Math.sin(2 * Math.PI * t));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(g, PM.lock));
      grp.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ink, 3)), lineMat));
      return grp;
    }
    // hex-head bolts: head from h0 to h1, threaded shank to the tip, ink along each thread crest
    const threadInk = new THREE.LineBasicMaterial({ color: lineMat.color, transparent: true, opacity: 0.55 });
    const boltRing = (n, r, h0, h1, tip, rs, rh, mat = M.dark, phase = 0) => boltsAt(circle(n, r, (y, z) => [y, z], phase), h0, h1, tip, rs, rh, mat);
    function boltsAt(pts, h0, h1, tip, rs, rh, mat = M.dark) {     // pts = [[y, z], ...]
      const p = rs * 2 / 7, rr = rs - 0.6 * p, N = 10, x0 = Math.min(h1, tip), x1 = Math.max(h1, tip), crest = [];
      const g = part(merge(pts.map(([y, z]) => cylX(rh, h0, h1, 6).translate(0, y, z))), mat, { edges: 50 });
      g.add(part(merge(pts.map(([y, z]) => {
        for (let q = 0; q < Math.ceil(((x1 - x0) / p + 1) * N); q++) {
          const A = [q, q + 1].map((i) => { const t = i / N; return [x0 - p + p * t, y + (rs + 0.0006) * Math.cos(2 * Math.PI * t), z + (rs + 0.0006) * Math.sin(2 * Math.PI * t)]; });
          if (A[0][0] < x0 + 0.002 || A[1][0] > x1 - 0.002) continue;
          crest.push(...A[0], ...A[1]);
        }
        return threadX(rs, rr, x0, x1, p, N).translate(0, y, z);
      })), mat, { edges: false }));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(crest, 3)), threadInk));
      return g;
    }
    function glass(geo, parent, threshold = 30) {
      const m = new THREE.Mesh(geo, M.glass); m.renderOrder = 2;
      const gh = ghost(geo, threshold);
      parent.add(m, gh); glassBits.push(m, gh);
      return m;
    }
    function nozzle(x, up, rIn, parent) {
      const sgn = up ? 1 : -1, len = 1.02 - rIn;
      parent.add(part(new THREE.CylinderGeometry(0.11, 0.11, len, 28).scale(1 / K, 1, 1).translate(x, sgn * (rIn + len / 2), 0), M.steel));
      parent.add(part(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 32).scale(1 / K, 1, 1).translate(x, sgn * 1.045, 0), M.steel));
    }
    // a hollow vertical pipe stub (revolved profile), so the half section shows its bore
    function pipeGeo(x, up, rI, rO, y0, y1, flange) {
      const pr = [[rI, y0], [rO, y0], [rO, y1]];
      if (flange) pr.push([flange[0], y1], [flange[0], y1 + flange[1]], [rI, y1 + flange[1]]);
      else pr.push([rI, y1]);
      pr.push([rI, y0]);
      const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 32);
      if (!up) g.rotateZ(Math.PI);
      return g.scale(1 / K, 1, 1).translate(x, 0, 0);
    }
    // nozzle with a weld-neck RTJ flange: pipe from y0, tapered hub, flange with an octagonal-ring groove on its face
    function rtjProfile(rI, rO, y0, yHub, rF, tF, rG) {
      const yF = yHub + 0.05, yT = yF + tF, w = 0.012, d = 0.016;
      return [[rI, y0], [rO, y0], [rO, yHub], [rO + 0.035, yF], [rF, yF], [rF, yT], [rG + w, yT], [rG + w - 0.005, yT - d], [rG - w + 0.005, yT - d], [rG - w, yT], [rI, yT]];
    }
    function profGeo(pr, x, up) {
      const g = new THREE.LatheGeometry([...pr, pr[0]].map(([r, y]) => new THREE.Vector2(r, y)), 36);
      if (!up) g.rotateZ(Math.PI);
      return g.scale(1 / K, 1, 1).translate(x, 0, 0);
    }
    const profCaps = (pr, x, up) => [-1, 1].map((sd) => polyS(pr.map(([r, y]) => [x + sd * r / K, up ? y : -y])));
    function helix(r, x0, x1, turns) {
      const pts = [];
      for (let k = 0; k <= turns * 40; k++) { const a = k / 40 * Math.PI * 2; pts.push(new THREE.Vector3(x0 + (x1 - x0) * k / (turns * 40), r * Math.cos(a), r * Math.sin(a))); }
      return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    }

    // ---------- half section: one plane, cloned clipped materials, hatched caps ----------
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);   // removes z > 0 (the camera side)
    const clipMats = new Map();
    const outlineClip = new THREE.ShaderMaterial({
      uniforms: kit.outlineMat.uniforms,          // shared: the layout keeps uPx up to date
      vertexShader: /* glsl */`
        #include <clipping_planes_pars_vertex>
        uniform float uPx;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normal);
          mvPosition.xyz += n * uPx * max(-mvPosition.z, 0.1);
          #include <clipping_planes_vertex>
          gl_Position = projectionMatrix * mvPosition;
        }`,
      fragmentShader: /* glsl */`
        #include <clipping_planes_pars_fragment>
        uniform vec3 uColor;
        void main() {
          #include <clipping_planes_fragment>
          gl_FragColor = vec4(uColor, 1.0);
        }`,
      side: THREE.BackSide, clipping: true, clippingPlanes: [plane],
    });
    clipMats.set(kit.outlineMat, outlineClip);
    function clipify(obj) {
      obj.traverse((o) => {
        if (!o.material || o.userData.cap) return;
        let m = clipMats.get(o.material);
        if (!m) { m = o.material.clone(); m.clippingPlanes = [plane]; clipMats.set(o.material, m); }
        o.material = m;
      });
      return obj;
    }
    function hatchTex(flip) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 32;
      const x = cv.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 32, 32);
      x.strokeStyle = 'rgba(22,27,38,.75)'; x.lineWidth = 2.2;
      for (const o of [-32, 0, 32]) { x.beginPath(); if (flip) { x.moveTo(o, 0); x.lineTo(o + 32, 32); } else { x.moveTo(o, 32); x.lineTo(o + 32, 0); } x.stroke(); }
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    }
    const HATCH = [hatchTex(false), hatchTex(true)];
    const capMatCache = {};
    const capMat = (hex, dir) => {
      const k = `${hex}${dir}`;
      if (!capMatCache[k]) capMatCache[k] = new THREE.MeshBasicMaterial(dir < 0 ? { color: hex, side: THREE.DoubleSide } : { color: hex, map: HATCH[dir], side: THREE.DoubleSide });
      return capMatCache[k];
    };
    const CAP = { steel: '#c3ccd8', alloy: '#eef1f5', valve: '#dde3ec', dark: '#a4afbe', forge: '#cfe0f5', copper: '#e8bf95' };
    const Z = { forge: 0.0004, part: 0.0012, gasket: 0.0018, bolt: 0.0024 };
    const caps = [];
    const rectS = (x0, x1, y0, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
    const polyS = (pts) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let k = 1; k < pts.length; k++) s.lineTo(...pts[k]); s.closePath(); return s; };
    const band = (x0, x1, r0, r1) => [rectS(x0, x1, r0, r1), rectS(x0, x1, -r1, -r0)];
    const mirror = (pts) => pts.map(([x, y]) => [x, -y]);
    function capGroup(shapes, hex, dir, z) {
      const g = new THREE.Group();
      g.userData.cap = true;
      const geo = new THREE.ShapeGeometry(shapes, 6);
      const m = new THREE.Mesh(geo, capMat(hex, dir)); m.userData.cap = true;
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), lineMat); l.userData.cap = true;
      g.add(m, l);
      g.position.z = z;
      g.renderOrder = 1;
      caps.push(g);
      return g;
    }
    const cap = (parent, shapes, hex, dir = 0, z = Z.part) => { const g = capGroup(shapes, hex, dir, z); parent.add(g); return g; };
    // the bolt row members that sit on the section plane (angle 0 and 180 deg)
    const boltCaps = (r, h0, h1, tip, rs, rh) => [...band(h0, h1, r - rh * 0.87, r + rh * 0.87), ...band(h1, tip, r - rs, r + rs)];

    // buttress thread profile in the section plane. The channel's teeth are fixed; the ring's
    // teeth stay phase-locked to them while it screws in (a turning thread looks still in section).
    function ringTeeth(x0, x1, origin) {          // (x, r) along the lock ring's outer edge, x1 -> x0
      const rOf = (x) => {
        const t = (((x - origin) / PITCH_T) % 1 + 1) % 1;
        if (t < 0.06) return ROOT_L + (CREST_L - ROOT_L) * t / 0.06;
        if (t < 0.35) return CREST_L;
        if (t < 0.55) return CREST_L - (CREST_L - ROOT_L) * (t - 0.35) / 0.2;
        return ROOT_L;
      };
      const xs = new Set([x0, x1]);
      const k0 = Math.floor((x0 - origin) / PITCH_T) - 1, k1 = Math.ceil((x1 - origin) / PITCH_T) + 1;
      for (let k = k0; k <= k1; k++) for (const t of [0, 0.06, 0.35, 0.55]) { const x = origin + (k + t) * PITCH_T; if (x > x0 && x < x1) xs.add(x); }
      return [...xs].sort((a, b) => b - a).map((x) => [x, rOf(x)]);
    }
    function channelTeeth() {                     // (x, r) along the channel thread, X_THREAD_IN -> mouth
      const pts = [];
      for (let c = X_THREAD_IN - PITCH_T; c >= X_MOUTH + 0.06 - 1e-6; c -= PITCH_T) {
        pts.push([c + 0.98 * PITCH_T, RTH], [c + 0.98 * PITCH_T, CREST_C], [c + 0.8 * PITCH_T, CREST_C], [c + 0.6 * PITCH_T, RTH]);
      }
      return pts;
    }

    // ================= U-tube bundle (built at BX, pushed home to 0) =================
    const bundle = new THREE.Group();
    bundle.position.x = BX;
    root.add(bundle);
    const tsShape = new THREE.Shape(); tsShape.absarc(0, 0, RCH - 0.006, 0, Math.PI * 2, false);
    for (const r of U_ROWS) for (const z of r.zs) for (const y of [r.a, -r.a]) {     // a drilled hole for each tube leg
      const h = new THREE.Path();
      for (let k = 0; k <= 12; k++) { const t = -k / 12 * Math.PI * 2; h[k ? 'lineTo' : 'moveTo'](-z + 0.027 * Math.cos(t), y + 0.027 * Math.sin(t)); }
      tsShape.holes.push(h);
    }
    const ts = clipify(part(extrudeX(tsShape, TS0, TS1, 64), PM.tubesheet));
    {   // tubesheet section: hatched, with the holes of the two tube rows that sit on the plane
      const holes = [2, 4].flatMap((j) => [j * PITCH * 0.866, -j * PITCH * 0.866]).sort((a, b) => a - b);
      const edges = [-(RCH - 0.006)];
      for (const y of holes) edges.push(y - 0.027, y + 0.027);
      edges.push(RCH - 0.006);
      const sh = [];
      for (let k = 0; k < edges.length; k += 2) sh.push(rectS(TS0, TS1, edges[k], edges[k + 1]));
      cap(ts, sh, PC.tubesheet, 0);
    }
    bundle.add(ts);
    const rods = part(merge(RODS.map(([y, z]) => cylX(0.016, TS1, 4.0, 10).translate(0, y, z))), PM.tieRod, { edges: false });
    bundle.add(rods);
    const baffles = BAFFLES.map((x, k) => {
      const g = new THREE.Group();
      g.add(part(baffleGeo(cutTop(k)), PM.baffle));
      const prev = k === 0 ? TS1 : BAFFLES[k - 1] + 0.015;
      g.add(part(merge(RODS.map(([y, z]) => cylX(0.036, prev - x, -0.015, 12).translate(0, y, z))), PM.tieRod, { edges: false }));
      g.position.x = x;
      bundle.add(g);
      return g;
    });
    function uTube(a, z) {
      const path = new THREE.CurvePath();
      path.add(new THREE.LineCurve3(new THREE.Vector3(TS0, a, z), new THREE.Vector3(XB, a, z)));
      const arc = [];
      for (let k = 0; k <= 16; k++) { const t = k / 16 * Math.PI; arc.push(new THREE.Vector3(XB + a * Math.sin(t), a * Math.cos(t), z)); }
      path.add(new THREE.CatmullRomCurve3(arc));
      path.add(new THREE.LineCurve3(new THREE.Vector3(XB, -a, z), new THREE.Vector3(TS0, -a, z)));
      return new THREE.TubeGeometry(path, 48, 0.025, 6, false);
    }
    const uGroups = U_ROWS.map((r) => {
      const g = part(merge(r.zs.map((z) => uTube(r.a, z))), M.copper, { edges: false });
      bundle.add(g);
      return g;
    });

    // ================= shell with welded head, forged channel welded on =================
    const shell = new THREE.Group();
    root.add(shell);
    const shellGlass = [glass(cylX(RSO, 0.3, 4.75, 64, true), shell), glass(dish(RSO, 0.32, 4.75), shell, 60)];
    const SHELL_NOZ = rtjProfile(0.085, 0.11, RSO - 0.02, 0.93, 0.21, 0.07, 0.15);    // shell-side nozzle necks, 18 in RTJ WN flanges
    const shellNozzles = [part(profGeo(SHELL_NOZ, 4.25, true), PM.shellNoz, { edges: 40 }), part(profGeo(SHELL_NOZ, 0.45, false), PM.shellNoz, { edges: 40 })];
    shell.add(...shellNozzles);
    function saddleGeo(x) {
      const s = new THREE.Shape(), w = 0.5, yb = -1.08, yc = -Math.sqrt(RSO * RSO - w * w);
      s.moveTo(-w, yb); s.lineTo(w, yb); s.lineTo(w, yc);
      s.absarc(0, 0, RSO, Math.atan2(yc, w), Math.atan2(yc, -w), true);
      s.closePath();
      return extrudeX(s, x - 0.07, x + 0.07, 32);
    }
    for (const x of [1.0, 3.7]) {
      shell.add(part(saddleGeo(x), M.dark));
      shell.add(part(new THREE.BoxGeometry(0.3, 0.04, 1.14).translate(x, -1.1, 0), M.dark));
    }
    // the forged channel: everything in here is cut by the half section
    const chan = new THREE.Group();
    shell.add(chan);
    const chanGlass = [glass(cylX(RBO, X_MOUTH, -0.04, 72, true), chan)];      // channel forging
    chanGlass.push(glass(new THREE.CylinderGeometry(RBO, RSO, 0.34, 72, 1, true).rotateZ(Math.PI / 2).translate(0.13, 0, 0), chan));   // weld neck
    const weld = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle(72, RSO + 0.004, (y, z) => new THREE.Vector3(0.3, y, z))), lineMat);
    chan.add(weld); glassBits.push(weld);
    chan.add(part(annulus(RTH, RBO, X_MOUTH, X_MOUTH + 0.06), M.steel));        // mouth face
    chan.add(part(annulus(RSI, RCH, 0, 0.05), M.dark));                          // tubesheet shoulder
    chan.add(part(annulus(RCH, RSEAT, X_SEAT, X_SEAT + 0.05), M.dark));          // diaphragm gasket shoulder (groove)
    chan.add(part(annulus(RSEAT, RTH, X_THREAD_IN, X_THREAD_IN + 0.04), M.dark, { edges: 60 }));   // end of the thread
    for (const x of [GR0, GR1]) chan.add(part(annulus(RCH, R_GROOVE, x - 0.003, x + 0.003), M.dark, { edges: 60 }));   // split-ring groove walls
    const thread = helix(RTH, X_MOUTH + 0.06, X_THREAD_IN, 9);
    chan.add(thread); glassBits.push(thread);
    const TUBE_NOZ = rtjProfile(R_BORE, 0.13, RBO - 0.02, 1.0, 0.24, 0.08, 0.175);   // tube-side nozzle spools, 20 in RTJ WN flanges
    const tubeNozzles = [false, true].map((up) => {   // tube-side inlet (bottom) and outlet (top), hollow so the cut shows the bore
      const g = part(profGeo(TUBE_NOZ, X_NOZ, up), PM.tubeNoz, { edges: 40 });
      chan.add(g);
      return g;
    });
    clipify(chan);
    {   // channel forging section (two pieces, split by the nozzle bores), thread teeth on the bore
      const w = R_BORE / K, xa = X_NOZ - w, xb = X_NOZ + w;
      const A = [[X_MOUTH, RBO], [xa, RBO], [xa, RCH], [GR1, RCH], [GR1, R_GROOVE], [GR0, R_GROOVE], [GR0, RCH], [X_SEAT, RCH], [X_SEAT, RSEAT], [X_THREAD_IN, RSEAT], [X_THREAD_IN, RTH],
        ...channelTeeth(), [X_MOUTH + 0.06, RTH], [X_MOUTH, RTH]];
      const B = [[xb, RBO], [-0.04, RBO], [0.3, RSO], [0.3, RSI], [0, RSI], [0, RCH], [xb, RCH]];
      const nozW = (up) => profCaps(TUBE_NOZ, X_NOZ, up);
      const chanCap = cap(chan, [polyS(A), polyS(B), polyS(mirror(A)), polyS(mirror(B)), ...nozW(true), ...nozW(false)], CAP.forge, 0, Z.forge);
      chanCap.userData.chan = true;
    }

    // ================= channel internals, all through the mouth =================
    const GASK = '#232832';
    const tsGasket = clipify(part(annulus(RSI + 0.005, RCH - 0.004, -0.012, 0), gasketM, { edges: false }));
    cap(tsGasket, band(-0.012, 0, RSI + 0.005, RCH - 0.004), GASK, -1, Z.gasket);
    root.add(tsGasket);
    // compression sleeve: inward flange at the front, barrel to the tubesheet rim, windows at both nozzles
    const wW = R_BORE / K, aW = Math.asin(R_BORE / ((R_SL_IN + R_SL_OUT) / 2)) + 0.02;
    const sleeve = new THREE.Group();
    sleeve.add(part(annulus(R_FL_IN, R_SL_OUT, X_SL0, X_SL1), PM.sleeve));
    sleeve.add(part(annulus(R_SL_IN, R_SL_OUT, X_SL1, X_NOZ - wW), PM.sleeve));
    sleeve.add(part(annulus(R_SL_IN, R_SL_OUT, X_NOZ + wW, TS0), PM.sleeve));
    sleeve.add(part(sector(R_SL_IN, R_SL_OUT, X_NOZ - wW, X_NOZ + wW, aW, Math.PI - aW), PM.sleeve));
    sleeve.add(part(sector(R_SL_IN, R_SL_OUT, X_NOZ - wW, X_NOZ + wW, Math.PI + aW, 2 * Math.PI - aW), PM.sleeve));
    // pass partition plate: part of the compression sleeve, across its bore from the flange face to the tubesheet
    const X_PS1 = TS0 - 0.004, PPT = 0.015;
    sleeve.add(part(new THREE.BoxGeometry(X_SL1 - X_SL0, 2 * PPT, 2 * R_FL_IN).translate((X_SL0 + X_SL1) / 2, 0, 0), PM.sleeve));
    sleeve.add(part(new THREE.BoxGeometry(X_PS1 - X_SL1, 2 * PPT, 2 * (R_SL_IN - 0.002)).translate((X_SL1 + X_PS1) / 2, 0, 0), PM.sleeve));
    const sleeveParts = sleeve.children.slice();     // [flange, barrel x4, pass plate x2]
    clipify(sleeve);
    cap(sleeve, [rectS(X_SL0, X_PS1, -PPT, PPT)], PC.sleeve, 0, Z.gasket);
    {
      const L = [[X_SL0, R_FL_IN], [X_SL1, R_FL_IN], [X_SL1, R_SL_IN], [X_NOZ - wW, R_SL_IN], [X_NOZ - wW, R_SL_OUT], [X_SL0, R_SL_OUT]];
      cap(sleeve, [polyS(L), polyS(mirror(L)), ...band(X_NOZ + wW, TS0, R_SL_IN, R_SL_OUT)], PC.sleeve, 0);
    }
    // internal channel box at each tube-side nozzle (per the closure drawing): a curved saddle plate inside the barrel
    // round the sleeve window, a collar up through the window to the nozzle bore, bolted through the barrel,
    // on a sleeve gasket. It travels in with the sleeve.
    const cbox = new THREE.Group(), sGasket = new THREE.Group(), cbBolts = new THREE.Group();
    {
      const rS0 = R_SL_IN - 0.035, rS1 = R_SL_IN - 0.006, A = aW + 0.13, xa = X_NOZ - wW, xb = X_NOZ + wW, F = 0.08;
      const rC0 = R_BORE - 0.014, rC1 = R_BORE - 0.002, yC1 = R_SL_OUT + 0.008;
      const BA = [-0.2, 0, 0.2], BX2 = [xa - F / 2, xb + F / 2], rb = 0.009, rh = 0.016, hh = 0.016;
      for (const c of [0, Math.PI]) {
        const pieces = (r0, r1) => [sector(r0, r1, xa - F, xa, c - A, c + A), sector(r0, r1, xb, xb + F, c - A, c + A),
          sector(r0, r1, xa, xb, c + aW, c + A), sector(r0, r1, xa, xb, c - A, c - aW)];
        pieces(rS0, rS1).forEach((g) => cbox.add(part(g, PM.cbox)));
        pieces(rS1, R_SL_IN).forEach((g) => sGasket.add(part(g, gasketM, { edges: false })));
        cbox.add(part(pipeGeo(X_NOZ, c === 0, rC0, rC1, rS0, yC1), PM.cbox, { edges: 40 }));
        const bolts = [];
        for (const x of BX2) for (const b of BA) {
          const a = c + b;
          bolts.push(new THREE.CylinderGeometry(rh, rh, hh, 6).translate(0, rS0 - hh / 2, 0).rotateX(a).translate(x, 0, 0));
          bolts.push(new THREE.CylinderGeometry(rb, rb, R_SL_OUT - 0.006 - rS0, 10).translate(0, (rS0 + R_SL_OUT - 0.006) / 2, 0).rotateX(a).translate(x, 0, 0));
        }
        cbBolts.add(part(merge(bolts), PM.cbBolt, { edges: 40 }));
      }
      clipify(cbox); clipify(sGasket); clipify(cbBolts);
      const both = (shapes) => [...shapes, ...shapes.map((sh) => polyS(sh.getPoints().map((v) => [v.x, -v.y])))];
      cap(cbox, both([rectS(xa - F, xa, rS0, rS1), rectS(xb, xb + F, rS0, rS1),
        rectS(X_NOZ - rC1 / K, X_NOZ - rC0 / K, rS0, yC1), rectS(X_NOZ + rC0 / K, X_NOZ + rC1 / K, rS0, yC1)]), PC.cbox, 1);
      cap(sGasket, both([rectS(xa - F, xa, rS1, R_SL_IN), rectS(xb, xb + F, rS1, R_SL_IN)]), GASK, -1, Z.gasket);
      cap(cbBolts, both(BX2.flatMap((x) => [rectS(x - rh * 0.87, x + rh * 0.87, rS0 - hh, rS0), rectS(x - rb, x + rb, rS0, R_SL_OUT - 0.006)])), PC.cbBolt, 0, Z.bolt);
      sleeve.add(cbox, sGasket, cbBolts);
    }
    root.add(sleeve);
    // split ring: four segments in the groove ahead of the sleeve flange, gaps at 45 / 135 / 225 / 315 deg
    // each segment carries three tapped holes for the split-ring bolts (12 bolts at 30 deg, none at the gaps)
    const SRX0 = GR0 + 0.004, SRX1 = GR1 - 0.003, SRH = 0.0118, SR_P = 0.008;
    const srHoleInk = new THREE.LineBasicMaterial({ color: lineMat.color, transparent: true, opacity: 0.7 });
    // section of a segment with the tapped hole on the cut: two bands, thread teeth on the hole walls
    function srCapShapes(sg) {
      const yl = R_SB - SRH, yh = R_SB + SRH, saw = (y, d) => {
        const pts = []; let up = false;
        for (let x = SRX1; x > SRX0 + 1e-6; x -= SR_P / 2) { pts.push([x, y + (up ? d : 0)]); up = !up; }
        pts.push([SRX0, y]); return pts;
      };
      const lo = [[SRX0, SR_IN], [SRX1, SR_IN], ...saw(yl, 0.003)];
      const hi = [[SRX0, R_GROOVE - 0.004], [SRX0, yh], ...saw(yh, -0.003).reverse(), [SRX1, R_GROOVE - 0.004]];
      return [lo, hi].map((pts) => polyS(pts.map(([x, y]) => [x, sg * y])));
    }
    const segs = [0, 1, 2, 3].map((k) => {
      const a = k * Math.PI / 2, g = new THREE.Group();
      const hs = [-1, 0, 1].map((q) => a + q * Math.PI / 6);
      g.add(part(sectorHoled(SR_IN, R_GROOVE - 0.004, SRX0, SRX1, a - Math.PI / 4 + 0.03, a + Math.PI / 4 - 0.03, hs.map((b) => [b, R_SB, SRH])), PM.splitRing));
      hs.forEach((b) => {                       // thread crest inside each tapped hole
        const hx = helix(SRH - 0.0012, SRX0 + 0.003, SRX1 - 0.003, Math.round((SRX1 - SRX0) / SR_P));
        hx.material = srHoleInk; hx.position.set(0, R_SB * Math.cos(b), R_SB * Math.sin(b));
        g.add(hx);
      });
      clipify(g);
      if (k === 0) cap(g, srCapShapes(1), PC.splitRing, 1);
      if (k === 2) cap(g, srCapShapes(-1), PC.splitRing, 1);
      g.userData.dir = [Math.cos(a), Math.sin(a)];          // radial (y, z)
      root.add(g);
      return g;
    });
    // split-ring bolts: through the split ring onto the sleeve flange (seat the tubesheet gasket)
    const srBolts = clipify(boltRing(12, R_SB, GR0 - 0.04, GR0, X_SL0, 0.011, 0.02, PM.srBolt, 0));
    cap(srBolts, boltCaps(R_SB, GR0 - 0.04, GR0, X_SL0, 0.011, 0.02), PC.srBolt, 0, Z.bolt);
    root.add(srBolts);
    // partition box cover: a D-shaped plate over the lower (inlet) half, its straight edge on the pass partition plate,
    // on a D-shaped gasket; bolts round the arc into the sleeve flange and along the straight edge into the pass plate
    const DE = 0.01, RG_IN = R_FL_IN + 0.005;
    function dShape(r, e) {                          // (u, v) = (-z, y): straight edge at v = e, arc below
      const s = new THREE.Shape(), xe = Math.sqrt(r * r - e * e), a0 = Math.atan2(e, xe);
      s.moveTo(-xe, e); s.lineTo(xe, e); s.absarc(0, 0, r, a0, Math.PI - a0 - 2 * Math.PI, true);
      return s;
    }
    const gShape = dShape(R_PC, DE);
    { const h = new THREE.Path(), e = -0.014, xe = Math.sqrt(RG_IN * RG_IN - e * e), a0 = Math.atan2(e, xe);
      h.moveTo(-xe, e); h.absarc(0, 0, RG_IN, Math.PI - a0, 2 * Math.PI + a0, false); h.lineTo(-xe, e); gShape.holes.push(h); }
    const pGasket = clipify(part(extrudeX(gShape, PG0, X_SL0, 48), gasketM, { edges: false }));
    cap(pGasket, [rectS(PG0, X_SL0, -R_PC, -RG_IN), rectS(PG0, X_SL0, -0.014, DE)], GASK, -1, Z.gasket);
    root.add(pGasket);
    const pbox = new THREE.Group();
    pbox.add(part(extrudeX(dShape(R_PC, DE), PC0, PG0, 72), PM.pbox));
    clipify(pbox);
    cap(pbox, [rectS(PC0, PG0, -R_PC, DE)], PC.pbox, 1);
    root.add(pbox);
    const PCB_PTS = [...[200, 223, 247, 270, 293, 317, 340].map((d) => { const a = d * Math.PI / 180; return [R_PCB * Math.sin(a), R_PCB * Math.cos(a)]; }),
      ...[-0.3, -0.1, 0.1, 0.3].map((z) => [0, z])];
    const pcBolts = clipify(boltsAt(PCB_PTS, PC0 - 0.024, PC0, X_SL0 + 0.035, 0.009, 0.016, PM.pcBolt));
    cap(pcBolts, PCB_PTS.filter(([, z]) => Math.abs(z) < 0.009).flatMap(([y]) => [rectS(PC0 - 0.024, PC0, y - 0.014, y + 0.014), rectS(PC0, X_SL0 + 0.035, y - 0.009, y + 0.009)]), PC.pcBolt, 0, Z.bolt);
    root.add(pcBolts);
    // diaphragm backing ring: behind the diaphragm, sitting over the split-ring bolt heads
    const BR_X1 = GR0 - 0.04;                        // front face of the split-ring bolt heads
    const backing = clipify(part(annulus(BR0, BR1, -1.142, BR_X1), PM.backing));
    cap(backing, band(-1.142, BR_X1, BR0, BR1), PC.backing, 0);
    root.add(backing);
    const dGasket = clipify(part(annulus(RCH + 0.005, RSEAT - 0.006, X_SEAT - 0.015, X_SEAT), gasketM, { edges: false }));
    cap(dGasket, band(X_SEAT - 0.015, X_SEAT, RCH + 0.005, RSEAT - 0.006), GASK, -1, Z.gasket);
    root.add(dGasket);
    const diaphragm = new THREE.Group();            // thin plate with a tongue on the gasket
    diaphragm.add(part(cylX(RSEAT - 0.006, -1.16, -1.142, 72), PM.diaphragm));
    diaphragm.add(part(annulus(RCH + 0.012, RSEAT - 0.014, -1.142, X_SEAT - 0.015), PM.diaphragm));
    clipify(diaphragm);
    cap(diaphragm, [rectS(-1.16, -1.142, -(RSEAT - 0.006), RSEAT - 0.006), ...band(-1.1425, X_SEAT - 0.015, RCH + 0.012, RSEAT - 0.014)], PC.diaphragm, 1);
    root.add(diaphragm);
    const R_OC = 0.606;                          // outer compression ring bore, clear of the cover flange (0.598)
    const innerComp = clipify(part(annulus(0.525, 0.59, X_IC, -1.16), PM.innerComp));
    cap(innerComp, band(X_IC, -1.16, 0.525, 0.59), PC.innerComp, 0);
    root.add(innerComp);
    // outer compression ring: outer push bolts on its front face, its back face on the diaphragm tongue
    const outerComp = clipify(part(annulus(R_OC, RSEAT - 0.006, X_IC, -1.16), PM.outerComp));
    cap(outerComp, band(X_IC, -1.16, R_OC, RSEAT - 0.006), PC.outerComp, 1);
    root.add(outerComp);
    // channel cover (per the closure drawing): sits inside the threaded ring, its OD under the inner push-rod row so
    // neither rod row passes through it. Outboard hub in the ring's small bore, inboard plate behind the ring's step:
    // the ring's step face bears on the plate and locks the cover. Boss on the diaphragm inside the inner compression ring.
    const cover = new THREE.Group();
    const XT = X_THREAD_IN, X_RC2 = -1.5, R_HUB = 0.36, R_CP = 0.5;
    cover.add(part(cylX(R_HUB, X_MOUTH - 0.02, X_RC2, 64), PM.cover));
    cover.add(part(cylX(R_CP, X_RC2, X_IC, 72), PM.cover));
    cover.add(part(cylX(0.515, X_IC, -1.16, 64), PM.cover));
    clipify(cover);
    {
      const top = [[X_MOUTH - 0.02, R_HUB], [X_RC2, R_HUB], [X_RC2, R_CP], [X_IC, R_CP], [X_IC, 0.515], [-1.16, 0.515]];
      cap(cover, [polyS([...mirror(top).reverse(), ...top])], PC.cover, 0);
    }
    root.add(cover);
    // threaded ring: runs from the mouth to the end of the thread, buttress thread outside, stepped bore round the cover;
    // tapped for both push-bolt rows, and both push-rod rows run through it (not through the cover)
    const RB0 = R_HUB + 0.006, RB1 = R_CP + 0.006;
    const lock = new THREE.Group();
    const ringHoles = [...holesOn(12, R_INNER, 0.027, 0), ...holesOn(20, R_OUTER, 0.025, 0)];
    lock.add(part(holed(ROOT_L + 0.001, RB0, X_MOUTH - 0.02, X_RC2, ringHoles), PM.lock, { edges: 20 }));
    lock.add(part(holed(ROOT_L + 0.001, RB1, X_RC2, XT, ringHoles), PM.lock, { edges: 20 }));
    lock.add(part(holed(RSEAT - 0.006, RB1, XT, X_IC - 0.006, ringHoles), PM.lock, { edges: 20 }));   // nose past the end of the thread, down to both compression rings
    lock.add(ringThread(CREST_L, ROOT_L, X_MOUTH - 0.012, XT - 0.008, PITCH_T));
    const mark = markLine(0.2, 0.47); mark.position.x = X_MOUTH - 0.025; mark.rotation.x = Math.PI / 12;
    lock.add(mark);
    clipify(lock);
    root.add(lock);
    // the ring turns, so its section cap lives in its own group that only slides
    const lockCap = new THREE.Group();
    root.add(lockCap);
    let lockCapKey = '', lockCapMesh = null;
    function updateLockCap(dx, origin) {
      const key = `${dx.toFixed(4)}|${origin.toFixed(4)}`;
      if (key === lockCapKey) return;
      lockCapKey = key;
      if (lockCapMesh) { lockCap.remove(lockCapMesh); lockCapMesh.children.forEach((c) => c.geometry.dispose()); caps.splice(caps.indexOf(lockCapMesh), 1); }
      const x0 = X_MOUTH - 0.02, x1 = XT;
      const top = [[x0, RB0], [X_RC2, RB0], [X_RC2, RB1], [X_IC - 0.006, RB1], [X_IC - 0.006, RSEAT - 0.006], [x1, RSEAT - 0.006], ...ringTeeth(x0, x1, origin - dx)];
      lockCapMesh = capGroup([polyS(top), polyS(mirror(top))], PC.lock, 1, Z.part);
      lockCapMesh.visible = capsOn;
      lockCap.add(lockCapMesh);
    }
    // both push-bolt rows thread into the ring; each drives a push rod through the ring (past the cover):
    // inner rods onto the inner compression ring, outer rods onto the outer compression ring
    const ROD0 = X_RC - 0.09;
    const pushRods = clipify(rodRing(12, R_INNER, ROD0, X_IC, 0.024, PM.pushRod, 0));
    cap(pushRods, band(ROD0, X_IC, R_INNER - 0.024, R_INNER + 0.024), PC.pushRod, 0, Z.bolt);
    const outerRods = clipify(rodRing(20, R_OUTER, ROD0, X_IC, 0.022, PM.outerRod, 0));
    cap(outerRods, band(ROD0, X_IC, R_OUTER - 0.022, R_OUTER + 0.022), PC.outerRod, 0, Z.bolt);
    const innerBolts = clipify(boltRing(12, R_INNER, HEAD0, HEAD1, ROD0, 0.02, 0.036, PM.innerBolt, 0));
    cap(innerBolts, boltCaps(R_INNER, HEAD0, HEAD1, ROD0, 0.02, 0.036), PC.innerBolt, 1, Z.bolt);
    const outerBolts = clipify(boltRing(20, R_OUTER, HEAD0, HEAD1, ROD0, 0.02, 0.034, PM.outerBolt, 0));
    cap(outerBolts, boltCaps(R_OUTER, HEAD0, HEAD1, ROD0, 0.02, 0.034), PC.outerBolt, 1, Z.bolt);
    root.add(pushRods, outerRods, innerBolts, outerBolts);

    // ================= exploded closure: stacking order along the axis, out of the mouth =================
    const EX = [
      { o: sleeve, x: [X_SL0, TS0] },
      { o: segs, x: [GR0, GR1], radial: 0.16 },
      { o: srBolts, x: [GR0 - 0.04, X_SL0] },
      { o: pGasket, x: [PG0, X_SL0] },
      { o: pbox, x: [PC0, PG0] },
      { o: pcBolts, x: [PC0 - 0.024, X_SL0 + 0.035] },
      { o: backing, x: [-1.142, GR0 - 0.04] },
      { o: dGasket, x: [X_SEAT - 0.015, X_SEAT] },
      { o: diaphragm, x: [-1.16, X_SEAT - 0.015] },
      { o: innerComp, x: [X_IC, -1.16] },
      { o: outerComp, x: [X_IC, -1.16] },
      { o: [pushRods, outerRods], x: [ROD0, X_IC] },
      { o: cover, x: [X_MOUTH - 0.02, -1.16] },
      { o: [lock, lockCap], x: [X_MOUTH - 0.02, X_IC] },
      { o: [innerBolts, outerBolts], x: [HEAD0, ROD0] },
    ];
    {
      let cur = -2.08;
      const GAP = 0.07;
      EX.forEach((e, k) => { e.dx = cur - e.x[1]; cur -= (e.x[1] - e.x[0]) + GAP; e.k = k; });
    }
    let ex = 0;                // eased explode amount 0..1
    const exOf = (k) => smooth((EX.length - 1 - k) / (EX.length - 1) * 0.45, (EX.length - 1 - k) / (EX.length - 1) * 0.45 + 0.55, ex);
    const exFor = new Map();
    EX.forEach((e) => [].concat(e.o).forEach((o) => exFor.set(o, e)));
    const exDx = (o) => { const e = exFor.get(o); return e ? e.dx * exOf(e.k) : 0; };

    // ================= flow once in service =================
    // Animated flow lines (dashes that travel along each streamline, coloured by temperature), arrowheads
    // riding the lines and a few dots. Runs on wall-clock time once the unit is in service.
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const flowMat = (cIn, cOut, len) => new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uLen: { value: len }, uA: { value: new THREE.Color(cIn) }, uB: { value: new THREE.Color(cOut) } },
      vertexShader: 'varying float vU; void main() { vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uOpacity, uLen; uniform vec3 uA, uB; varying float vU;
        void main() {
          float s = fract(vU * uLen / 0.32 - uTime);
          float dash = smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.5, 0.62, s));
          gl_FragColor = vec4(mix(uA, uB, vU), uOpacity * (0.22 + 0.78 * dash));
        }`,
      transparent: true, depthTest: false, depthWrite: false,
    });
    const coneGeo = new THREE.ConeGeometry(0.035, 0.1, 10).rotateZ(-Math.PI / 2);   // points along +x
    const flows = [];
    function flowLine(pts, cIn, cOut, { r = 0.011, arrows = 3, speed = 0.55 } = {}) {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const len = curve.getLength();
      const mat = flowMat(cIn, cOut, len);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(len * 40), r, 6, false), mat);
      mesh.renderOrder = 4; root.add(mesh);
      const heads = Array.from({ length: arrows }, (_, k) => {
        const m = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: cIn, transparent: true, depthTest: false, depthWrite: false }));
        m.renderOrder = 5; m.userData.t0 = k / arrows; root.add(m); return m;
      });
      const f = { curve, len, mat, mesh, heads, speed, cIn: new THREE.Color(cIn), cOut: new THREE.Color(cOut), t: Math.random() };
      flows.push(f);
      return f;
    }
    const fp = new THREE.Vector3(), ft = new THREE.Vector3(), X1 = new THREE.Vector3(1, 0, 0);
    function runFlows(time, on) {
      for (const f of flows) {
        f.mesh.visible = on > 0.01;
        f.mat.uniforms.uOpacity.value = on * 0.95;
        f.mat.uniforms.uTime.value = time * f.speed / 0.32;                  // dashes travel at f.speed units a second
        f.heads.forEach((m) => {
          m.visible = on > 0.01;
          if (!m.visible) return;
          const u = (m.userData.t0 + time * f.speed / f.len) % 1;
          f.curve.getPointAt(u, fp); f.curve.getTangentAt(u, ft);
          m.position.copy(fp); m.quaternion.setFromUnitVectors(X1, ft);
          m.material.color.copy(f.cIn).lerp(f.cOut, u); m.material.opacity = on;
        });
      }
    }
    // tube side: cold in at the bottom nozzle, along the lower tube legs, round the U-bends, back along the upper legs, out at the top
    const TUBE_IN = '#2f7de1', TUBE_OUT = '#9b6ee0', SHELL_IN = '#e5482f', SHELL_OUT = '#f2a33a';
    for (const [y, z] of [[0.17, -0.3], [0.3, 0], [0.4, 0.3], [0.26, -0.12], [0.35, 0.16]]) {
      flowLine([V(-0.6, -1.15, 0), V(-0.6, -0.62, 0), V(-0.42, -y, z * 0.5), V(-0.1, -y, z), V(1.5, -y, z), V(3.5, -y, z), V(XB, -y, z),
        V(XB + y * 0.7, -y * 0.7, z), V(XB + y, 0, z), V(XB + y * 0.7, y * 0.7, z), V(XB, y, z), V(3.5, y, z), V(1.5, y, z), V(-0.1, y, z),
        V(-0.42, y, z * 0.5), V(-0.6, 0.62, 0), V(-0.6, 1.15, 0)], TUBE_IN, TUBE_OUT, { arrows: 4 });
    }
    // shell side: hot in at the far nozzle, zig-zag over and under the baffle cuts, out at the near nozzle
    for (const [z, a] of [[0.32, 0.36], [0, 0.42], [-0.32, 0.3]]) {
      const zig = [V(4.25, 1.15, 0), V(4.25, 0.45, z * 0.5)];
      for (let k = BAFFLES.length - 1; k >= 0; k--) {
        const y = cutTop(k) ? a : -a;
        zig.push(V(BAFFLES[k] + 0.3, 0, z), V(BAFFLES[k], y, z));
      }
      zig.push(V(0.6, 0, z), V(0.45, -0.45, z * 0.5), V(0.45, -1.15, 0));
      flowLine(zig, SHELL_IN, SHELL_OUT, { arrows: 4, speed: 0.45 });
    }
    // a few dots riding along, as before
    const tubeFlow = stream([V(-0.6, -1.1), V(-0.6, -0.5), V(-0.3, -0.3), V(1.5, -0.3), V(3.5, -0.3), V(XB, -0.3),
      V(XB + 0.3, 0), V(XB, 0.3), V(3.5, 0.3), V(1.5, 0.3), V(-0.3, 0.3), V(-0.6, 0.5), V(-0.6, 1.1)],
    HUES.blue, { count: 40, size: 5, parent: root });
    const zig = [V(4.25, 1.1, 0.3), V(4.25, 0.35, 0.3)];
    for (let k = BAFFLES.length - 1; k >= 0; k--) {
      const y = cutTop(k) ? 0.4 : -0.4;
      zig.push(V(BAFFLES[k] + 0.25, 0, 0.3), V(BAFFLES[k], y, 0.3));
    }
    zig.push(V(0.45, -0.1, 0.3), V(0.45, -1.1, 0.3));
    const shellFlow = stream(zig, HUES.red, { count: 40, size: 5, parent: root });
    for (const f of [tubeFlow, shellFlow]) f.mat.depthTest = false;
    // legend, shown with the flow
    const legend = document.createElement('div');
    legend.className = 'flow-key';
    legend.innerHTML = `<b>Flow in service</b><span><i style="background:linear-gradient(90deg,${TUBE_IN},${TUBE_OUT})"></i>Tube side: cold in (bottom nozzle), warmer out (top)</span>`
      + `<span><i style="background:linear-gradient(90deg,${SHELL_IN},${SHELL_OUT})"></i>Shell side: hot in (far nozzle), cooler out (near)</span>`;
    document.body.appendChild(legend);
    let flowTime = 0;

    // ---------- pose ----------
    let last = null, capsOn = true, secOn = false;
    const show = (o, phi, a) => { o.visible = phi >= a; };
    const screwP = (phi) => smooth(274, 302, phi);
    function pose(theta, dt = 0) {
      const phi = state.phi[0];
      const P = (a, b) => smooth(a, b, phi);
      // explode easing (independent of the build driver)
      const want = state.layers.explode ? 1 : 0;
      ex += (want - ex) * (1 - Math.exp(-(dt || 0) * 2.4));
      if (Math.abs(want - ex) < 1e-4) ex = want;
      // half section: active once there is a channel to cut
      secOn = !!state.layers.section && phi >= 110;
      plane.constant = secOn ? 0 : 1e6;
      capsOn = secOn;
      for (const c of caps) c.visible = capsOn && (!c.userData.chan || state.layers.shell);
      // phase 1: bundle
      ts.position.y = (1 - P(0, 10)) * 1.0;
      show(rods, phi, 10); rods.position.x = (1 - P(10, 20)) * 1.3;
      baffles.forEach((g, k) => { const a = 20 + k * 5.5, x = BAFFLES[k]; show(g, phi, a); g.position.x = x + (1 - P(a, a + 8)) * (4.4 - x); });
      uGroups.forEach((g, k) => { const a = 55 + k * 10, b = a + 14; show(g, phi, a); g.position.x = (1 - P(a, b)) * 4.4; });
      // phase 2
      show(shell, phi, 110); shell.position.y = (1 - P(110, 126)) * 1.6;
      show(tsGasket, phi, 126); tsGasket.position.x = -(1 - P(126, 134)) * 2.4;
      bundle.position.x = BX * (1 - P(134, 168));
      // phase 3: through the mouth from the front
      show(sleeve, phi, 168); sleeve.position.x = -(1 - P(168, 180)) * 2.6 + exDx(sleeve);
      segs.forEach((g, k) => {
        const a = 180 + k * 2.5, slide = 1 - P(a, a + 6), out = 1 - P(a + 5, a + 9);
        show(g, phi, a);
        const e = EX[1], f = exOf(e.k), r = -0.08 * out + e.radial * f;
        g.position.set(-slide * 1.8 + e.dx * f, g.userData.dir[0] * r, g.userData.dir[1] * r);
      });
      show(srBolts, phi, 197); srBolts.position.x = -(1 - P(197, 205)) * 0.3 + exDx(srBolts);
      show(pGasket, phi, 215); pGasket.position.x = -(1 - P(215, 219)) * 1.6 + exDx(pGasket);
      show(pbox, phi, 219); pbox.position.x = -(1 - P(219, 230)) * 1.8 + exDx(pbox);
      show(pcBolts, phi, 229); pcBolts.position.x = -(1 - P(229, 235)) * 0.3 + exDx(pcBolts);
      show(backing, phi, 235); backing.position.x = -(1 - P(235, 241)) * 1.4 + exDx(backing);
      show(dGasket, phi, 241); dGasket.position.x = -(1 - P(241, 245)) * 1.4 + exDx(dGasket);
      show(diaphragm, phi, 245); diaphragm.position.x = -(1 - P(245, 251)) * 1.4 + exDx(diaphragm);
      show(innerComp, phi, 251); innerComp.position.x = -(1 - P(251, 257)) * 1.3 + exDx(innerComp);
      show(outerComp, phi, 256); outerComp.position.x = -(1 - P(256, 262)) * 1.3 + exDx(outerComp);
      // phase 4: cover and threaded ring in together; the ring screws in, the cover only slides
      const approach = 1 - P(262, 274), sp = screwP(phi);
      const screwDx = -(1 - sp) * LOCK_TRAVEL;
      const dx = -approach * 1.2 + screwDx;
      show(cover, phi, 262); cover.position.x = dx + exDx(cover);
      show(lock, phi, 262); lock.position.x = dx + exDx(lock); lock.rotation.x = -(1 - sp) * LOCK_TURNS * Math.PI * 2;
      lockCap.visible = lock.visible; lockCap.position.x = lock.position.x;
      updateLockCap(lock.position.x, X_THREAD_IN + (lock.position.x - screwDx));
      show(pushRods, phi, 302); pushRods.position.x = -(1 - P(302, 312)) * 0.7 + exDx(pushRods);
      show(outerRods, phi, 302); outerRods.position.x = -(1 - P(302, 312)) * 0.7 + exDx(outerRods);
      show(innerBolts, phi, 308); innerBolts.position.x = -(1 - P(308, 320)) * 0.5 + exDx(innerBolts);
      show(outerBolts, phi, 322); outerBolts.position.x = -(1 - P(322, 340)) * 0.5 + exDx(outerBolts);
      const on = state.layers.flow ? P(344, 350) * (1 - ex) : 0;
      for (const f of [tubeFlow, shellFlow]) { f.mat.opacity = on * 0.8; f.points.visible = on > 0.01; }
      last = theta;
      // in service the fluids keep moving on wall-clock time, playing or paused (slow motion slows them too)
      const sl = window.__sheet?.state.slow ?? 1, fdt = on > 0.01 ? dt / Math.max(1, sl / 2) : 0;
      flowTime += fdt;
      runFlows(flowTime, on);
      if (on > 0.01) { tubeFlow.advance(fdt * 0.09); shellFlow.advance(fdt * 0.07); }
      legend.classList.toggle('on', on > 0.5);
    }

    // ---------- callouts: one numbering (the drawing's names), three label sets ----------
    const tmp = new THREE.Vector3();
    const hide = (v) => { camera.getWorldDirection(tmp); return v.copy(camera.position).addScaledVector(tmp, -1); };
    const mode = () => (ex > 0.5 ? 'x' : secOn ? 's' : 'p');
    const SETS = {
      p: [1, 2, 3, 14, 20, 21, 22, 23, 24, 25],
      s: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 26, 27, 28],
      x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 26, 27, 28],
    };
    const on = (o, x, y, z = 0) => (v) => o.localToWorld(v.set(x, y, z));
    const C_ = (n, name, a, f, alt) => ({ n, name, at: (v) => {
      const m = mode();
      if (state.phi[0] < a + 4 || !SETS[m].includes(n)) return hide(v);
      return (m === 'p' && alt ? alt : f)(v);
    } });
    // what each balloon points at, for the hover highlight and the click-to-inspect view
    const PARTS = {
      1: [lock], 2: [outerBolts], 3: [innerBolts], 4: [pushRods], 26: [outerRods], 27: [cbox, cbBolts], 28: [sGasket], 5: [cover], 6: [outerComp], 7: [innerComp], 8: [diaphragm],
      9: [dGasket], 10: [backing], 11: [pbox], 12: [pGasket], 13: sleeveParts.slice(5), 14: tubeNozzles, 15: segs, 16: [srBolts],
      17: sleeveParts.slice(0, 1), 18: sleeveParts.slice(1, 5), 19: [tsGasket], 20: [ts], 21: chanGlass, 22: shellGlass,
      23: shellNozzles, 24: uGroups, 25: baffles,
    };
    const withParts = (list) => list.map((c) => ({ ...c, parts: PARTS[c.n] }));
    return {
      root,
      pose,
      setLayer(key, isOn) { if (key === 'shell') glassBits.forEach((o) => { o.visible = isOn; }); },
      callouts: withParts([
        C_(1, 'Threaded ring', 262, on(lockCap, X_MOUTH + 0.12, 0.6), on(lock, X_MOUTH - 0.02, 0.55, 0.4)),
        C_(2, 'Outer push bolts', 322, on(outerBolts, HEAD0 + 0.02, R_OUTER), on(outerBolts, HEAD0, -R_OUTER * 0.81, R_OUTER * 0.59)),
        C_(3, 'Inner push bolts', 308, on(innerBolts, HEAD0 + 0.02, -R_INNER), on(innerBolts, HEAD0, R_INNER * 0.5, R_INNER * 0.866)),
        C_(4, 'Inner push rods', 302, on(pushRods, -1.42, R_INNER)),
        C_(5, 'Channel cover', 262, on(cover, -1.4, -0.2)),
        C_(6, 'Outer compression ring', 256, on(outerComp, -1.195, 0.63)),
        C_(7, 'Inner compression ring', 251, on(innerComp, -1.195, -R_INNER)),
        C_(8, 'Diaphragm', 245, on(diaphragm, -1.151, 0.15)),
        C_(9, 'Diaphragm gasket', 241, on(dGasket, X_SEAT - 0.008, 0.632)),
        C_(10, 'Diaphragm backing ring', 235, on(backing, -1.115, (BR0 + BR1) / 2)),
        C_(11, 'Partition box cover (D)', 219, on(pbox, (PC0 + PG0) / 2, -0.25)),
        C_(12, 'Partition box gasket', 215, on(pGasket, (PG0 + X_SL0) / 2, -0.53)),
        C_(13, 'Pass partition plate (in sleeve)', 168, on(sleeve, -0.45, 0)),
        C_(14, 'Tube-side nozzle spool, RTJ flange', 110, on(shell, X_NOZ + 0.12 / K, 1.05), on(shell, X_NOZ, 1.12, 0.2)),
        C_(15, 'Split ring', 180, on(segs[0], (GR0 + GR1) / 2, 0.62)),
        C_(16, 'Split ring bolts', 197, on(srBolts, GR0 - 0.02, R_SB)),
        C_(17, 'Compression sleeve flange', 168, on(sleeve, (X_SL0 + X_SL1) / 2, -0.52)),
        C_(18, 'Compression sleeve barrel', 168, on(sleeve, -0.3, 0.557)),
        C_(19, 'Tubesheet gasket', 126, on(tsGasket, -0.006, -0.57)),
        C_(20, 'Tubesheet', 0, on(ts, (TS0 + TS1) / 2, -0.25), on(ts, TS1, 0.55, 0.15)),
        C_(21, 'Forged channel belt', 110, on(shell, -0.9, 0.86), on(shell, -0.9, 0.62, 0.66)),
        C_(22, 'Shell (E), welded head', 110, on(shell, 2.4, 0.45, 0.35)),
        C_(23, 'Shell-side nozzle neck, RTJ flange', 110, on(shell, 4.25, 0.98, 0.12)),
        C_(24, 'U-tubes', 64, on(uGroups[0], XB + 0.08, 0.04, 0.05)),
        C_(25, 'Baffles', 24, on(baffles[0], 0, -0.32, 0.38)),
        C_(26, 'Outer push rods', 302, on(outerRods, -1.42, -R_OUTER)),
        C_(27, 'Internal channel box', 168, on(cbox, X_NOZ - R_BORE / K - 0.04, -(R_SL_IN - 0.02))),
        C_(28, 'Sleeve gasket', 168, on(sGasket, X_NOZ + R_BORE / K + 0.04, R_SL_IN - 0.003)),
      ]),
      readouts: [
        { label: 'Step', value: ({ phi }) => `${stepOf(phi) + 1} of ${S.length}` },
        { label: 'Now', value: ({ phi }) => S[stepOf(phi)].n },
        { label: 'Threaded ring', value: ({ phi }) => { const p = screwP(phi); return phi < 262 ? 'out' : phi < 274 ? 'lining up' : p >= 0.999 ? { text: 'home', cls: 'on' } : `${(p * LOCK_TURNS).toFixed(1)} of ${LOCK_TURNS} turns`; } },
        { label: 'Seals', value: ({ phi }) => (phi >= 340 ? { text: '4 of 4 seated', cls: 'on' } : phi >= 320 ? '3 of 4 seated' : phi >= 215 ? '2 of 4 seated' : phi >= 205 ? '1 of 4 (tubesheet)' : 'loose') },
      ],
    };
  },
};
