/* =========================================================================
   Mouse and touch controls for a sheet page.
   Mouse:  wheel            steps the build forward and back (about 5 clicks a step, eased)
           Ctrl/Cmd + wheel zooms (also trackpad pinch); the page itself does not zoom
           Shift + drag     moves the centre (pan)
           double-click     puts the centre back
   Touch:  swipe up / down  builds / takes apart (about 80 px a step)
           drag sideways    turns the model
           pinch            zooms, two fingers move
           double-tap       puts the centre back
   ========================================================================= */
export function addControls(sheet) {
  const { state, mech, kit, setPlaying } = sheet;
  const ctl = kit.controls, cvs = kit.renderer.domElement, stage = document.getElementById('stage');
  const CYC = mech.cycle;
  const steps = Math.max(1, (mech.phases?.length || 1) + (mech.chart?.markers?.length || 0));
  const perPx = CYC / (steps * 500);                      // 5 wheel clicks of 100 px per step
  const perTouchPx = CYC / (steps * 80);                  // 80 px of swipe per step
  ctl.enablePan = true; ctl.screenSpacePanning = true; ctl.zoomSpeed = 1.2;
  const home = ctl.target.clone();
  let to = null;
  const goTo = (d) => { setPlaying(false); state.tween = null; to = Math.min(CYC - 0.01, Math.max(0, (to ?? state.theta) + d)); };

  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); return; }   // OrbitControls zooms; stop browser page zoom
    e.preventDefault(); e.stopPropagation();
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    goTo(dy * perPx);
  }, { capture: true, passive: false });

  let last = performance.now();
  (function ease(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (to !== null) {
      if (state.playing || state.tween || state.scrubbing) to = null;
      else {
        state.theta += (to - state.theta) * Math.min(1, dt * 9);
        if (Math.abs(to - state.theta) < 0.01) { state.theta = to; to = null; }
      }
    }
    requestAnimationFrame(ease);
  })(last);

  const recentre = () => {
    const off = kit.camera.position.clone().sub(ctl.target);
    ctl.target.copy(home); kit.camera.position.copy(home).add(off);
  };
  cvs.addEventListener('dblclick', recentre);

  // touch: the first 8 px of a one-finger drag decide between building (vertical) and turning (sideways)
  const touches = new Set();
  let mode = null, lastY = 0, start = null, lastTap = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    touches.add(e.pointerId);
    if (touches.size === 1) { mode = 'pending'; start = { x: e.clientX, y: e.clientY, t: performance.now() }; lastY = e.clientY; } else mode = 'multi';
  }, { capture: true });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch' || !touches.has(e.pointerId) || touches.size !== 1 || !start) return;
    if (mode === 'pending') {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) < 8) { e.stopPropagation(); return; }
      mode = Math.abs(dy) > Math.abs(dx) ? 'build' : 'orbit'; lastY = e.clientY;
    }
    if (mode === 'build') { e.stopPropagation(); goTo((lastY - e.clientY) * perTouchPx); lastY = e.clientY; }
  }, { capture: true });
  const end = (e) => {
    if (e.pointerType !== 'touch') return;
    touches.delete(e.pointerId);
    if (e.type === 'pointerup' && mode === 'pending' && start && performance.now() - start.t < 250) {
      const now = performance.now();
      if (now - lastTap < 320) { recentre(); lastTap = 0; } else lastTap = now;
    }
    if (!touches.size) mode = null;
  };
  stage.addEventListener('pointerup', end, { capture: true });
  stage.addEventListener('pointercancel', end, { capture: true });

  const touchUI = matchMedia('(hover: none)').matches;
  const hint = document.createElement('span');
  hint.className = 'mouse-hint' + (touchUI ? ' touch' : '');
  hint.innerHTML = touchUI
    ? '<b>Swipe up/down</b> assemble · <b>Drag sideways</b> turn · <b>Pinch</b> zoom · <b>Two fingers</b> move · <b>Double-tap</b> recentre'
    : '<b>Scroll</b> assemble · <b>Shift+drag</b> move · <b>Ctrl+scroll</b> zoom · <b>Double-click</b> recentre';
  const css = document.createElement('style');
  css.textContent = '.mouse-hint{font:400 11px/1.3 "Geist Mono",monospace;color:#7b8494;margin-right:14px;white-space:nowrap}.mouse-hint b{font-weight:500;color:#4a5263}'
    + '@media (max-width:1100px){.mouse-hint:not(.touch){display:none}}'
    + '.mouse-hint.touch{white-space:normal;display:block;margin:6px 0 0}';
  document.head.appendChild(css);
  const fl = document.querySelector('.fl-hint');          // float layout: hint sits in the bottom bar
  const bar = fl || (touchUI ? (document.querySelector('.fig-head') || document.querySelector('.topbar')) : (document.querySelector('.topbar .toggles') || document.querySelector('.fig-head .status')));
  touchUI || fl ? bar?.appendChild(hint) : bar?.prepend(hint);
}
