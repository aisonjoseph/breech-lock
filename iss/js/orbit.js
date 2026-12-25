/* The Orbit view: Earth, the station's path and its height, all to one scale (1 unit = 100 km). Only the station itself is drawn too big.
   The world is built with north up. For the height steps the whole scene is turned so that the station stays on top and Earth slides by. */
import * as THREE from 'three';
import { Kit } from './craft.js';

const R = 63.71, TILT = 51.64 * Math.PI / 180, LAP = 15, PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const KM = 0.01;
/* position on the path, a in radians from the point where it crosses the equator going north. East is -z at longitude 0. */
const E1 = V(1, 0, 0), E2 = V(0, Math.sin(TILT), -Math.cos(TILT)), onPath = (a, r) => E1.clone().multiplyScalar(Math.cos(a) * r).addScaledVector(E2, Math.sin(a) * r);
const place = (lat, lon, r = R) => { const a = lat * PI / 180, o = lon * PI / 180; return V(Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)).multiplyScalar(r); };

export const ORBIT = [
  { name: 'The path', title: 'Low Earth orbit', text: 'The station circles Earth about 418 km up. Its path is tilted 51.6° to the equator, so rockets from both Florida and Kazakhstan can reach it. About 90% of the world’s people live under it.', facts: [['Height', 'about 418 km (413 to 422)'], ['Speed', '27,600 km/h, or 7.7 km each second'], ['One lap', '93 minutes'], ['Tilt', '51.6°']], view: [0, 2, 0, 92, 24, 14] },
  { name: 'Height', title: '418 km above the ground', text: 'Drawn to true scale. That is nearly 40 times higher than an airliner, yet Earth is 30 times wider than this. The station skims just above the air.', facts: [['Airliner', 'about 11 km'], ['Edge of space', '100 km'], ['Space Station', 'about 418 km'], ['Hubble telescope', 'about 470 km']], view: [0, R + 2.25, 0, 4.7, 90, 3], top: 1 },
  { name: 'Next lap', title: 'A new track every lap', text: 'Earth keeps turning while the station goes round. Each time it crosses the equator it is about 23° further west, so over a day it passes most of the inhabited world.', facts: [['Laps each day', '15.5'], ['Shift each lap', 'about 2,600 km at the equator']], view: [0, 2, 0, 92, 20, 24], trail: 3 },
  { name: 'Sunrises', title: 'Sixteen sunrises a day', text: 'Every lap crosses from day into night and back. The crew ignores it and lives by a clock set to Greenwich time.', facts: [['Sunrise or sunset', 'about every 45 minutes'], ['Clock', 'GMT']], view: [0, 2, 0, 92, 8, 12], night: 1 },
  { name: 'Staying up', title: 'It is always sinking a little', text: 'Even here a trace of air drags on the station and lowers it by about 2 km a month. Engines on a docked ship push it back up. In June 2011 it was raised from about 345 to 380 km to save fuel, and it flies higher still today.', facts: [['Loses', 'about 2 km a month'], ['Before June 2011', 'about 345 km'], ['After the 2011 burns', 'about 380 km'], ['Now', 'about 418 km']], view: [0, R + 2.25, 0, 4.7, 90, 3], top: 1, history: 1 },
];
export const ORBIT_T = 50;

