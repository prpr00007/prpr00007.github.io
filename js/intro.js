/*
 * Intro: a beige late-90s CRT + keyboard sitting in the field. Its royal-blue
 * screen types out boot text, then the camera dives into the screen and it
 * dissolves into the desktop (~3s).
 * OS.intro = { play(), replay(), skip(), playing() }
 * Events: intro:start, intro:done.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;

  /* ── The computer (SVG, viewBox 520 × 440) ───────────── */

  const r1 = n => Math.round(n * 10) / 10;
  const st = (o, v, a = 1) => `<stop offset="${o}" style="stop-color:var(--${v})"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function keyboard() {
    // top face: back edge 128→396 at y362, front edge 92→432 at y404
    const xl = y => 128 - (y - 362) / 42 * 36, xr = y => 396 + (y - 362) / 42 * 36;
    const at = (u, y) => r1(xl(y) + (xr(y) - xl(y)) * u);
    let keys = '';
    const quad = (u0, u1, y0, y1) => `M${at(u0, y0)} ${y0}L${at(u1, y0)} ${y0}L${at(u1, y1)} ${y1}L${at(u0, y1)} ${y1}Z`;
    for (let r = 0; r < 5; r++) {
      const y0 = r1(366 + r * 7.4), y1 = r1(y0 + 5.6);
      if (r < 4) {
        for (let c = 0; c < 14; c++) { const u0 = .03 + c * .74 / 14; keys += quad(u0, u0 + .74 / 14 - .007, y0, y1); }
      } else {
        keys += quad(.03, .17, y0, y1) + quad(.18, .58, y0, y1) + quad(.59, .77, y0, y1);
      }
      for (let c = 0; c < 4; c++) { const u0 = .8 + c * .045; keys += quad(u0, u0 + .038, y0, y1); }
    }
    return keys;
  }

  function coil() {
    // a coiled cord from the back of the keyboard out into the grass
    const P = [[146, 363], [96, 352], [64, 392], [6, 404]];
    const B = t => { const m = 1 - t; return [0, 1].map(k => m * m * m * P[0][k] + 3 * m * m * t * P[1][k] + 3 * m * t * t * P[2][k] + t * t * t * P[3][k]); };
    let d = '';
    for (let i = 0, n = 220; i <= n; i++) {
      const t = i / n, p = B(t), q = B(Math.min(1, t + .004)), o = B(Math.max(0, t - .004));
      let tx = q[0] - o[0], ty = q[1] - o[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const ph = t * 30 * Math.PI * 2, a = Math.sin(ph) * 3.6, b = Math.cos(ph) * 2.2;
      d += (i ? 'L' : 'M') + r1(p[0] - ty * a + tx * b) + ' ' + r1(p[1] + tx * a + ty * b);
    }
    return d;
  }

  function tufts() {
    const R = rng(55);
    let dark = '', light = '';
    const row = (x0, x1, y, n, hmax) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + R() * (x1 - x0), h = 4 + R() * hmax, w = 1.4 + R() * 1.8, lean = (R() - .5) * 10, yy = y + R() * 5;
        const p = `M${r1(x - w / 2)} ${r1(yy)}Q${r1(x + lean * .3)} ${r1(yy - h * .6)} ${r1(x + lean)} ${r1(yy - h)}Q${r1(x + lean * .4 + w * .3)} ${r1(yy - h * .5)} ${r1(x + w / 2)} ${r1(yy)}Z`;
        if (R() < .55) dark += p; else light += p;
      }
    };
    row(80, 440, 352, 70, 12);
    row(70, 450, 416, 90, 16);
    row(0, 520, 432, 80, 22);
    return `<path d="${light}" style="fill:var(--ground-1)"/><path d="${dark}" style="fill:var(--ground-3)"/>`;
  }

  const CRT_SVG = () => `
