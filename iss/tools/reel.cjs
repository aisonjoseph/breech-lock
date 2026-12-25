/* Renders the vertical Instagram reels from the page's own model, frame by frame.
   node tools/reel.cjs <assembly|trip|orbit> still 0 3 8 ...   (seconds → /tmp/reel/<name>/still_*.jpg)
   node tools/reel.cjs <assembly|trip|orbit> part <i> <n>      (one of n slices → /tmp/reel/<name>/f_*.jpg) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [film, mode, ...a] = process.argv.slice(2), root = path.join(__dirname, '..'), out = '/tmp/reel/' + film, mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png' }; fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'text/plain' }); r.end(b); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message)); await p.addInitScript(() => { window.ISS_FILM = 1; }); await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction(() => window.ISS); await p.waitForLoadState('networkidle'); await p.addStyleTag({ content: '.stage{inset:0!important} header,.side,.dock{display:none!important}' });
  const total = await p.evaluate(async (film) => {
    await Promise.all(['600 150px "Barlow Semi Condensed"', '600 70px "Barlow Semi Condensed"', '500 40px Barlow', '600 40px Barlow'].map((f) => document.fonts.load(f)));
    const { S, st, cam, camera, renderer, EVENTS: E, TOTAL, orbit, trip } = ISS, { TRIP } = await import('/js/trip.js'), { ORBIT } = await import('/js/orbit.js'), { FACTS } = await import('/js/facts.js'), { ARM, EL } = await import('/js/data.js'), THREE = await import('three');
    const FPS = 30, W = 1080, H = 1920; renderer.shadowMap.enabled = true; ISS.resize(); camera.setViewOffset(540, 960, 0, -84, 540, 960); S.fresh = false; S.rate = 1.7;
    const D = '"Barlow Semi Condensed", sans-serif', B = 'Barlow, sans-serif', MARK = '#ff7a54', SOFT = '#c9d6e6';
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), v = new THREE.Vector3(), an = new THREE.Vector3();
    const text = (s, y, size, col = '#fff', al = 1, face = D) => { x.globalAlpha = al; const w = face === D ? 600 : 500; x.font = `${w} ${size}px ${face}`; const m = x.measureText(s).width; if (m > 936) x.font = `${w} ${Math.floor(size * 936 / m)}px ${face}`; x.fillStyle = col; x.fillText(s, 72, y); x.globalAlpha = 1; };
    const wrap = (s, y, size, col = SOFT, al = 1) => { x.font = `500 ${size}px ${B}`; let line = ''; for (const w of s.split(' ')) { if (x.measureText(line + w).width > 936) { text(line.trim(), y, size, col, al, B); y += size * 1.3; line = ''; } line += w + ' '; } text(line.trim(), y, size, col, al, B); return y; };
    const bar = (k, y) => { x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(72, y, 936, 10); x.fillStyle = '#ff6b42'; x.fillRect(72, y, 936 * Math.min(1, k), 10); };
    /* name tags drawn over the picture: [text, point, colour] */
    const tags = (list, top) => { const put = []; for (const [s, q, col, ly] of list) {
      v.copy(q).project(camera); if (v.z > 1) continue; const X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * H; if (X < 20 || X > W - 20 || Y < top || Y > H - 260) continue;
      x.font = `600 36px ${B}`; const w = x.measureText(s).width + 32, h = 56; let ok = null;
      for (const [dx, dy] of ly !== undefined ? [[(/^At/.test(s) ? -160 : -44) - w, ly - Y]] : [[56, -130], [-56 - w, -130], [56, 80], [-56 - w, 80], [70, -220], [-70 - w, -220], [70, 170], [-70 - w, 170], [-w / 2, -200], [-w / 2, 160]]) { const l = X + dx, t = Y + dy; if (l < 36 || l + w > W - 36 || t < top || t + h > H - 250) continue; if (put.every((r) => l > r[0] + r[2] + 12 || l + w + 12 < r[0] || t > r[1] + h + 10 || t + h + 10 < r[1])) { ok = [l, t, w]; break; } }
      if (!ok) continue; put.push(ok); const f = col || 'rgba(5,8,15,.94)'; x.strokeStyle = col || '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); x.lineTo(Math.max(ok[0], Math.min(ok[0] + w, X)), ok[1] + h / 2); x.stroke(); x.fillStyle = col || '#fff'; x.beginPath(); x.arc(X, Y, 7, 0, 7); x.fill(); x.fillStyle = f; x.beginPath(); x.roundRect(ok[0], ok[1], w, h, 8); x.fill(); x.fillStyle = col ? '#0a0f1a' : '#fff'; x.fillText(s, ok[0] + 16, ok[1] + 40); } };
    const snap = (q) => { cam.c.set(q[0], q[1], q[2]); cam.r = q[3]; cam.az = q[4]; cam.el = q[5]; ISS.place(); };
    const segs = [];

    if (film === 'assembly') {
      const V = { 0: [-17, 0, 0, 11, 40, 16], 1: [-7, -2, 0, 20, 70, 12], 5: [-9, 7, 0, 28, 36, 12], 8: [0, 1, 0, 16, 72, 20], 11: [0, 0, 0, 22, 70, 18], 15: [0, 1, -11, 33, -68, 22], 19: [-1, 3, -16, 42, -66, 28], 20: [5, -3, 2, 20, 140, 4], 22: [6, -2, -4, 22, 216, 3], 23: [0, 1, 14, 44, 66, 28], 27: [-3, -4, -4, 21, 216, 3], 37: [10, 0, 0, 14, 28, 16], 42: [-20, -7, 0, 20, 134, 2], 46: [-1, 2, 0, 46, 68, 34] };
      const T = { 0: 'Zarya goes first', 1: 'Shuttle brings Unity', 5: 'First big solar wings', 8: 'The station gets its own arm', 11: 'The backbone begins', 15: 'One arm hands to the other', 19: 'Old wings move outwards', 20: 'Columbus from Europe', 22: 'Kibo from Japan', 23: 'Backbone complete', 27: 'Tranquility and Cupola', 37: 'Crew Dragon arrives', 42: 'Nauka from Russia', 46: 'Last roll-out arrays' };
      const span = { 0: [.35, .9, 1.3], 1: [.1, .8, 2.6], 5: [.2, .97, 2.6], 8: [.2, .95, 2.6], 11: [.2, .9, 2.2], 15: [.1, .97, 3.6], 19: [.4, .8, 2.8], 20: [.2, .9, 1.8], 22: [.15, .75, 2], 23: [.1, .97, 3.2], 27: [.2, .85, 2.2], 37: [.05, .6, 1.4], 42: [.1, .85, 1.6], 46: [.3, .97, 1.8] };
      const big = [-1, 0, 0, 45, 66, 34], NAT = [['United States', '#4d8dff'], ['Russia', '#f0524a'], ['Italy', '#45c483'], ['Japan', '#f49ac1'], ['Germany', '#ffd84a'], ['Canada', '#ff9d3c']]; for (const [i, q] of Object.entries(V)) E[i].view = q; E[47].view = big;
      const whole = (u, az, r = 45) => { E[47].view = [big[0], big[1], big[2], r, az, big[5]]; S.t = TOTAL; };
      const at = (u) => whole(u, 62 + u * 9, 44);
      segs.push({ d: 2.6, on: () => { at(0); return E[47].view; }, set: at, art: (u, al) => { text('It took 28 years', 370, 128); text('and two robotic arms', 490, 128); text('The International Space Station', 570, 46, SOFT, 1, B); } });
      for (const i of Object.keys(T).map(Number)) { const e = E[i], [s0, s1, d] = span[i]; segs.push({ d, on: () => ([1, 5, 8, 11, 15, 20, 22, 27, 37, 42, 46].includes(i) ? V[i] : null), set: (u) => { S.t = e.t0 + e.dur * (s0 + (s1 - s0) * u); }, art: (u, al) => {
        text(String(e.year), 400, 190); text(T[i], 486, 74, MARK, al); text(e.by, 546, 42, SOFT, al, B); bar(S.t / TOTAL, 580);
        const L = []; for (const k of ['S', 'C']) if (st.busy[k] && !(i === 8 && k === 'C')) L.push([ARM[k].name, st.armAnchor(k, an).clone(), ARM[k].color]); for (const [id] of e.add) if (st.parts[id].visible && EL[id].big !== false && !/^(pma|era)/.test(id)) L.push([EL[id].name, st.anchor(id, an).clone(), '#ff7a54']); if (i === 19) L.push(['P6 solar arrays', st.anchor('p6', an).clone(), '#ff7a54']); tags(L, 640); } }); }
      const dv = [9, -8, 0, 27, 150, -2];
      segs.push({ d: 3.6, on: () => { ISS.setMode('dock'); S.dock = 0; ISS.DOCKS[0].view = dv; return dv; }, set: (u) => { S.k = .56 + .36 * u; }, art: () => { const r = S.real; text('The Shuttle docks', 370, 122); text('37 visits from 1998 to 2011', 446, 48, SOFT, 1, B); text(r < .05 ? 'Docked' : (r < 10 ? r.toFixed(1) : Math.round(r)) + ' m to go', 560, 84, MARK); } });
      segs.push({ d: 3.4, on: () => { ISS.setMode('build'); S.mode = 'countries'; ISS.repaint(); return [...big.slice(0, 4), 62, big[5]]; }, hold: (u) => [...big.slice(0, 4), 62 + u * 12, big[5]], set: () => { S.t = TOTAL; }, art: () => { text('Built in many', 350, 122); text('countries', 468, 122); x.font = `600 44px ${B}`; NAT.forEach(([n, col], i) => { const X = [72, 440, 730][i % 3], Y = 560 + Math.floor(i / 3) * 70; x.fillStyle = col; x.beginPath(); x.arc(X + 16, Y - 15, 16, 0, 7); x.fill(); x.font = `600 44px ${B}`; x.fillStyle = '#fff'; x.fillText(n, X + 46, Y); }); } });
      segs.push({ d: 3.2, on: () => { S.mode = 'build'; ISS.repaint(); whole(0, 74); return E[47].view; }, set: (u) => whole(u, 74 + u * 8), art: () => { text('Home in orbit', 370, 128); text('People have lived here', 456, 50, SOFT, 1, B); text('without a break since November 2000', 520, 50, SOFT, 1, B); } });
    }

    if (film === 'trip') {
      const N = TRIP.length, R = [[.32, .85, 2.6], [.04, .82, 3.8], [.06, .92, 3], [.1, .9, 2.6], [.35, 1, 2.8], [.05, .97, 3.8], [.05, .95, 2.8], [.05, .9, 2.4], [.06, .97, 3.4], [.15, .8, 2.6], [.03, .97, 3.2], [.05, .97, 4.2]];
      const VW = { 0: (u) => [2.6, 60.4, 0, 8, 62, 8], 2: (u) => [2, 0, 0, 34, 62, 14] }; for (const [i, f] of Object.entries(VW)) TRIP[i].view = f;
      const go = (i, u) => { S.k = (i + u) / N; };
      segs.push({ d: 2.6, on: () => { ISS.setMode('trip'); S.cut = true; }, set: (u) => go(0, u * .32), art: () => { text('How astronauts', 340, 122); text('get to space', 455, 122); text('and come home', 570, 122, MARK); } });
      TRIP.forEach((t, i) => segs.push({ d: R[i][2], on: () => { S.cut = i > 0; }, set: (u) => go(i, R[i][0] + (R[i][1] - R[i][0]) * u), art: (u, al) => {
        text(t.when, 330, 44, SOFT, al, B); text(t.title, 440, 112, '#fff', al); const f = { 0: 'Four people strap into Dragon', 1: 'Nine engines, straight up', 2: 'It flies back and lands by itself', 3: 'The nose opens to show the port', 4: 'Dragon steers itself to the port', 5: 'Through the tunnel and into the station', 6: 'Work, repairs and exercise every day', 7: 'Four short burns to move clear', 8: 'Trunk off, heat shield ready', 9: 'About 1,900 °C at the heat shield', 10: 'Two small ones, then four big ones', 11: 'Down in the Pacific off California' }[i];
        text(f, 508, 46, MARK, al, B); bar((i + u) / N, 560); tags(trip.labels().map(([s, q, col]) => [s, q, col]), 640); } }));
    }

    if (film === 'orbit') {
      const pick = [1, 4, 6, 8, 10, 14, 16], n = pick.length; S.speed = .8;
      const go = (i, u) => { S.playing = true; S.k = (i + Math.min(.985, u)) / ORBIT.length; };
      const hi = [0, orbit.R + 2.5, 0, 3.5, 90, 3], wide = (az, el) => [0, 14, 0, 88, az, el]; ORBIT[0].view = wide(24, 14); ORBIT[2].view = wide(20, 24); ORBIT[3].view = wide(8, 12); ORBIT[1].view = ORBIT[4].view = hi;
      const hidden = (q) => { const d = q.clone().sub(camera.position), L = d.length(), b = -camera.position.dot(d.divideScalar(L)); return orbit.top < .5 && camera.position.lengthSq() - b * b < orbit.R ** 2 * .995 && L > b; }, high = (q) => q[1].clone().project(camera).y;
      const kmLab = () => { const L = orbit.labels().filter((l) => !hidden(l[1])).map((l) => ({ text: l[0], l, y: (1 - high(l)) / 2 * H })).sort((l, m) => l.y - m.y); if (orbit.top > .5) ISS.spread(L, 28, 67); tags(L.map((w) => [w.text, w.l[1], w.l[2], w.ly]), 640); };
      segs.push({ d: 2.6, on: () => { ISS.setMode('orbit'); S.cut = true; orbit.a = -1.15; }, set: (u) => go(0, u * .3), art: () => { text('Where is the', 350, 128); text('Space Station?', 475, 128); } });
      segs.push({ d: 4, set: (u) => go(0, .3 + u * .65), art: (u, al) => { text('Low Earth orbit', 370, 118, '#fff', al); text('27,600 km/h', 480, 88, MARK, al); wrap('Once around Earth every 93 minutes, on a path tilted 51.6° to the equator', 546, 42, SOFT, al); kmLab(); } });
      segs.push({ d: 4.6, on: () => { S.cut = true; }, set: (u) => go(1, .1 + u * .85), art: (u, al) => { const e = Math.min(1, u / .45), k = Math.round(418 * (1 - (1 - e) ** 3)); text(`${k} km up`, 400, 170, MARK); wrap('Nearly 40 times higher than an airliner. Drawn to true scale.', 474, 44, SOFT, al); kmLab(); } });
      segs.push({ d: 3.6, on: () => { S.cut = true; orbit.a = -.7; }, set: (u) => go(3, .05 + u * .9), art: (u, al) => { text('16 sunrises a day', 370, 118, '#fff', al); wrap('A sunrise or a sunset about every 45 minutes', 446, 46, SOFT, al); } });
      segs.push({ d: 4, on: () => { S.cut = true; }, set: (u) => go(4, .03 + u * .94), art: (u, al) => { text('Always sinking', 370, 118, '#fff', al); wrap('It drops about 2 km a month. Engines push it back up.', 446, 46, SOFT, al); kmLab(); } });
      pick.forEach((f, j) => { const q = FACTS[f]; segs.push({ d: 2.5, on: () => { if (j === 0) ISS.setMode('facts'); S.playing = false; const w = q.view; return w; }, set: () => { S.k = (f + .5) / FACTS.length; }, hold: (u) => [q.view[0], q.view[1], q.view[2], q.view[3] * (1.02 - .04 * u), q.view[4] - 3 + 6 * u, q.view[5]], art: (u, al) => {
        text(q.big[0], 410, 210, MARK); text(q.big[1], 480, 50, '#fff', 1, B); text(q.title, 570, 72, '#fff', al); bar((j + u) / n, 610); } }); });
    }

    let q = 0, cur = null; segs.forEach((s) => { s.t0 = q; q += s.d; });
    window.sim = (n) => {
      const s = n / FPS, g = segs.findLast((z) => s >= z.t0 - 1e-6), u = Math.min(1, (s - g.t0) / g.d), fresh = g !== cur; let start = null; S.playing = false;
      if (fresh) { cur = g; start = g.on && g.on(); } S.follow = true; g.set(u); ISS.update(1 / FPS); S.playing = false;
      if (g.hold) snap(g.hold(u)); else if (start) snap(start); return { g, u };
    };
    window.shoot = ({ g, u }) => {
      ISS.draw(); x.drawImage(renderer.domElement, 0, 0, W, H); const gr = x.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, 'rgba(5,8,15,.9)'); gr.addColorStop(.66, 'rgba(5,8,15,.66)'); gr.addColorStop(1, 'rgba(5,8,15,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, 860);
      g.art(u, Math.min(1, u * g.d / .18)); return c.toDataURL('image/jpeg', .93);
    };
    return Math.round(q * FPS);
  }, film);
  const save = (n, d) => fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')), stills = mode === 'still' ? a.map((s) => Math.min(total - 1, Math.round(s * 30))) : null, from = mode === 'part' ? Math.floor(total * a[0] / a[1]) : 0, to = mode === 'part' ? Math.floor(total * (+a[0] + 1) / a[1]) : Math.max(...stills) + 1;
  console.log(film, 'frames', total, 'from', from, 'to', to); const t0 = Date.now();
  if (from) await p.evaluate((n) => { for (let i = 0; i < n; i++) window.sim(i); }, from);
  for (let i = from; i < to; i++) { if (stills && !stills.includes(i)) { await p.evaluate((n) => { window.sim(n); }, i); continue; } save((stills ? 'still_' : 'f_') + String(i).padStart(4, '0'), await p.evaluate((n) => window.shoot(window.sim(n)), i)); }
  console.log('seconds', (Date.now() - t0) / 1000); await b.close(); srv.close();
})();
