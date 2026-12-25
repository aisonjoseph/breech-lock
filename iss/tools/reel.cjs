/* Renders the vertical Instagram reel from the page's own model, frame by frame.
   node tools/reel.cjs still 0 3 8 ...      (seconds → /tmp/reel/still_*.jpg)
   node tools/reel.cjs part <i> <n>         (one of n slices → /tmp/reel/f_*.jpg) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = '/tmp/reel', mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' }; fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'text/plain' }); r.end(b); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message)); await p.addInitScript(() => { window.ISS_FILM = 1; }); await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction(() => window.ISS); await p.addStyleTag({ content: '.stage{inset:0!important} header,.side,.dock{display:none!important}' });
  const total = await p.evaluate(async () => {
    await Promise.all(['600 150px "Barlow Semi Condensed"', '600 70px "Barlow Semi Condensed"', '500 40px Barlow', '600 40px Barlow'].map((f) => document.fonts.load(f)));
    const { S, st, cam, camera, renderer, EVENTS: E, TOTAL } = ISS, FPS = 30; renderer.shadowMap.enabled = true; ISS.resize(); camera.setViewOffset(540, 960, 0, -72, 540, 960); S.fresh = false; S.rate = 1.7;
    const V = { 0: [-17, 0, 0, 11, 40, 16], 1: [-9, -5, 0, 19, 46, 12], 2: [-20, 0, 0, 15, 60, 18], 5: [-9, 7, 0, 26, 28, 10], 6: [-4, 0, 0, 25, 34, 14], 11: [1, 0, 0, 24, 30, 20], 15: [-1, 2, -14, 34, -66, 26], 19: [-1, 3, -18, 40, -66, 30], 20: [5, -3, 2, 22, 30, 16], 22: [5, -2, -5, 22, 14, 18], 23: [-1, 2, 6, 44, 68, 32], 27: [-4, -4, -4, 21, 202, 3], 37: [10, 0, 0, 14, 28, 16], 42: [-20, -7, 0, 20, 134, 2], 46: [-1, 2, 0, 44, 68, 34] };
    const T = { 0: 'Zarya goes first', 1: 'Shuttle brings Unity', 2: 'Zvezda: a place to live', 5: 'First big solar wings', 6: 'Destiny laboratory', 11: 'The backbone begins', 15: 'More solar wings', 19: 'Old wings move outwards', 20: 'Columbus from Europe', 22: 'Kibo from Japan', 23: 'Backbone complete', 27: 'Tranquility and Cupola', 37: 'Crew Dragon arrives', 42: 'Nauka from Russia', 46: 'Last roll-out arrays' };
    const span = { 0: [.35, .9, 1.3], 1: [.02, .6, 1.8], 2: [.2, .85, 1.3], 19: [.36, .9, 2], 27: [.3, .86, 1.7], 42: [.1, .85, 1.7], 5: [.35, .97, 1.6], 15: [.35, .97, 1.6], 23: [.35, .97, 1.6], 46: [.35, .97, 1.7], 37: [.05, .6, 1.4] };
    const big = [-1, 0, 0, 45, 66, 34]; for (const [i, v] of Object.entries(V)) E[i].view = v; E[47].view = big;
    const segs = [{ k: 'open', d: 2.6 }]; E.forEach((e, i) => { if (i === 47) return; if (T[i]) { const s = span[i] || [.36, .84, 1.35]; segs.push({ k: 'ev', i, a: e.t0 + e.dur * s[0], b: e.t0 + e.dur * s[1], d: s[2] }); } });
    segs.push({ k: 'dock', d: 4 }, { k: 'land', d: 4 }, { k: 'end', d: 3.2 }); let q = 0; segs.forEach((s) => { s.t0 = q; q += s.d; });
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'); let cur = null;
    const text = (s, y, font, col = '#fff', a = 1) => { x.globalAlpha = a; x.font = font; x.fillStyle = col; x.fillText(s, 72, y); x.globalAlpha = 1; };
    const NAT = [['US', 'United States', '#4d8dff'], ['RU', 'Russia', '#f0524a'], ['IT', 'Italy', '#45c483'], ['JP', 'Japan', '#f49ac1'], ['DE', 'Germany', '#ffd84a'], ['CA', 'Canada', '#ff9d3c']];
    window.sim = (n) => {
      const s = n / FPS, g = segs.findLast((z) => s >= z.t0 - 1e-6), u = Math.min(1, (s - g.t0) / g.d), fresh = g !== cur; 
      if (fresh) { cur = g; if (g.k === 'dock') { ISS.setMode('dock'); S.dock = 0; ISS.DOCKS[0].view = [9, -8, 0, 27, 150, -2]; } if (g.k === 'land') { ISS.setMode('build'); S.mode = 'countries'; ISS.repaint(); } if (g.k === 'end') { S.mode = 'build'; ISS.repaint(); } }
      S.playing = false; S.follow = true;
      if (g.k === 'ev') S.t = g.a + (g.b - g.a) * u; else if (g.k === 'dock') S.k = .56 + .36 * u; else S.t = TOTAL;
      if (g.k !== 'ev' && g.k !== 'dock') { E[47].view = [...big]; E[47].view[4] = 62 + (g.k === 'open' ? u * 9 : g.k === 'land' ? u * 12 : 12 + u * 8); if (g.k === 'open') E[47].view[3] = 44; }
      const m = S.mode; if (m === 'countries') { S.mode = 'countries'; } ISS.update(1 / FPS);
      if (m === 'countries') { const v = E[47].view; cam.c.set(v[0], v[1], v[2]); cam.r = v[3]; cam.az = v[4]; cam.el = v[5]; ISS.place(); } else if (fresh && (g.k === 'open' || g.k === 'dock' || g.k === 'end')) { const v = g.k === 'dock' ? ISS.DOCKS[0].view : E[47].view; cam.c.set(v[0], v[1], v[2]); cam.r = v[3]; cam.az = v[4]; cam.el = v[5]; ISS.place(); }
      return { g, u };
    };
    window.shoot = ({ g, u }) => {
      ISS.draw(); x.drawImage(renderer.domElement, 0, 0, 1080, 1920); const gr = x.createLinearGradient(0, 0, 0, 820); gr.addColorStop(0, 'rgba(5,8,15,.86)'); gr.addColorStop(.65, 'rgba(5,8,15,.5)'); gr.addColorStop(1, 'rgba(5,8,15,0)'); x.fillStyle = gr; x.fillRect(0, 0, 1080, 820);
      const D = '"Barlow Semi Condensed", sans-serif', B = 'Barlow, sans-serif', a = Math.min(1, u * g.d / .18);
      if (g.k === 'open') { text('It took 28 years', 370, `600 128px ${D}`); text('to build this', 500, `600 128px ${D}`); text('The International Space Station', 580, `500 46px ${B}`, '#c9d6e6'); }
      if (g.k === 'ev') { const e = E[g.i]; text(String(e.year), 420, `600 210px ${D}`); text(T[g.i], 512, `600 74px ${D}`, '#ff7a54', a); text(e.by, 574, `500 42px ${B}`, '#c9d6e6', a); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(72, 612, 936, 10); x.fillStyle = '#ff6b42'; x.fillRect(72, 612, 936 * Math.min(1, (S.t) / TOTAL), 10); }
      if (g.k === 'dock') { text('The Shuttle docks', 370, `600 122px ${D}`); text('37 visits from 1998 to 2011', 446, `500 48px ${B}`, '#c9d6e6'); const r = S.real; text(r < .05 ? 'Docked' : (r < 10 ? r.toFixed(1) : Math.round(r)) + ' m to go', 560, `600 84px ${D}`, '#ff7a54'); }
      if (g.k === 'land') { text('Built in many', 350, `600 122px ${D}`); text('countries', 468, `600 122px ${D}`); x.font = `600 44px ${B}`; NAT.forEach(([, n, col], i) => { const X = [72, 440, 730][i % 3], Y = 560 + Math.floor(i / 3) * 70; x.fillStyle = col; x.beginPath(); x.arc(X + 16, Y - 15, 16, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillText(n, X + 46, Y); }); }
      if (g.k === 'end') { text('Home in orbit', 370, `600 128px ${D}`); text('People have lived here', 456, `500 50px ${B}`, '#c9d6e6'); text('without a break since November 2000', 520, `500 50px ${B}`, '#c9d6e6'); }
      return c.toDataURL('image/jpeg', .93);
    };
    return Math.round(q * FPS);
  });
  const [mode, ...a] = process.argv.slice(2), save = (n, d) => fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  const stills = mode === 'still' ? a.map((s) => Math.min(total - 1, Math.round(s * 30))) : null, from = mode === 'part' ? Math.floor(total * a[0] / a[1]) : 0, to = mode === 'part' ? Math.floor(total * (+a[0] + 1) / a[1]) : Math.max(...stills) + 1;
  console.log('frames', total, 'from', from, 'to', to); const t0 = Date.now();
  if (from) await p.evaluate((n) => { for (let i = 0; i < n; i++) window.sim(i); }, from);
  for (let i = from; i < to; i++) { const want = !stills || stills.includes(i), d = await p.evaluate(([n, w]) => { const r = window.sim(n); return w ? window.shoot(r) : null; }, [i, want]); if (d) save(stills ? 'still_' + String(i).padStart(4, '0') : 'f_' + String(i).padStart(4, '0'), d); }
  console.log('seconds', (Date.now() - t0) / 1000); await b.close(); srv.close();
})();