<svg class="crt-art" viewBox="0 0 520 440" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="icFront" x1="0" y1="0" x2="0" y2="1">${st(0, 'beige-1')}${st(1, 'beige-2')}</linearGradient>
    <linearGradient id="icTop" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fffbef"/>${st(1, 'beige-2')}</linearGradient>
    <linearGradient id="icRec" x1="0" y1="0" x2="0" y2="1">${st(0, 'beige-3')}${st(.35, 'beige-2')}${st(1, 'beige-1')}</linearGradient>
    <linearGradient id="icSide" x1="0" y1="0" x2="1" y2="0">${st(0, 'beige-2')}${st(1, 'beige-3')}</linearGradient>
    <linearGradient id="icKb" x1="0" y1="0" x2="0" y2="1">${st(0, 'beige-2')}${st(1, 'beige-1')}</linearGradient>
    <linearGradient id="icEdge" x1="0" y1="0" x2="0" y2="1">${st(0, 'beige-2')}${st(1, 'beige-3')}</linearGradient>
    <radialGradient id="icSh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#061803" stop-opacity=".62"/><stop offset=".6" stop-color="#061803" stop-opacity=".3"/><stop offset="1" stop-color="#061803" stop-opacity="0"/></radialGradient>
    <radialGradient id="icLedG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7dff8e" stop-opacity=".9"/><stop offset="1" stop-color="#7dff8e" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="262" cy="404" rx="262" ry="34" fill="url(#icSh)"/>
  <ellipse cx="262" cy="356" rx="196" ry="12" fill="url(#icSh)"/>

  <!-- cable from the monitor's back down into the grass -->
  <path d="M382 210C430 214 446 270 462 330S500 392 520 398" fill="none" stroke="#6f6754" stroke-width="4" stroke-linecap="round"/>

  <!-- desktop case -->
  <path d="M96 300L424 300L406 280L114 280Z" fill="url(#icTop)" style="stroke:var(--beige-3)" stroke-width=".8"/>
  <rect x="96" y="300" width="328" height="50" fill="url(#icFront)" style="stroke:var(--beige-3)" stroke-width="1"/>
  <path d="M97 301.5H423" stroke="#fffbef" stroke-opacity=".8"/>
  <rect x="98" y="349" width="324" height="4" fill="#5b5442" opacity=".7"/>
  <path d="M112 312v26M118 312v26M124 312v26M130 312v26M136 312v26M142 312v26M148 312v26" style="stroke:var(--beige-3)" stroke-width="2"/>
  <rect x="176" y="318" width="64" height="11" style="fill:var(--beige-2);stroke:var(--beige-3)" stroke-width=".8"/>
  <text x="208" y="326.2" text-anchor="middle" font-size="6.4" font-family="IBM Plex Mono, monospace" fill="#6b6250" letter-spacing=".6">PRABU·2000</text>
  <rect x="256" y="316" width="16" height="16" style="fill:var(--beige-1);stroke:var(--beige-3)" stroke-width="1"/>
  <circle class="crt-led2" cx="282" cy="324" r="2" fill="#ffb347"/>
  <rect x="300" y="310" width="106" height="28" style="fill:var(--beige-2);stroke:var(--beige-3)" stroke-width=".9"/>
  <rect x="309" y="318" width="88" height="6" rx="1" fill="#29241b"/>
  <path d="M309 318.6h88" stroke="#000" stroke-opacity=".5"/>
  <rect x="384" y="328" width="13" height="5" style="fill:var(--beige-3)"/>
  <rect x="310" y="329" width="7" height="3" fill="#3e6b34"/>

  <!-- monitor -->
  <path d="M200 282L320 282L332 266L188 266Z" style="fill:var(--beige-2);stroke:var(--beige-3)" stroke-width=".8"/>
  <path d="M136 42L384 42L360 14L160 14Z" fill="url(#icTop)" style="stroke:var(--beige-3)" stroke-width=".8"/>
  <path d="M190 24h140M184 30h152" style="stroke:var(--beige-3)" stroke-width="1.4" opacity=".55"/>
  <path d="M384 42L360 14L366 20L392 50Z" fill="url(#icSide)"/>
  <rect x="128" y="40" width="264" height="232" rx="16" fill="url(#icFront)" style="stroke:var(--beige-3)" stroke-width="1.2"/>
  <rect x="130.5" y="42.5" width="259" height="227" rx="14" fill="none" stroke="#fffbef" stroke-opacity=".7"/>
  <rect x="146" y="56" width="228" height="180" rx="20" fill="url(#icRec)"/>
  <rect x="152" y="62" width="216" height="168" rx="16" fill="#26231c"/>
  <rect x="158" y="67" width="204" height="156" rx="14" fill="#0c1878"/>
  <circle cx="164" cy="252" r="4" style="fill:var(--beige-2);stroke:var(--beige-3)"/>
  <circle cx="178" cy="252" r="4" style="fill:var(--beige-2);stroke:var(--beige-3)"/>
  <path d="M220 249h80M220 254h80M220 259h80" style="stroke:var(--beige-2)" stroke-width="2"/>
  <circle cx="334" cy="253" r="7" fill="url(#icLedG)" class="crt-led-glow"/>
  <circle class="crt-led" cx="334" cy="253" r="2.3" fill="#2a4a2a"/>
  <circle cx="354" cy="253" r="6.5" style="fill:var(--beige-2);stroke:var(--beige-3)" stroke-width="1"/>
  <circle cx="354" cy="253" r="3.5" style="fill:var(--beige-1)"/>

  <!-- keyboard -->
  <path d="${coil()}" fill="none" stroke="#6f6754" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="${coil()}" fill="none" stroke="#fffbef" stroke-opacity=".35" stroke-width=".8" transform="translate(-.6 -.7)"/>
  <ellipse cx="262" cy="414" rx="196" ry="9" fill="#061803" opacity=".4"/>
  <path d="M128 362L396 362L432 404L92 404Z" fill="url(#icKb)" style="stroke:var(--beige-3)" stroke-width="1"/>
  <path d="M92 404L432 404L432 414L92 414Z" fill="url(#icEdge)"/>
  <path d="${keyboard()}" style="fill:var(--beige-1);stroke:var(--beige-3)" stroke-width=".7"/>
  <circle cx="404" cy="365.5" r="1.1" fill="#3e6b34"/><circle cx="410" cy="365.5" r="1.1" fill="#3e6b34"/>

  <!-- the grass it sits in -->
  ${tufts()}
