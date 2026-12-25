import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ARM, noArm, EL, EVENTS, COUNTRY, YEARS, QUIET, DOCKS, CRAFT, SOURCES, TOTAL } from './data.js';
import { Station, ease } from './station.js';
import { buildEarth } from './earth.js';
import { materials } from './craft.js';
import { buildOrbit, ORBIT, ORBIT_T } from './orbit.js';
import { buildTrip, TRIP, TRIP_T } from './trip.js';
import { FACTS } from './facts.js';

const $ = (s) => document.querySelector(s), app = $('#app'), side = $('#side'), track = $('#track'), canvas = $('#gl');
const D = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth < 900;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!window.ISS_FILM });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 1, 2400);
function skyLight(r) {      // reflections: black sky, a bright sun patch, the blue-white Earth underneath
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 d; void main(){ vec3 n = normalize(d); vec3 c = mix(vec3(.20,.24,.30), vec3(.30,.50,.85), smoothstep(-.18,-.42,n.y)); c += vec3(.35,.38,.42) * smoothstep(-.5,-1.,n.y); c += vec3(9.,8.6,8.) * smoothstep(.95,.985,dot(n, normalize(vec3(.4,.8,.45)))); c += vec3(1.1) * smoothstep(.75,1.,dot(n, normalize(vec3(-.6,.4,.7)))); gl_FragColor = vec4(c, 1.); }' })));
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
scene.environment = skyLight(renderer); scene.environmentIntensity = .8;
const sun = new THREE.DirectionalLight('#fff6e8', 3.1); sun.position.set(40, 80, 45); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone() ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 220 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12;
scene.add(sun, sun.target, new THREE.HemisphereLight('#7f93ad', '#5b8fd6', .55));
const earth = buildEarth(renderer, phone() ? 1024 : 2048); const sky = new THREE.Scene(); sky.add(earth.group, earth.stars); renderer.autoClear = false;
const st = new Station(renderer); scene.add(st.group);

const controls = new OrbitControls(camera, canvas); Object.assign(controls, { enableDamping: true, dampingFactor: .08, minDistance: 12, maxDistance: 330, zoomSpeed: .8 });
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

const orbit = buildOrbit(renderer, earth.stars), trip = buildTrip(scene.environment); scene.add(trip.space, trip.rooms);

/* ---------- state ---------- */
const S = { mode: 'build', t: TOTAL, playing: false, speed: 1, year: 2026, by: 'built', only: null, dock: 0, k: 0, labels: false, follow: true, tween: null, hover: null, fresh: true };
const cam = { c: new THREE.Vector3(-6, 0, 0), r: 62, az: 36, el: 22 };
const evAt = (t) => { let e = EVENTS[0]; for (const x of EVENTS) if (t >= x.t0) e = x; return e; };
const born = Object.fromEntries(EVENTS.flatMap((e) => e.add.map(([id]) => [id, e])));
const byYear = Object.fromEntries(YEARS.map((y) => [y, EVENTS.filter((e) => e.year === y)]));
const partsIn = (y) => byYear[y].flatMap((e) => e.add.map((a) => a[0]));
const endOf = (y) => { const l = EVENTS.filter((e) => e.year <= y).pop(); return l.t0 + l.dur - .002; };
const swatch = (c) => `<i class="sw" style="--c:${COUNTRY[c].color}"></i>`;
const present = (t) => Object.keys(EL).filter((id) => born[id].t0 <= t && !(id === 'pirs' && t > EVENTS[42].t0 + 1));
const DOCK_T = 17;
/* views that are a short list of chapters: the bar below runs from 0 to 1 through them */
const REEL = { dock: { T: DOCK_T, list: () => DOCKS[S.dock].steps.map((q) => q[0]) }, orbit: { T: ORBIT_T, list: () => ORBIT.map((q) => q.name) }, trip: { T: TRIP_T, list: () => TRIP.map((q) => q.name) }, facts: { T: FACTS.length * 7, list: () => FACTS.map((q, i) => (i && q.group === FACTS[i - 1].group ? '' : q.group)) } };
const reel = () => REEL[S.mode], chapter = () => Math.min(reel().list().length - 1, Math.floor(S.k * reel().list().length + 1e-6));

/* ---------- colours for each view ---------- */
const PALE = '#c9d3de';
function repaint() {
  st.paint((id, craft) => {
    let l = null;
    if (S.mode === 'countries') { const c = id ? EL[id][S.by] : CRAFT[craft].built; l = { color: COUNTRY[c].color }; if (S.only && c !== S.only) l = { color: PALE, ghost: true }; }
    if (S.mode === 'years') l = id && born[id].year === S.year ? { color: '#ff6b42' } : { color: id ? PALE : '#7f8c9b' };
    if (S.mode === 'facts' && id && FACTS[chapter()].glow.includes(id)) l = { color: '#ff6b42' };
    if (id && id === S.hover) l = { color: S.mode === 'countries' || S.mode === 'years' ? '#ffffff' : '#ff6b42' };
    return l;
  });
}

/* ---------- panel ---------- */
const partRow = (id) => `<li><button data-part="${id}"><b>${EL[id].name}</b><i>${swatch(EL[id].built)}${COUNTRY[EL[id].built].name}</i><span>${[EL[id].size, EL[id].mass].filter(Boolean).join(', ') || 'Tap for details'}</span></button></li>`;
const armNote = (e) => { if (e.today) return ''; const a = e.arm; if (!a) return `<div class="armnote"><h3>Moved by a robotic arm?</h3><p>${noArm(e.i)}.</p></div>`; const ks = ['S', 'C'].filter((k) => a.by.includes(ARM[k].name)); if (a.by.startsWith('Canadarm2')) ks.reverse(); return `<div class="armnote"><h3>${ks.map((k) => `<span style="--c:${ARM[k].color}">${ARM[k].name}</span>`).join('')}</h3><p>${a.note}</p></div>`; };
let shown = '';
function panel(force) {
  const e = evAt(S.t); let key, html;
  if (S.mode === 'build') {
    key = 'b' + e.i; html = () => `<p class="when">${e.date}, step ${e.i + 1} of ${EVENTS.length}</p><h2>${e.title.replace(/roll-out/, '<span style="white-space:nowrap">roll-out</span>')}</h2><p class="by">${e.by}</p><p>${e.text}</p>${armNote(e)}${e.add.length ? `<ul class="parts">${e.add.map((a) => partRow(a[0])).join('')}</ul>` : ''}${e.today ? `<dl><div><dt>Height</dt><dd>about 418 km</dd></div><div><dt>Speed</dt><dd>27,600 km/h</dd></div><div><dt>Width</dt><dd>109 m</dd></div><div><dt>Mass</dt><dd>about 450 tonnes</dd></div><div><dt>Built over</dt><dd>28 years, by 5 space agencies</dd></div></dl>` : ''}`;
  } else if (S.mode === 'years') {
    const y = S.year, l = byYear[y], n = partsIn(y).length, tot = YEARS.filter((q) => q <= y).reduce((a, q) => a + partsIn(q).length, 0) - (y >= 2021 ? 1 : 0);
    key = 'y' + y; html = () => `<div class="yr"><h2>${y}</h2><p>${n ? `${n} new ${n > 1 ? 'parts' : 'part'}` : 'No new parts'}</p></div>${QUIET[y] ? `<p>${QUIET[y]}</p>` : ''}<ul class="log">${l.map((q) => `<li><button data-step="${q.i}"><span>${q.date.slice(0, -5)}</span>${q.title}</button></li>`).join('')}</ul><p class="total">${tot} of 48 modelled parts in place at the end of ${y}</p>`.replace('48', Object.keys(EL).length - (y >= 2021 ? 1 : 0));
  } else if (S.mode === 'countries') {
    const here = present(S.t), groups = {}; here.forEach((id) => (groups[EL[id][S.by]] ||= []).push(id));
    key = 'c' + S.by + S.only + here.length; html = () => `<h2>Who made what</h2><p>${S.by === 'built' ? 'Coloured by the country where each part was put together.' : 'Coloured by the partner that supplied or paid for each part.'} Tap a country to see only its parts.</p><div class="pick"><button data-by="built" aria-pressed="${S.by === 'built'}">Built in</button><button data-by="own" aria-pressed="${S.by === 'own'}">Supplied by</button></div><ul class="nat">${Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([c, ids]) => `<li><button data-nat="${c}" class="${S.only && S.only !== c ? 'off' : ''}">${swatch(c)}<b>${COUNTRY[c].name}${S.by === 'own' && COUNTRY[c].agency ? ` (${COUNTRY[c].agency})` : ''}</b><em>${ids.length}</em><small>${short(ids)}</small></button></li>`).join('')}</ul>${S.t < TOTAL - 1 ? `<p class="total">Parts in place by ${e.date.slice(3)}</p>` : ''}`;
  } else if (S.mode === 'orbit' || S.mode === 'trip') {
    const i = chapter(), q = (S.mode === 'orbit' ? ORBIT : TRIP)[i], n = reel().list().length; key = S.mode + i;
    html = () => `<p class="when">${q.when || `${q.name}, ${i + 1} of ${n}`}</p><h2>${q.title}</h2><p>${q.text}</p><dl>${q.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="total">${S.mode === 'orbit' ? 'The station’s place here is an example, not where it is right now.' : `Stage ${i + 1} of ${n}. Times come from NASA’s Crew-12 and Crew-13 flights in 2026.`}</p>`;
  } else if (S.mode === 'facts') {
    const i = chapter(), q = FACTS[i]; key = 'f' + i;
    html = () => `<div class="pick"><button data-k="0" aria-pressed="${q.group === 'Milestones'}">Milestones</button><button data-k="${FACTS.findIndex((x) => x.group === 'Facts')}" aria-pressed="${q.group === 'Facts'}">Facts</button></div><p class="when">${q.tag}</p><p class="big"><b>${q.big[0]}</b><span>${q.big[1]}</span></p><h2>${q.title}</h2><p>${q.text}</p>`;
  } else {
    const d = DOCKS[S.dock], p = Math.min(3, Math.floor(S.k * 4)); key = 'd' + S.dock + p;
    html = () => `<div class="ships">${DOCKS.map((q, i) => `<button data-dock="${i}" aria-pressed="${i === S.dock}">${q.name}<small>${q.sub.split(', ')[1]}</small></button>`).join('')}</div><p class="when">${d.sub}</p><h2>${d.steps[p][0]}</h2><p>${d.steps[p][1]}</p><p class="dist"><b id="dist">0 m</b><span>to the port</span></p><dl>${d.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  }
  if (force || key !== shown) { shown = key; side.innerHTML = html(); if (S.mode !== 'dock') side.scrollTop = 0; }
}
function short(ids) { const n = [], roll = ids.filter((i) => i.startsWith('irosa')).length, ma = ids.filter((i) => /^pma|^ida/.test(i)).length, elc = ids.filter((i) => i.startsWith('elc')).length; ids.forEach((i) => { if (!/^(irosa|pma|ida|elc)/.test(i)) n.push(EL[i].name); }); if (ma) n.push(`${ma} docking adapters`); if (elc) n.push(`${elc} external carriers`); if (roll) n.push(`${roll} roll-out arrays`); return n.join(', '); }

/* ---------- bottom track ---------- */
function buildTrack() {
  if (S.mode === 'years') { const m = Math.max(...YEARS.map((y) => partsIn(y).length)); track.innerHTML = `<div class="bars">${YEARS.map((y) => `<button data-year="${y}" aria-label="${y}, ${partsIn(y).length} new parts"><i style="--h:${partsIn(y).length / m * 48}px"></i><span>${phone() ? '’' + String(y).slice(2) : track.clientWidth > 1100 ? y : '’' + String(y).slice(2)}</span></button>`).join('')}</div>`; return; }
  const seg = reel() ? reel().list().map((s, i, a) => [i / a.length, s]) : YEARS.filter((y) => byYear[y].length).map((y) => [byYear[y][0].t0 / TOTAL, String(y)]);
  track.innerHTML = `<div class="line" role="slider" tabindex="0" aria-label="Timeline" aria-valuemin="0" aria-valuemax="100"><div class="rail"><i></i>${seg.slice(1).map((s) => `<u style="left:${s[0] * 100}%"></u>`).join('')}</div><div class="head"></div>${seg.map((s) => `<span data-x="${s[0]}" style="left:${s[0] * 100}%">${s[1]}</span>`).join('')}</div>`;
  track.firstChild.classList.toggle('one', phone() && !!reel()); if (phone() && reel()) { const w = track.clientWidth; track.querySelectorAll('span').forEach((s) => { if (!s.textContent) { s.hidden = true; return; } s.style.left = Math.min(+s.dataset.x * w, w - s.offsetWidth) + 'px'; }); return; }      // a phone has room for the current name only
  let last = -99; const w = track.clientWidth; track.querySelectorAll('span').forEach((s) => { if (!s.textContent) { s.hidden = true; return; } const x = +s.dataset.x * w; if (x - last < s.offsetWidth + 10 || x + s.offsetWidth > w + 4) s.hidden = true; else last = x; });
  const all = [...track.querySelectorAll('span')], end = all[all.length - 1]; if (S.mode === 'build' || S.mode === 'countries') { end.hidden = false; end.style.left = 'auto'; end.style.right = 0; const x0 = w - end.offsetWidth - 12; all.slice(0, -1).forEach((s) => { if (+s.dataset.x * w + s.offsetWidth > x0) s.hidden = true; }); }
}
function drawTrack() {
  if (S.mode === 'years') { track.querySelectorAll('button').forEach((b) => { const y = +b.dataset.year; b.className = y === S.year ? 'on' : y < S.year ? 'past' : ''; }); return; }
  const p = reel() ? S.k : S.t / TOTAL, l = track.firstChild; if (!l) return; l.style.setProperty('--p', p * 100 + '%'); l.setAttribute('aria-valuenow', Math.round(p * 100));
  let on = null; l.querySelectorAll('span').forEach((s) => { s.className = ''; if (!s.hidden && +s.dataset.x <= p + 1e-4) on = s; }); if (on) on.className = 'on';
}

/* ---------- moving through time ---------- */
function setMode(m) {
  S.mode = m; app.dataset.mode = m; S.playing = false; S.tween = null; S.follow = true; S.only = null; S.fresh = false; document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
  const tab = $('#tabs [aria-pressed=true]'), bar = $('#tabs'); bar.scrollTo({ left: tab.offsetLeft - bar.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  if (m === 'years') { S.year = evAt(S.t).year; S.t = endOf(S.year); }
  if (m === 'countries' && S.t > TOTAL - 1) S.t = TOTAL;
  controls.minDistance = m === 'orbit' ? 8 : 5;
  if (reel()) { S.k = 0; S.playing = !calm; if (calm) S.k = 1; }
  S.cut = true; buildTrack(); repaint(); panel(true);
}
function goYear(y) { y = Math.min(2026, Math.max(1998, y)); if (y === S.year) return; const from = S.t, to = endOf(y); S.year = y; S.follow = true; repaint(); panel(); S.tween = calm ? null : { from, to, a: 0, d: Math.min(2.6, .7 + Math.abs(to - from) / 40) }; if (calm) S.t = to; }
function goStep(i, play) { i = Math.min(EVENTS.length - 1, Math.max(0, i)); S.t = EVENTS[i].t0 + (play ? 0 : EVENTS[i].dur * (EVENTS[i].today ? .999 : .82)); S.playing = !!play; S.follow = true; }
function play() {
  if (S.playing) { S.playing = false; return; }
  if (reel()) { if (S.k >= 1) S.k = 0; } else if (S.mode === 'years') { if (S.year >= 2026) { S.year = 1998; S.t = endOf(1998); repaint(); } S.wait = 0; } else if (S.t >= TOTAL - .05) S.t = 0;
  S.playing = true; S.follow = true;
}
const step = (n) => { if (S.mode === 'years') { S.playing = false; goYear(S.year + n); } else if (reel() && S.mode !== 'dock') { const L = reel().list().length, i = chapter(); S.k = Math.min(L - 1, Math.max(0, n < 0 && S.k * L - i > .25 ? i : i + n)) / L + 1e-6; glide = null; S.follow = true; if (calm) S.k += .8 / L; } else if (S.mode === 'dock') { S.dock = (S.dock + n + DOCKS.length) % DOCKS.length; S.k = 0; S.playing = !calm; if (calm) S.k = 1; S.follow = true; buildTrack(); panel(true); } else { const e = evAt(S.t); goStep(e.i + n, S.playing); } };

$('#play').onclick = play; $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); };
$('#speed').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.speed = +b.dataset.s; document.querySelectorAll('#speed button').forEach((x) => x.classList.toggle('on', x === b)); };
$('#labelBtn').onclick = (e) => { S.labels = !S.labels; e.currentTarget.setAttribute('aria-pressed', S.labels); };
$('#reset').onclick = () => { S.follow = true; }; canvas.ondblclick = () => { S.follow = true; };
side.onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.part) inspect(d.part); if (d.step) { const i = +d.step; setMode('build'); goStep(i, !calm); } if (d.by) { S.by = d.by; S.only = null; repaint(); panel(); } if (d.nat) { S.only = S.only === d.nat ? null : d.nat; repaint(); panel(); }
  if (d.k) { S.k = +d.k / FACTS.length + 1e-6; glide = null; S.follow = true; }
  if (d.dock) { S.dock = +d.dock; S.k = calm ? 1 : 0; S.playing = !calm; S.follow = true; buildTrack(); panel(true); }
};
let drag = false;
const seek = (x) => { const r = track.getBoundingClientRect(), p = Math.min(1, Math.max(0, (x - r.left) / r.width)); S.playing = false; S.fresh = false; if (reel()) S.k = p; else S.t = p * TOTAL; };
track.onpointerdown = (e) => { const y = e.target.closest('[data-year]'); if (y) { S.playing = false; goYear(+y.dataset.year); return; } if (S.mode === 'years') return; drag = true; track.setPointerCapture(e.pointerId); seek(e.clientX); };
track.onpointermove = (e) => { if (drag) seek(e.clientX); }; track.onpointerup = track.onpointercancel = () => { drag = false; };
track.onclick = (e) => { const y = e.target.closest('[data-year]'); if (y && e.detail === 0) goYear(+y.dataset.year); };
addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); play(); } });

/* wheel or swipe up and down moves through the build; ctrl + wheel or pinch zooms */
let glide = null;
const push = (d) => { S.playing = false; S.fresh = false; if (S.mode === 'years') { S.acc = (S.acc || 0) + d; if (Math.abs(S.acc) > 1.6) { goYear(S.year + Math.sign(S.acc)); S.acc = 0; } return; } glide = Math.min(1, Math.max(0, (glide ?? (reel() ? S.k : S.t / TOTAL)) + d / (reel() ? reel().T : TOTAL))); };
const stage = $('.stage');
stage.addEventListener('wheel', (e) => { e.preventDefault(); if (e.ctrlKey || e.metaKey) { S.follow = false; return; } e.stopPropagation(); push((e.deltaMode ? e.deltaY * 33 : e.deltaY) * .011); }, { capture: true, passive: false });
const touches = new Set(); let tm = null, ts = null;
stage.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { touches.add(e.pointerId); tm = touches.size === 1 ? 'wait' : 'multi'; if (tm === 'multi') S.follow = false; } ts = { x: e.clientX, y: e.clientY, ly: e.clientY }; }, true);
stage.addEventListener('pointermove', (e) => {
  if (!ts || (e.pointerType !== 'touch' && !e.buttons)) return; const dx = e.clientX - ts.x, dy = e.clientY - ts.y;
  if (e.pointerType !== 'touch') { if (Math.hypot(dx, dy) > 4) S.follow = false; return; }
  if (touches.size !== 1) return; if (tm === 'wait') { if (Math.hypot(dx, dy) < 8) { e.stopPropagation(); return; } tm = Math.abs(dy) > Math.abs(dx) ? 'build' : 'turn'; ts.ly = e.clientY; if (tm === 'turn') S.follow = false; }
  if (tm === 'build') { e.stopPropagation(); push((ts.ly - e.clientY) * .06); ts.ly = e.clientY; }
}, true);
const up = (e) => { if (e.type === 'pointerup' && ts && e.target === canvas && Math.hypot(e.clientX - ts.x, e.clientY - ts.y) < 5) pick(e); touches.delete(e.pointerId); ts = null; if (!touches.size) tm = null; };
stage.addEventListener('pointerup', up, true); stage.addEventListener('pointercancel', up, true);
const ray = new THREE.Raycaster(); let lastTap = 0;
function pick(e) { const now = performance.now(); if (now - lastTap < 320) return; lastTap = now; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const h = ray.intersectObject(st.group, true).find((x) => x.object.userData.part && shownObj(x.object)); if (h) { clearTimeout(pick.w); pick.w = setTimeout(() => { if (performance.now() - lastTap > 300) inspect(h.object.userData.part); }, 330); } }
const shownObj = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };

/* ---------- labels ---------- */
const labels = $('#labels'), leaders = $('#leaders'), pool = []; const v = new THREE.Vector3(), a3 = new THREE.Vector3(), v3 = new THREE.Vector3();
function label(i) { if (!pool[i]) { const b = document.createElement('button'), l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3); labels.append(b); leaders.append(l, c); b.onpointerenter = () => { S.hover = b.dataset.part || null; repaint(); }; b.onpointerleave = () => { S.hover = null; repaint(); }; b.onclick = () => { if (b.dataset.part) inspect(b.dataset.part); }; pool[i] = { b, l, c }; } return pool[i]; }
const behind = (p) => { const d = v3.copy(p).sub(camera.position), L = d.length(); d.divideScalar(L); const b = -camera.position.dot(d); return camera.position.lengthSq() - b * b < orbit.R ** 2 && L > b; };
/** heights: each name sits beside its own line, in the same order, pushed apart just enough to read */
function spread(list, half, gap) { const row = list.filter((w) => !/^At/.test(w.text)); list.forEach((w) => { w.ly = w.y - half; }); for (let n = 0; n < 200; n++) for (let i = 1; i < row.length; i++) { const d = gap - (row[i].ly - row[i - 1].ly); if (d > 0) { row[i].ly += d / 2; row[i - 1].ly -= d / 2; } } }
function drawLabels() {
  const want = [], ev = st.ev || EVENTS[47], box = canvas.getBoundingClientRect(), W = box.width, H = box.height, add = (text, id, p, isNew) => { v.copy(p).project(camera); if (v.z < 1) want.push({ text, id, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, n: isNew }); };
  if (S.mode === 'build' && !S.fresh) { for (const [id] of ev.add) if (st.parts[id].visible) add(EL[id].name, id, st.anchor(id, a3), true); for (const m of ev.move) if (!ev.add.some((x) => x[0] === m[0]) && st.u > m[3] - .1 && st.u < m[4] + .1) add(EL[m[0]].name, m[0], st.anchor(m[0], a3), true); }
  if (S.mode === 'build' && !S.fresh) for (const k of ['S', 'C']) if (st.busy && st.busy[k] && !(k === 'C' && ev.i === 8)) want.push(...[st.armAnchor(k, a3)].map((p) => { v.copy(p).project(camera); return { text: ARM[k].name, id: k === 'C' ? 'arm' : null, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, c: ARM[k].color }; }));
  if (S.mode === 'years' && !S.tween) for (const id of partsIn(S.year)) if (st.parts[id].visible) add(EL[id].name, id, st.anchor(id, a3), true);
  if (S.mode === 'countries' && S.only) for (const id of Object.keys(EL)) if (EL[id][S.by] === S.only && EL[id].big && st.parts[id].visible) add(EL[id].name, id, st.anchor(id, a3), true);
  if (S.labels && S.mode !== 'orbit' && S.mode !== 'trip') for (const id of Object.keys(EL)) if (EL[id].big && st.parts[id].visible && !want.some((w) => w.id === id)) add(EL[id].name, id, st.anchor(id, a3));
  if (S.mode === 'orbit' || S.mode === 'trip') { want.length = 0; for (const [text, p, c, onGround] of (S.mode === 'orbit' ? orbit : trip).labels()) { if (onGround && v3.copy(camera.position).sub(p).dot(p) < 0) continue; if (S.mode === 'orbit' && orbit.top < .5 && !onGround && behind(p)) continue; v.copy(p).project(camera); if (v.z < 1) want.push({ text, id: null, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, n: c === '#ff6b42', c: c && c !== '#ff6b42' ? c : null }); } }
  if (S.mode === 'orbit') { want.sort((a, b) => a.y - b.y); if (orbit.top > .5) spread(want, 13, 30.5); }
  if (ev.today && S.mode === 'build') for (const x of st.extra) if (x.o.visible) add(x.name, null, a3.set(0, 4, 0).applyQuaternion(x.o.quaternion).add(x.o.position));
  const put = [], left = phone() ? 6 : side.offsetWidth - 40, top = phone() ? 96 : 76, bot = H - (phone() ? 90 : 120); let n = 0;
  for (const w of want) {
    if (w.x < left || w.x > W - 6 || w.y < top || w.y > bot + 20) continue;
    const { b, l, c } = label(n); if (b.textContent !== w.text) { b.textContent = w.text; w.fresh = 1; } b.dataset.part = w.id || ''; b.className = w.n ? 'new' : w.c ? 'arm' : ''; b.style.setProperty('--c', w.c || ''); b.hidden = false; const bw = b._w = w.fresh || !b._w ? b.offsetWidth : b._w, bh = 26; let ok = null;
    for (const [dx, dy] of w.ly !== undefined ? [[(w.n && /^At/.test(w.text) ? (phone() ? -112 : -60) : -24) - bw, w.ly - w.y]] : [[26, -46], [-26 - bw, -46], [26, 28], [-26 - bw, 28], [40, -84], [-40 - bw, -84], [40, 66], [-40 - bw, 66], [60, -122], [-60 - bw, -122]]) { const x = w.x + dx, y = w.y + dy; if (x < left || x + bw > W - 8 || y < top || y + bh > bot) continue; if (put.every((q) => x > q[0] + q[2] + 6 || x + bw + 6 < q[0] || y > q[1] + bh + 4 || y + bh + 4 < q[1])) { ok = [x, y, dx > 0]; break; } }
    if (!ok) { b.hidden = true; continue; } put.push([ok[0], ok[1], bw]);
    b.style.transform = `translate(${Math.round(ok[0])}px,${Math.round(ok[1])}px)`; const lx = ok[2] ? ok[0] : ok[0] + bw; l.setAttribute('x1', w.x); l.setAttribute('y1', w.y); l.setAttribute('x2', lx); l.setAttribute('y2', ok[1] + bh / 2); c.setAttribute('cx', w.x); c.setAttribute('cy', w.y); for (const q of [l, c]) { q.style.display = ''; q.classList.toggle('hot', !!w.n); q.style.stroke = w.c || ''; q.style.fill = w.c || ''; } n++;
  }
  for (let i = n; i < pool.length; i++) { pool[i].b.hidden = true; pool[i].l.style.display = pool[i].c.style.display = 'none'; }
}

/* ---------- one part on its own ---------- */
let ins = null;
/** a copy that shares shapes and natural surfaces with the part on the station */
function twin(o) { const c = o.isMesh ? new THREE.Mesh(o.geometry, o.userData.base) : new THREE.Group(); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.userData = { wing: o.userData.wing, roll: o.userData.roll }; o.children.forEach((k) => c.add(twin(k))); return c; }
function inspect(id) {
  const d = $('#part'), e = EL[id], cv = d.querySelector('canvas'); d.querySelector('.info').innerHTML = `<h2>${e.name}</h2><p>${e.role}</p><dl>${[['Built in', `${COUNTRY[e.built].name}`], ['Made by', e.maker], ['Supplied by', `${COUNTRY[e.own].name}${COUNTRY[e.own].agency ? ` (${COUNTRY[e.own].agency})` : ''}`], ['Launched', born[id].date], ['Carried by', born[id].by], ['Size', e.size], ['Mass', e.mass]].filter((r) => r[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
  d.showModal(); S.playing = false;
  if (!ins) { const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(); s.environment = skyLight(r); const k = new THREE.DirectionalLight('#fff', 3); k.position.set(4, 7, 5); s.add(k, new THREE.HemisphereLight('#fff', '#5b8fd6', .7)); const c = new THREE.PerspectiveCamera(30, 1, .1, 600), o = new OrbitControls(c, cv); o.enableDamping = true; o.autoRotate = !calm; o.autoRotateSpeed = 1.6; ins = { r, s, c, o, g: null }; }
  if (ins.g) ins.s.remove(ins.g); const g = ins.g = twin(st.parts[id]);
  g.visible = true; g.position.set(0, 0, 0); g.scale.setScalar(1); g.rotation.set(0, 0, 0); if (!/^(z1|cupola|poisk|ams|elc|arm)/.test(id)) g.rotation.z = -Math.PI / 2; g.traverse((o) => { if (o.userData.wing) { o.scale.set(1, 1, 1); o.position.x = 0; } if (o.userData.roll) o.scale.set(1, 1, 1); });
  ins.s.add(g); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), sp = b.getBoundingSphere(new THREE.Sphere()); g.position.sub(sp.center); ins.o.target.set(0, 0, 0); ins.c.position.set(.7, .45, .9).setLength(sp.radius * 3.5); ins.c.far = sp.radius * 20; ins.c.near = sp.radius / 50;
}
document.querySelectorAll('dialog').forEach((d) => { d.querySelector('.x').onclick = () => d.close(); d.onclick = (e) => { if (e.target === d) d.close(); }; });
$('#about').onclick = () => { $('#notes .info').innerHTML = `<p>Flights, dates and the order of assembly follow NASA and the lists below. Module sizes set the scale of the model, so distances on screen are close to real.</p><h3>Simplified</h3><ul><li>Shapes are drawn from published sizes and photos, not from engineering drawings. Small antennas, cables and tool boxes are left out or suggested.</li><li>Only flights that added or moved a major part are shown, plus the milestone visits. The Shuttle came 37 times.</li><li>The arms bend and reach as a sketch, at about their real length. Where each arm stood, where it gripped a part and the exact handover points are drawn to fit the model. Real lifts took hours and sometimes days. Small moves are merged into the nearest step.</li><li>The Shuttle’s approach is drawn shorter than it was. The distance shown is scaled to match the real flight.</li><li>Most cooling radiators and both roll-out blankets of each wing are shown opened at once.</li><li>Dates are launch dates. Docking or installation dates are in the text where they matter. Ports of the three Progress ships on the last step come from their mission pages.</li><li>“Built in” names the country where the part was put together. Many parts hold equipment from several countries. NASA’s list credits the external carriers to Brazil’s space agency and Harmony and Tranquility to ESA. Here the carriers count as United States.</li><li>The Earth under the station is generated and is not a map. In Orbit the coastlines are real, but forests, deserts and clouds are only suggested.</li><li>Orbit is to scale except for the station, which is drawn hundreds of times too big in the wide views. Its height changes a little all the time.</li><li>The crew trip follows Crew Dragon flights. Distances and times between scenes are squeezed. The rooms inside, the hatches and the tunnel are only suggested.</li></ul><h3>Sources</h3><ul>${SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul>`; $('#notes').showModal(); };

/* ---------- camera ---------- */
const want = { c: new THREE.Vector3(), r: 60, az: 40, el: 20 };
function aim(dt) {
  const w = S.mode === 'orbit' ? ORBIT[orbit.i].view : S.mode === 'trip' ? trip.view : S.mode === 'facts' ? FACTS[chapter()].view : S.mode === 'dock' ? DOCKS[S.dock].view : S.mode === 'build' ? st.ev.view : null; let q = w;
  if (!w) { const e = evAt(S.t); q = e.today ? e.view : EVENTS.slice(0, e.i + 1).reduce((a, x) => (x.view[3] > a[3] && !x.today ? x.view : a), EVENTS[0].view); q = [q[0], q[1], S.mode === 'countries' && e.i > 22 ? 0 : q[2], q[3] * 1.04, 38, 24]; }
  want.c.set(q[0], q[1], q[2]); want.r = q[3]; want.az = q[4]; want.el = q[5];
  if (S.mode === 'dock' && DOCKS[S.dock].craft === 'shuttle') { const k = 1 - ease(.5, .82, S.k), o = st.visitor('shuttle').position; want.r += (Math.max(want.r, S.dist * .5 + 30) - want.r) * k; want.c.lerp(v3.set(8, 0, 0).lerp(o, .58), k); }
  if (!S.follow) { controls.update(); return; }
  const apart = (q) => q === 'orbit' || q === 'trip', jump = S.cut && (apart(S.mode) || apart(S.was)); S.cut = false; S.was = S.mode;      // no flying between separate stages
  const m = dt < 0 || jump || (S.mode === 'trip' && trip.i === 1) ? 1 : 1 - Math.exp(-dt * 2.4 * (S.rate || 1)); cam.c.lerp(want.c, m); cam.r += (want.r - cam.r) * m; cam.az += (want.az + (S.spin || 0) - cam.az) * m; cam.el += (want.el - cam.el) * m; place();
}
function place() { const h = Math.tan(camera.fov / 2 * D), asp = Math.min(1, camera.aspect * (phone() ? 1 : .8)), d = cam.r / Math.sin(Math.atan(h * asp)) * .82, a = cam.az * D, e = cam.el * D; controls.target.copy(cam.c); camera.position.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(d).add(cam.c); camera.lookAt(cam.c); controls.update(); }
function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; if (phone()) camera.setViewOffset(w, h, 0, -h * .04, w, h); else camera.setViewOffset(w, h, -side.offsetWidth * .52, h * .015, w, h); camera.updateProjectionMatrix(); buildTrack(); pool.forEach((p) => { p.b._w = 0; }); }

/* the walk inside: everything on the near side is cut away, and the hulls show their inner walls */
let opened = false; const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), lined = new Map(), SHELL = ['harmony', 'destiny', 'unity', 'pma2', 'ida2'];
function cutaway(on) {
  if (on === opened) return; opened = on;
  for (const [o, key] of [...SHELL.map((id) => [st.parts[id], id]), [st.visitor('dragon2'), 'craft:dragon2']]) { if (!on) { st.dress(o, key); continue; } o.traverse((m) => { const b = m.isMesh && m.userData.base; if (!b) return; if (!lined.has(b)) { const c = b.clone(); c.side = THREE.DoubleSide; lined.set(b, c); } m.material = lined.get(b); }); }
}

/* ---------- frame ---------- */
let last = 0, clock = 0;
function update(dt) {
  clock += dt;
  if (S.tween) { const w = S.tween; w.a = Math.min(1, w.a + dt / w.d); S.t = w.from + (w.to - w.from) * ease(0, 1, w.a); if (w.a >= 1) { S.t = w.to; S.tween = null; } }
  else if (S.playing && !drag) {
    S.fresh = false;
    if (reel()) { S.k += dt * S.speed / reel().T; if (S.k >= 1) { S.k = 1; S.playing = false; } }
    else if (S.mode === 'years') { S.wait = (S.wait || 0) + dt * S.speed; if (S.wait > 1.8) { S.wait = 0; if (S.year >= 2026) S.playing = false; else goYear(S.year + 1); } }
    else { S.t += dt * S.speed; if (S.t >= TOTAL) { S.t = TOTAL; S.playing = false; } }
  }
  if (glide !== null) { if (S.playing || drag || S.tween) glide = null; else { const now = reel() ? S.k : S.t / TOTAL, n = now + (glide - now) * Math.min(1, dt * 8); if (reel()) S.k = n; else S.t = n * TOTAL; if (Math.abs(glide - n) < 1e-5) glide = null; } }
  if (S.mode === 'dock') { const d = DOCKS[S.dock], demo = { d, k: S.k, today: d.after >= 46, skip: d.after >= 46 ? d.at : null }; st.update(EVENTS[d.after].t0 + EVENTS[d.after].dur * .9999, demo); S.dist = demo.dist; S.real = d.craft === 'shuttle' && demo.dist > 10 ? demo.dist + (demo.dist - 10) * 2.35 : demo.dist; }     // the Shuttle's long approach is drawn shorter than it was
  else if (S.mode === 'orbit') orbit.update(S.k, S.playing || S.k >= 1 ? dt * S.speed : 0, dt, S.cut);
  else if (S.mode === 'trip') { const was = trip.i; trip.update(S.k, dt); if (was !== trip.i && !(trip.where === 'inside' && TRIP[was] && TRIP[was].where === 'inside')) S.cut = true; if (trip.demo) st.update(EVENTS[45].t0 + EVENTS[45].dur * .9999, { ...trip.demo }); cutaway(trip.where === 'inside'); }
  else if (S.mode === 'facts') { const c = chapter(), e = EVENTS[FACTS[c].at]; if (S.lit !== c) { S.lit = c; repaint(); } st.update(e.t0 + e.dur * .9999); }
  else { st.showArms = S.mode === 'build'; st.update(S.t); }
  if (S.mode !== 'trip') { trip.space.visible = trip.rooms.visible = false; cutaway(false); }
  st.group.visible = S.mode !== 'trip' || trip.where === 'station' || trip.where === 'inside';
  if (S.fresh && !calm) S.spin = (S.spin || 0) + dt * 1.2; else if (S.spin) S.spin *= Math.max(0, 1 - dt * 3);
  earth.drift(calm ? 0 : clock); aim(dt);
}
const gap = () => { const el = $('#dist'); if (el && S.mode === 'dock') el.textContent = S.real < .05 ? '0 m' : S.real < 10 ? S.real.toFixed(1) + ' m' : Math.round(S.real) + ' m'; };
function draw() {
  if (S.mode === 'orbit') { renderer.clear(); renderer.render(orbit.scene, camera); return; }
  if (S.mode === 'trip' && trip.where === 'air') { renderer.clear(); renderer.render(trip.air, camera); return; }
  if (camera.position.y < -27) { camera.position.y = -27; camera.lookAt(controls.target); } renderer.clear(); renderer.render(sky, camera); renderer.clearDepth(); renderer.clippingPlanes = opened ? [cutPlane] : []; renderer.render(scene, camera); renderer.clippingPlanes = [];
  if (opened) renderer.render(trip.over, camera);
}
function frame(ms) {
  const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms;
  if (ins && $('#part').open) { const c = ins.r.domElement, w = c.parentNode.clientWidth, h = c.parentNode.clientHeight; if (c._w !== w || c._h !== h) { c._w = w; c._h = h; ins.r.setSize(w, h, false); ins.c.aspect = w / h; ins.c.updateProjectionMatrix(); } ins.o.update(); ins.r.render(ins.s, ins.c); }
  else { update(dt); draw(); drawLabels(); panel(); gap(); drawTrack(); $('#play').classList.toggle('on', S.playing); $('#play').setAttribute('aria-label', S.playing ? 'Pause' : 'Play'); }
  if (!window.ISS_FILM) requestAnimationFrame(frame);
}
materials(); repaint(); resize(); addEventListener('resize', resize); new ResizeObserver(resize).observe(stage);
panel(true); cam.r = 62; cam.az = 36; cam.el = 22; document.fonts?.ready.then(() => { buildTrack(); pool.forEach((p) => { p.b._w = 0; }); });
$('#wait').remove(); window.ISS = { orbit, trip, S, st, cam, camera, renderer, scene, sky, earth, update, draw, frame, setMode, goStep, goYear, place, resize, EVENTS, DOCKS, TOTAL, controls, repaint, inspect, spread };
if (!window.ISS_FILM) requestAnimationFrame(frame);