export function buildOrbit(renderer, stars) {
  const scene = new THREE.Scene(), root = new THREE.Group(), globe = new THREE.Group(); scene.add(root, stars.clone()); root.add(globe);
  const sun = new THREE.DirectionalLight('#fff6e8', 3), key = V(.55, .35, .75).normalize(); scene.add(sun, new THREE.HemisphereLight('#c9ddf5', '#5b8fd6', 1.1));
  const land = new THREE.TextureLoader().load('img/land.png'); land.anisotropy = 8; land.wrapS = THREE.RepeatWrapping; land.colorSpace = THREE.NoColorSpace;
  const mat = new THREE.ShaderMaterial({
    uniforms: { rim: { value: 1 }, land: { value: land }, sun: { value: key.clone() } },
    vertexShader: 'varying vec3 n; varying vec3 o; varying vec3 w; varying vec2 v; void main(){ v = uv; o = normalize(position); n = normalize(mat3(modelMatrix) * position); vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D land; uniform vec3 sun; uniform float rim; varying vec3 n; varying vec3 o; varying vec3 w; varying vec2 v;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * ns(p); p *= 2.03; a *= .5; } return s; }
      void main(){
        vec3 N = normalize(n), E = normalize(cameraPosition - w); float L = smoothstep(.35, .65, texture2D(land, v).r), lat = abs(o.y), q = fbm(o * 5.), q2 = fbm(o * 14. + 4.);
        vec3 soil = mix(vec3(.10,.17,.06), vec3(.36,.27,.13), smoothstep(.36,.6,q + .16 * (1. - abs(lat - .4) * 4.))); soil = mix(soil, vec3(.19,.21,.13), smoothstep(.72,.9,lat)); soil *= .7 + .6 * q2;
        float ice = smoothstep(.915, .955, lat + .05 * (q2 - .5)); soil = mix(soil, vec3(.8,.85,.9), ice);
        vec3 sea = mix(vec3(.008,.045,.13), vec3(.015,.10,.22), q); sea = mix(sea, vec3(.6,.7,.8), smoothstep(.965,.985, lat + .03 * (q2 - .5)) * step(0., o.y));
        float d = dot(N, sun), day = smoothstep(-.1, .22, d); vec3 col = mix(sea, soil, L);
        vec3 r = reflect(-sun, N); col += (1. - L) * vec3(1.,.9,.7) * pow(max(dot(r, E), 0.), 60.) * .1;
        float c = smoothstep(.5, .78, fbm(o * vec3(5., 9., 5.) + 11. + 1.6 * vec3(fbm(o * 8. + 2.), 0., fbm(o * 8. + 7.)))) * smoothstep(.3, .62, fbm(o * 3. + 21.)); col = mix(col, vec3(.86,.9,.95), c * .72);
        col = col * (.03 + 1.15 * day * (.35 + .65 * max(d, 0.))); float f = 1. - max(dot(N, E), 0.); col += vec3(.16,.38,.85) * pow(f, 3.5) * (.06 + day) * .9 * rim;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>

      }`,
  });
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R, 256, 160), mat));
  const air = new THREE.Mesh(new THREE.SphereGeometry(R + 1.6, 200, 120), new THREE.ShaderMaterial({
    uniforms: { sun: mat.uniforms.sun, rim: mat.uniforms.rim }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform vec3 sun; uniform float rim; void main(){ vec3 d = normalize(w - cameraPosition); float b = dot(cameraPosition, d); vec3 q = cameraPosition - b * d; float h = clamp((length(q) - ${R.toFixed(2)}) / 1.6, 0., 1.); float day = smoothstep(-.25, .3, dot(normalize(q), sun));
      gl_FragColor = vec4(mix(vec3(.12,.36,.95), vec3(.6,.82,1.), pow(1. - h, 5.)), pow(1. - h, 3.) * (.08 + .85 * day) * rim);
        #include <colorspace_fragment>
 }`, side: THREE.BackSide, transparent: true, depthWrite: false })); root.add(air);

  const line = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 4.18, .16, 8, 320), line('#ff6b42')); ring.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(E1, E2, E1.clone().cross(E2))); root.add(ring);
  const eq = new THREE.Mesh(new THREE.TorusGeometry(R * 1.004, .1, 6, 256).rotateX(PI / 2), line('#ffffff', .55)); root.add(eq);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R + 9, .14, 6, 60, TILT).rotateX(PI).rotateY(-PI / 2), line('#ffc233')); root.add(arc);      // the angle between the two, seen where they are furthest apart
  const sites = [['Florida', 28.5, -80.6], ['Kazakhstan', 45.9, 63.3]].map(([n, a, b]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.75, 16, 12), line('#ffc233')); m.position.copy(place(a, b, R + .2)); globe.add(m); return { n, m }; });

  /* the track on the ground, up to three laps back */
  const N = 420, pos = new Float32Array(N * 6), al = new Float32Array(N * 2), ix = []; for (let i = 0; i < N - 1; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('al', new THREE.BufferAttribute(al, 1)); tg.setIndex(ix);
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ vertexShader: 'attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(1., .76, .2, a); }', transparent: true, depthWrite: false, side: THREE.DoubleSide })); trail.frustumCulled = false; globe.add(trail);

  /* a small station; x is the direction of flight, y is up */
  const mini = new THREE.Group(), k = new Kit(); k.box('truss', .06, .06, 1.09, 0, .05, 0); k.cyl('us', .035, .035, .5, -.05, 0, 0, 'x'); k.cyl('ru', .035, .03, .3, -.4, 0, 0, 'x'); k.cyl('us', .035, .035, .25, .16, 0, 0, 'z');
  for (const z of [-.47, -.31, .31, .47]) for (const s of [1, -1]) k.box('wing', .33, .008, .11, s * .19, .05, z); for (const z of [-.13, .13]) k.box('rad', .2, .008, .1, -.15, .05, z); k.done(mini); root.add(mini);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.035, .3, 16, 1, true).rotateZ(PI / 2).translate(-.7, 0, 0), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending })); mini.add(flame);

  /* the height scale: curved lines above the point under the station */
  const gauge = new THREE.Group(); scene.add(gauge); const LV = [[0, 'Sea level', '#ffffff'], [11, 'Airliner, 11 km', '#ffffff'], [100, 'Edge of space, 100 km', '#6fd3ff'], [418, 'Space Station, 418 km', '#ff6b42'], [470, 'Hubble telescope, 470 km', '#ffffff']];
  const arcAt = (km, c, th = .012, a = .055) => { const g = new THREE.TorusGeometry(R + km * KM, th, 6, 60, a * 2).rotateZ(PI / 2 - a); const m = new THREE.Mesh(g, line(c)); gauge.add(m); return m; };
  const marks = LV.map(([km, n, c]) => ({ km, n, m: arcAt(km, c), c })); const old = [[345, 'Before June 2011, 345 km'], [380, 'After the 2011 burns, 380 km']].map(([km, n]) => ({ km, n, m: arcAt(km, '#ffc233'), c: '#ffc233' }));
  const post = new THREE.Mesh(new THREE.BoxGeometry(.018, 4.9, .018).translate(0, R + 2.45, 0), line('#ffffff', .6)); gauge.add(post); for (let q = 50; q <= 450; q += 50) { const m = new THREE.Mesh(new THREE.BoxGeometry(q % 100 ? .1 : .2, .012, .012).translate(0, R + q * KM, 0), line('#ffffff', .8)); gauge.add(m); }

  const o = { scene, a: 1.1, h: 418, top: 0, night: 0, nudge: 0 }, m4 = new THREE.Matrix4(), qTop = new THREE.Quaternion(), id = new THREE.Quaternion(), tmp = V(0, 0, 0), nightSun = V(-.55, .3, .78).normalize();
  /** k is the place in the five steps, go moves the station on, dt lets the scene settle */
  o.update = (k, go, dt, snap) => {
    const i = Math.min(ORBIT.length - 1, Math.floor(k * ORBIT.length)), s = ORBIT[i], u = k * ORBIT.length - i, m = snap ? 1 : 1 - Math.exp(-dt * 2.2); o.i = i; o.u = u;
    o.top += ((s.top ? 1 : 0) - o.top) * m; if (Math.abs(o.top - (s.top ? 1 : 0)) < 2e-4) o.top = s.top ? 1 : 0; o.night += ((s.night ? 1 : 0) - o.night) * m; o.a += go * 2 * PI / LAP * (1 - .88 * o.top);
    const goal = s.history ? 345 + 35 * ease(.12, .4, u) + 38 * ease(.52, .82, u) : 418; o.h = s.history ? goal : o.h + (418 - o.h) * m; const burn = s.history && ((u > .12 && u < .4) || (u > .52 && u < .82));
    const p = onPath(o.a, R + o.h * KM), up = p.clone().normalize(), fw = onPath(o.a + PI / 2, 1); globe.rotation.y = -.12 + o.a / 15.5;
    qTop.setFromRotationMatrix(m4.makeBasis(fw, up, fw.clone().cross(up))); mini.position.copy(p); mini.quaternion.copy(qTop); mini.scale.setScalar(9 * (1 - o.top) ** 2 + .75);
    root.quaternion.copy(id).slerp(qTop.clone().invert(), o.top > .999 ? 1 : ease(0, 1, o.top)); flame.visible = !!burn; flame.scale.x = .8 + .3 * Math.sin(o.a * 400);
    const sd = tmp.copy(key).lerp(nightSun, o.night).lerp(V(-.35, .75, .55), o.top).normalize(); mat.uniforms.sun.value.copy(sd); sun.position.copy(sd).multiplyScalar(50); mat.uniforms.rim.value = 1 - .72 * o.top;
    ring.scale.setScalar((R + o.h * KM) / (R + 4.18)); ring.visible = o.top < .9; eq.visible = o.top < .5; arc.visible = i === 0 && o.top < .5; sites.forEach((x) => { x.m.visible = i === 0; }); gauge.visible = o.top > .97; old.forEach((x) => { x.m.visible = !!s.history; }); marks[3].m.visible = !s.history || u > .8; marks[4].m.visible = !s.history;
    const laps = s.trail || .8, now = globe.rotation.y; let q = 0; trail.visible = o.top < .5; if (trail.visible) { for (let n = 0; n < N; n++) { const back = n / (N - 1) * laps * 2 * PI, a = o.a - back, c = onPath(a, R + .25), w = onPath(a + PI / 2, 1).cross(c.clone().normalize()), ro = -(now - back / 15.5); for (const e of [1, -1]) { const v = c.clone().addScaledVector(w, e * (s.trail ? .42 : .3)).applyAxisAngle(V(0, 1, 0), ro); pos.set([v.x, v.y, v.z], q * 3); al[q++] = (1 - n / (N - 1)) * (s.trail ? .95 : .7) + (s.trail ? .15 : 0); } } tg.attributes.position.needsUpdate = tg.attributes.al.needsUpdate = true; }
  };
  /** labels: [text, position, colour] */
  o.labels = () => {
    const out = [], w = (v) => root.localToWorld(v.clone()); if (o.top > .97) { const s = ORBIT[o.i], side = (x, km) => V(0, 1, 0).multiplyScalar(R + km * KM).applyAxisAngle(V(0, 0, 1), x); for (const x of [...marks, ...old]) if (x.m.visible && x.km) out.push([x.n, side(-.03, x.km), x.c === '#ffffff' ? '' : x.c]); if (s.history && o.u < .8) out.push([`Height now ${Math.round(o.h)} km`, V(0, R + o.h * KM, 0), '#ff6b42']); }
    else if (o.top < .05) { out.push(['Space Station, 418 km up', w(mini.position), '#ff6b42']); if (o.i === 0) { out.push(['Equator', V(R * .72, 0, R * .69), '']); out.push(['Tilt 51.6°', V(0, -Math.sin(TILT / 2), Math.cos(TILT / 2)).multiplyScalar(R + 9), '#ffc233']); for (const x of sites) { const p = x.m.getWorldPosition(V(0, 0, 0)); out.push([x.n, p, '#ffc233', 1]); } } }
    return out;
  };
  o.R = R; return o;
}
