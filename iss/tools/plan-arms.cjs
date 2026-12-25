/* Works out where Canadarm2 stands, where each arm grips a part and which way the elbow bends, so that the arms
   stay within reach and out of the modules. Writes js/arms.js. Run after changing data.js or the paths in station.js:
   NODE_PATH=$(npm root -g) node tools/plan-arms.cjs */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'text/plain' }); r.end(b); }); }).listen(0);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.route('**/main.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' })); await p.goto('http://localhost:' + srv.address().port + '/');
  const { plan, log } = await p.evaluate(async () => {
    const T = await import('three'), D = await import('/js/data.js'), S = await import('/js/station.js'); const V = (a) => new T.Vector3(...a), log = [], plan = {}, HOME = D.POSE.mbs.p[2];
    const settled = (i) => { const o = {}; for (const e of D.EVENTS) { if (e.i > i) break; for (const [a, q] of e.add) o[a] = q; for (const m of e.move) o[m[0]] = m[2]; if (e.drop) delete o[e.drop[0]]; } return o; };
    const cap = (pose, id) => { const P = S.POSES[pose], r = S.RADIUS[id] || 2.1; return { a: P.p.clone().addScaledVector(P.d, .3), b: P.p.clone().addScaledVector(P.d, Math.max(.4, (S.LEN[id] || 1.4) - .3)), r, id }; };
    const SKIP = /^(irosa|arm|mbs|dextre|era)/, ab = new T.Vector3(), ap = new T.Vector3();
    const inside = (q, c) => { ab.subVectors(c.b, c.a); ap.subVectors(q, c.a); const t = Math.min(1, Math.max(0, ap.dot(ab) / ab.lengthSq())); return c.r - ap.addScaledVector(ab, -t).length(); };
    const elbow = (s, e, bend, L) => { const d = e.clone().sub(s), n = d.length(), dir = d.normalize(), h = Math.sqrt(Math.max(0, L * L - n * n / 4)), up = bend.clone().addScaledVector(dir, -bend.dot(dir)); return { k: s.clone().addScaledVector(dir, n / 2).addScaledVector(up.clone().normalize(), h), flat: up.length() }; };
    const BENDS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, .7, .7], [0, .7, -.7], [0, -.7, .7], [0, -.7, -.7], [.7, .7, 0], [.7, -.7, 0], [-.7, .7, 0], [.7, 0, .7], [.7, 0, -.7]].map(V), GR = []; for (const y of [.5, .22, .78, .05]) for (let a = 0; a < 8; a++) GR.push([a * Math.PI / 4, y]);
    const pt = new T.Vector3();
    for (const e of D.EVENTS) {
      if (!e.arm) continue; const cs = S.carries(e), before = settled(e.i - 1), P = e.at && S.PORTS[e.at], shut = e.craft === 'shuttle', hull = shut ? [{ a: P.p.clone().addScaledVector(P.d, 4.6).addScaledVector(P.u, 7), b: P.p.clone().addScaledVector(P.d, 4.6).addScaledVector(P.u, -20), r: 2.1, id: 'ship' }, { a: P.p.clone().addScaledVector(P.d, 3.5).addScaledVector(P.u, 8), b: P.p.clone().addScaledVector(P.d, 3.5).addScaledVector(P.u, 4.6), r: 2.4, id: 'cabin' }] : e.craft ? [{ a: P.p.clone().addScaledVector(P.d, .5), b: P.p.clone().addScaledVector(P.d, 6), r: 1.8, id: 'ship' }] : [];
      const out = plan[e.i] = {}; const rail = [e.i > 13 || before.s1 ? (before.s34 ? 26 : 18) : 5, before.p1 ? (before.p34 ? -26 : -18) : -5];
      /* obstacles as each lift begins, and the best few paths for the part itself */
      const state = { ...before }, lifts = cs.filter((c) => c.id !== 'arm').map((c) => {
        delete state[c.id]; const obs = Object.entries(state).filter(([id]) => !SKIP.test(id)).map(([id, q]) => cap(q, id)).concat(hull); state[c.id] = c.to || c.m[2]; const L = S.LEN[c.id] || 1.4, r = S.RADIUS[c.id] || 2.1, host = /^irosa/.test(c.id);
        const opts = []; for (const lat of c.m ? [0] : [12, 9, 6, 3, 0, -5]) for (const up of c.m ? [0] : [7, 10, 5]) for (const o of [10, 7, 5, 14, 3]) {
          const q = { lat, up, out: o }, tr = []; let bad = 0; for (let k = 0; k <= 20; k++) { const w = S.travel(e, c, k / 20, q); tr.push(w); if (k > 3 && k < 18) for (const y of host ? [9] : [.4, L / 2, L - .4]) { pt.set(0, y, 0).applyQuaternion(w.q).add(w.p); for (const c2 of obs) bad += Math.max(0, inside(pt, c2) + (host ? .4 : r) * .8 - (c2.id === 'ship' ? 1.5 : 0)); } }
          opts.push({ q, bad: bad + Math.abs(lat - 9) * .02 + Math.abs(o - 9) * .02 });
        }
        opts.sort((x, y) => x.bad - y.bad); return { c, obs, r, L, paths: opts.slice(0, c.id === 'p6' ? 5 : 9) };
      });
      const feet = []; if (e.arm.by.includes('Canadarm2')) { if (e.i >= 12) for (const za of [-26, -18, -12, -6, HOME, 5, 11, 18, 26]) for (const zb of [-26, -18, -12, -6, HOME, 5, 11, 18, 26]) if ([za, zb].every((z) => z <= rail[0] && z >= rail[1]) && (e.i > 12 || (za === HOME && zb === HOME))) feet.push({ n: 'cart', za, zb }); for (const n of ['front', 'frontPort', 'top', 'back', 'node']) if (n !== 'node' || before.harmony === 'harmony') feet.push({ n }); }
      const score = (l, h, path, base, bn, L, other) => {         // best grip for one hold
        let best = { cost: 1e9 }; const N = 6, us = Array.from({ length: N + 1 }, (_, k) => h.a + (h.b - h.a) * k / N), pose = us.map((u) => S.travel(e, l.c, S.stage(l.c, u, path), path)), sh = us.map((u, k) => { const f = base(k / N); return f.b.clone().addScaledVector(bn, 1); });
        for (const g of GR) {
          const G = S.grip(l.c.id, g); let far = 0, pen = 0, last = N; const E = pose.map((w) => { const n = G.n.clone().applyQuaternion(w.q); return { n, e: G.p.clone().applyQuaternion(w.q).add(w.p).add(n) }; });
          if (!l.c.m && h.a === l.c.a) { const f = E[0].n.dot(shut ? P.d.clone().negate() : P.d); if (f < .3) pen += shut ? 6 : 1.5; }
          if (other) { let da = Math.abs(other[0] - g[0]); da = Math.min(da, 2 * Math.PI - da); if (da < .8 && Math.abs(other[1] - g[1]) < .4) pen += 20; }
          for (let k = 0; k <= N; k++) { const x = E[k].e.distanceTo(sh[k]) - 2 * L + .15; if (x > 0) { if (/^irosa/.test(l.c.id) && k > 3) { last = Math.min(last, k - 1); break; } far += x; } }
          if (far > 0) pen += 8 + far * 4; if (last < N) pen += (N - last) * .3; if (pen >= best.cost) continue;
          for (const bd of BENDS) { let c = pen; for (let k = 0; k <= last && c < best.cost; k++) { const { k: K, flat } = elbow(sh[k], E[k].e, bd, L); if (flat < .35) c += 1.5; for (let s = 0; s < 10; s++) { if (s < 5) pt.lerpVectors(sh[k], K, (s + .6) / 5); else pt.lerpVectors(K, E[k].e, (s - 4.6) / 5); for (const o of l.obs) { if (o.id === l.c.id) continue; const i = inside(pt, o) + .25; if (i > 0) c += i * (o.id === 'ship' && s > 6 ? .4 : 1); } const w = pose[k]; if (!/^irosa/.test(l.c.id)) { const me = { a: w.p, b: pt2.set(0, l.L, 0).applyQuaternion(w.q).add(w.p), r: l.r }; const i = inside(pt, me); if (i > 0) c += i; } } } if (c < best.cost) best = { cost: c, g: [+g[0].toFixed(3), g[1], bd.toArray(), last < N ? +(last / N).toFixed(2) : 0] }; }
        }
        return best;
      };
      const pt2 = new T.Vector3(), sb = shut && (() => { const q = P.q, b0 = S.SHIP_ARM.b.clone().applyQuaternion(q).add(P.p), n = S.SHIP_ARM.n.clone().applyQuaternion(q); return { f: () => ({ b: b0 }), n }; })();
      const use = {}; let bestAll = null; const names = feet.length ? (e.grab ? ['front', 'node'].filter((n) => feet.some((f) => f.n === n)) : [...new Set(feet.map((f) => f.n))]) : [null];
      for (const name of names) {
        let total = 0; const res = {};
        for (const l of lifts) { let b1 = { cost: 1e9 }; for (const pa0 of l.paths) for (const cut of ({ 1: [null], 2: [[.5], [.35], [.2]], 3: [[.33, .66], [.22, .42], [.15, .3]] })[l.c.seq.length]) { const pa = { bad: pa0.bad, q: cut ? { ...pa0.q, cut } : pa0.q }; let cost = pa.bad * 1.5, gs = [], zs = []; for (const h of S.holds(l.c, pa.q)) {
          let r; if (h.arm === 'S') r = score(l, h, pa.q, sb.f, sb.n, 7.2, gs[gs.length - 1]); else { r = { cost: 1e9 }; for (const f of feet.filter((x) => x.n === name)) { const F = S.FEET[name], bn = V(F.n).normalize(), base = (k) => ({ b: V(F.b).add(new T.Vector3(0, 0, name === 'cart' ? f.za + (f.zb - f.za) * k * k * (3 - 2 * k) - HOME : 0)) }); if (l.c.id !== 'p6' && !/C.*C/.test(l.c.seq) && Math.abs(f.za - f.zb) > 24) continue; const q = score(l, h, pa.q, base, bn, 7.3, gs[gs.length - 1]); q.cost += name === 'cart' ? Math.abs(f.za - HOME) * .01 + Math.abs(f.zb - f.za) * .01 : 0; if (q.cost < r.cost) r = { ...q, z: name === 'cart' ? [[h.a, f.za], [h.b, f.zb]] : [] }; } }
          cost += r.cost; gs.push(r.g); zs.push(...(r.z || [])); if (cost > b1.cost) break; } if (cost < b1.cost && gs.length === l.c.seq.length) b1 = { cost, v: { ...pa.q, g: gs }, z: zs, bad: pa.bad }; } total += b1.cost; res[l.c.key] = b1; }
        if (total > 20) log.push('   ' + e.i + ' ' + name + ' ' + Object.entries(res).map(([k, r]) => k + ':' + r.cost.toFixed(0)).join(' ')); if (!bestAll || total < bestAll.total - 1.5) bestAll = { total, res, name };
      }
      for (const [k, v] of Object.entries(bestAll.res)) out[k] = v.v; if (bestAll.name) out.foot = bestAll.name; const z = Object.values(bestAll.res).flatMap((r) => r.z || []).sort((x, y) => x[0] - y[0]); if (z.length && z.some((q) => q[1] !== HOME)) { const l = z[z.length - 1][0]; out.cart = [[Math.max(0, z[0][0] - .3), HOME], ...z, [Math.min(.97, l + .24), HOME]].map(([a, c]) => [+a.toFixed(3), c]); }
      out.end = Math.max(e.grab ? .92 : 0, ...cs.filter((c) => c.seq.includes('C')).map((c) => c.b + .1)); log.push(`${e.i} ${bestAll.name} ${bestAll.total.toFixed(1)}  ` + Object.entries(bestAll.res).map(([k, r]) => `${k}:${r.cost.toFixed(1)}/${r.bad.toFixed(1)}`).join(' '));
    }
    /* walks between steps */
    const link = (a, b) => V(S.FEET[a].b).distanceTo(V(S.FEET[b].b)) < 15; let foot = 'top';
    for (const e of D.EVENTS) { if (e.i < 8) continue; const p = plan[e.i] ||= {}, next = D.EVENTS.slice(e.i + 1).find((x) => plan[x.i] && plan[x.i].foot); p.foot ||= foot; foot = p.foot; const to = e.i + 1 >= 47 || !next ? 'cart' : e.i < 11 && plan[next.i].foot === 'cart' ? foot : plan[next.i].foot; if (to !== foot && (!next || next.i === e.i + 1 || !D.EVENTS[e.i + 1].arm)) { const s = Math.min(.9, Math.max(.6, p.end || .5)); p.walk = { a: +s.toFixed(2), via: link(foot, to) ? [to] : ['front', to] }; foot = to; } delete p.end; }
    for (const p of Object.values(plan)) delete p.end;
    plan[1] = { touch: [{ a: .32, b: .62, id: 'zarya', t: [-13.4, 0, -2.05], m: [0, 0, -1], e: [.2, 0, -1] }] };
    plan[8] = { ...plan[8], foot: 'top', walk: { a: .9, via: ['front'] }, touch: [{ a: .3, b: .46, id: 'arm', t: [2.9, 2.6, .6], m: [.4, 1, -.4], e: [0, 1, 0] }, { a: .66, b: .78, id: 'arm', t: [6.5, 8.6, -.6], m: [1, 0, -.5], e: [.3, 0, -1] }], shake: { a: .66, b: .78, t: [6.5, 8.6, -.6], m: [-1, 0, .5], e: [-1, .4, .4] } };
    return { plan, log };
  });
  console.log(log.join('\n')); fs.writeFileSync(path.join(root, 'js/arms.js'), '/* Written by tools/plan-arms.cjs. For each step: where Canadarm2 stands (foot), how the cart rides (cart), where it walks next,\n   and for each lift the bend of the path and the grips [angle, height, elbow direction, released early]. */\nexport const PLAN = {\n' + Object.entries(plan).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
  await b.close(); srv.close();
})();