</svg>`;

  /* ── State ──────────────────────────────────────────── */

  let timers = [];
  let running = false;
  let waiting = false;             // boot text finished; waiting for a key / tap
  let onKey = null;
  let onTap = null;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const root = () => document.getElementById('intro');

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function cleanup(done = true) {
    clearTimers();
    const wasRunning = running;
    running = false;
    const host = root();
    if (onKey) { removeEventListener('keydown', onKey, true); onKey = null; }
    if (!host) return;
    if (onTap) { host.removeEventListener('pointerdown', onTap); onTap = null; }
    host.getAnimations?.().forEach(a => a.cancel());
    host.innerHTML = '';
    host.className = '';
    host.style.opacity = '';
    host.removeAttribute('data-theme');
    host.setAttribute('aria-hidden', 'true');
    host.removeAttribute('role');
    host.removeAttribute('aria-label');
    if (!done) return;
    try { OS.settings.set('introSeen', true); } catch {}
    if (wasRunning) OS.emit('intro:done');
  }

  function fadeOut(ms) {
    const host = root();
    if (!host) { cleanup(); return; }
    host.classList.add('intro-fading');
    // WAAPI so the crossfade survives the global reduced-motion CSS override
    const anim = host.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
    if (anim) anim.onfinish = () => cleanup();
    later(ms + 120, () => cleanup());   // fallback if the animation is throttled
  }

  // Camera dive: scale the whole world so the CRT screen fills the viewport.
  function zoomIn() {
    const host = root();
    const cam = host && host.querySelector('.intro-cam');
    const scr = host && host.querySelector('.crt-screen');
    if (!cam || !scr) return;
    const r = scr.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const vw = innerWidth, vh = innerHeight;
    const s = Math.max(vw / r.width, vh / r.height) * 1.08;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    host.classList.add('intro-zoom');
    cam.style.transform = `translate3d(${vw / 2 - s * cx}px, ${vh / 2 - s * cy}px, 0) scale(${s})`;
  }

  function bootLines() {
    const first = String(OS.SITE?.name || 'Prabu').split(/\s+/)[0].toUpperCase();
    return [
      `${first} OS v2.0`,
      '(c) 1999-2026  dream systems',
      '',
      'checking memory .... ∞ OK',
      'mounting /projects .. ok',
      'mounting /music ..... ok',
      'loading dreams ...',
      '',
      matchMedia('(pointer: coarse)').matches ? 'tap to enter' : 'press any key',
    ];
  }

  // Types the boot text out line by line, with a short pause on each newline.
  function typeOut(pre, text, t0, cps = 5, step = 26, pause = 60) {
    let i = 0, t = t0;
    while (i < text.length) {
      let j = Math.min(text.length, i + cps);
      const nl = text.indexOf('\n', i);
      if (nl !== -1 && nl < j) j = nl + 1;
      const end = j;
      later(t, () => { pre.textContent = text.slice(0, end); });
      t += step + (text[end - 1] === '\n' ? pause : 0);
      i = j;
    }
    return t;
  }

  function build() {
    const host = root();
    if (!host) return null;
    host.innerHTML = '';
    host.className = 'intro-playing';
    host.dataset.theme = 'field';          // the intro always plays in the field
    host.removeAttribute('aria-hidden');
    host.setAttribute('role', 'status');
    host.setAttribute('aria-label', 'Starting up');

    const cam = OS.el('div', 'intro-cam');
    const bg = OS.wallpaper?.build ? OS.wallpaper.build('field', { lite: true, still: true, scoped: true }) : OS.el('div', 'intro-fallback-bg');
    bg.classList.add('intro-bg');
    cam.appendChild(bg);

    const stage = OS.el('div', 'intro-stage');
    stage.innerHTML =
      `<div class="crt">${CRT_SVG()}
        <div class="crt-screen">
          <pre class="crt-text"></pre>
          <div class="crt-scan"></div>
          <div class="crt-glass"></div>
        </div>
      </div>`;
    cam.appendChild(stage);
    host.appendChild(cam);

    const skipBtn = OS.el('button', 'btn intro-skip', 'Skip <span aria-hidden="true">&#9656;&#9656;</span>');
    skipBtn.type = 'button';
    skipBtn.addEventListener('click', e => { e.stopPropagation(); skip(); });
    host.appendChild(skipBtn);
    // a click / tap anywhere on the scene enters
    onTap = e => { if (!skipBtn.contains(e.target)) enter(); };
    host.addEventListener('pointerdown', onTap);

    onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); skip(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === ' ' || (e.key && e.key.length === 1)) { e.preventDefault(); enter(); }   // "press any key"
    };
    addEventListener('keydown', onKey, true);
    return host;
  }

  function run() {
    cleanup(false);                  // cancel any run in progress
    const host = build();
    if (!host) return;
    running = true;
    waiting = false;
    OS.emit('intro:start');

    const pre = host.querySelector('.crt-text');
    const text = bootLines().join('\n');

    if (OS.reduceMotion()) {
      if (pre) pre.textContent = text;
      host.classList.add('intro-on', 'intro-power', 'intro-done-typing');
      waiting = true;
      return;
    }
    void host.offsetWidth;           // flush styles (rAF would stall in a background tab)
    later(30, () => host.classList.add('intro-on'));
    later(260, () => host.classList.add('intro-power'));
    const typed = pre ? typeOut(pre, text, 420) : 1800;
    later(typed + 60, () => {
      host.classList.add('intro-done-typing');
      waiting = true;
      // If the browser paused the fade-in (e.g. a background tab), make sure the CRT is showing by the prompt.
      host.querySelector('.crt')?.getAnimations?.().forEach(a => { try { a.finish(); } catch {} });
    });
  }

  // The visitor pressed a key or tapped: chime, dive into the screen, reveal the desktop.
  // Before the boot text finishes, the first press just finishes it.
  function enter() {
    if (!running) return;
    const host = root();
    if (!host || host.classList.contains('intro-fading') || host.classList.contains('intro-zoom')) return;
    if (!waiting) {
      clearTimers();
      const pre = host.querySelector('.crt-text');
      if (pre) pre.textContent = bootLines().join('\n');
      host.classList.add('intro-on', 'intro-power', 'intro-done-typing');
      waiting = true;
      return;
    }
    waiting = false;
    clearTimers();
    try { OS.sound.unlock?.(); OS.sound.play('startup'); } catch {}
    if (OS.reduceMotion()) { fadeOut(450); return; }
    zoomIn();
    later(420, () => fadeOut(560));
  }

  function skip() {
    if (!running) return;
    clearTimers();
    later(1500, () => { if (running) cleanup(); });
    const host = root();
    if (host && !host.classList.contains('intro-fading')) fadeOut(220);
  }

  // Plays on every page load (Skip / any key still cuts it short).
  function play() {
    run();
  }

  OS.intro = { play, replay: run, skip, playing: () => running };
})();
