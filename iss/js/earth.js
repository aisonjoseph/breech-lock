/* Earth below, the thin line of air at its edge, and stars. The horizon sits as far down as it does from 420 km up.
   Clouds over open ocean are generated once into a repeating texture; no real coastline is shown. */
import * as THREE from 'three';

const R = 637, H = 42;
export function buildEarth(renderer, size = 2048) {
  const g = new THREE.Group();
  const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace });
  rt.texture.anisotropy = 8;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v;
      float h(vec2 p, float per){ p = mod(p, per); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i,per), h(i+vec2(1,0),per), f.x), mix(h(i+vec2(0,1),per), h(i+vec2(1,1),per), f.x), f.y); }
      float fbm(vec2 p, float per){ float a = .5, s = 0.; for (int i = 0; i < 8; i++) { s += a * n(p, per); p *= 2.; per *= 2.; a *= .52; } return s; }
      void main(){
        vec2 q = v * 6.; vec2 w = vec2(fbm(q, 6.), fbm(q + 3., 6.)); float a = fbm(q + 2.2 * (w - .5), 6.);
        vec2 r = v * 18.; float b = fbm(r + 2. * (w - .5) * 3., 18.);
        float big = smoothstep(.54, .82, a), small = smoothstep(.56, .84, b) * smoothstep(.42, .62, a);
        float c = clamp(big * (.35 + .8 * b) + small * .75, 0., 1.);
        gl_FragColor = vec4(c, fbm(v * 5. + 9., 5.), 0., 1.); }`,
    depthTest: false, depthWrite: false,
  }));
  const s = new THREE.Scene(); s.add(quad); const cam = new THREE.Camera(); const old = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(s, cam); renderer.setRenderTarget(old);

  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: rt.texture }, off: { value: new THREE.Vector2() }, sun: { value: new THREE.Vector3(.4, .8, .45).normalize() } },
    vertexShader: 'varying vec3 n; varying vec3 w; void main(){ n = normalize(position); vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D map; uniform vec2 off; uniform vec3 sun; varying vec3 n; varying vec3 w;
      void main(){
        vec3 N = normalize(n), E = normalize(cameraPosition - w); float t = acos(clamp(N.y, -1., 1.)); vec2 d = normalize(N.xz + 1e-5); vec2 uv = d * t * 1.7 + off;
        vec2 e = vec2(.0016, 0.); vec4 m = texture2D(map, uv); float c = m.r, sh = texture2D(map, uv + sun.xz * .0035).r;
        float day = max(dot(N, sun), 0.), f = 1. - max(dot(N, E), 0.);
        vec3 sea = mix(vec3(.008,.05,.16), vec3(.012,.115,.26), m.g); vec3 r = reflect(-sun, N); sea += vec3(1.,.9,.7) * pow(max(dot(r, E), 0.), 60.) * .35;
        vec3 col = mix(sea, vec3(.93,.95,.98) * (.72 + .4 * (c - sh) + .28), smoothstep(0., 1., c) );
        col *= .25 + .85 * day; col = mix(col, vec3(.3,.56,.95), pow(f, 7.) * .8);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>

      }`,
    
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 120), mat); ball.renderOrder = -10; g.add(ball);
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.016, 120, 90), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform vec3 c; void main(){ vec3 d = normalize(w - cameraPosition), o = cameraPosition - c; float b = dot(o, d); float m = sqrt(max(dot(o,o) - b*b, 0.)); float h = clamp((m - ${R.toFixed(1)}) / ${(R * .016).toFixed(2)}, 0., 1.);
      float a = pow(1. - h, 3.2); gl_FragColor = vec4(mix(vec3(.1,.35,.95), vec3(.55,.8,1.), pow(1.-h, 6.)), a * .95);
        #include <colorspace_fragment>
 }`,
    uniforms: { c: { value: new THREE.Vector3(0, -(R + H), 0) } }, side: THREE.BackSide, transparent: true, depthWrite: false,
  })); air.renderOrder = -9; g.add(air);
  g.position.y = -(R + H);

  const n = 1600, p = new Float32Array(n * 3), col = new Float32Array(n * 3); let q = 11; const rr = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { const u = rr() * 2 - 1, a = rr() * 6.283, s2 = Math.sqrt(1 - u * u), b = .25 + .75 * rr() ** 4; p.set([Math.cos(a) * s2 * 1500, u * 1500, Math.sin(a) * s2 * 1500], i * 3); col.set([b, b, b * (1 + rr() * .1)], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, depthWrite: false })); stars.renderOrder = -11;
  return { group: g, stars, drift: (t) => mat.uniforms.off.value.set(t * .0012, t * .0004) };
}
