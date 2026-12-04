/*
 * Brick — the breakout game from the iPod site, in a terminal window.
 * Colours come from the theme tokens and refresh on `settings:theme`.
 * Logical width is fixed (LW); logical height follows the canvas aspect ratio.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;
  const { el, clamp } = OS;

  const LW = 320;
  const PIXEL = '"VT323", "IBM Plex Mono", monospace';
  const MONO = '"IBM Plex Mono", Menlo, monospace';
  const rowColor = (c, r) => [c.riso, c.hi, c.beige1, c.chrome2, c.fg, c.dim][r % 6];

  function open() {
    if (!OS.wm?.open) { console.warn('Brick: window manager unavailable'); return null; }

    const root = el('div', 'brk-root');
    const cv = el('canvas', 'brk-canvas');
    cv.setAttribute('aria-label', 'Brick game. Move with the mouse or arrow keys; click or Space to launch; P to pause.');
    cv.tabIndex = 0;
    root.appendChild(cv);
    const ctx = cv.getContext('2d');

    const keys = { l: false, r: false };
    let LH = 260, raf = 0, last = 0, s = null, closed = false;
    let C = {
      bg: '#1530c8', fg: '#f3f6ff', dim: '#9db1ff', hi: '#7dfcff', riso: '#ff3b5c',
      chrome1: '#ffffff', chrome2: '#9fb6d9', chrome3: '#3a4f78', beige1: '#ece4cf', beige2: '#cfc4a6', beige3: '#9d9378',
    };
    const sparks = [];

    function readColors() {
      const cs = getComputedStyle(document.documentElement);
      const g = (v, d) => cs.getPropertyValue(v).trim() || d;
      C = {
        bg: g('--term-bg', C.bg), fg: g('--term-fg', C.fg), dim: g('--term-dim', C.dim), hi: g('--term-hi', C.hi), riso: g('--riso', C.riso),
        chrome1: g('--chrome-1', C.chrome1), chrome2: g('--chrome-2', C.chrome2), chrome3: g('--chrome-3', C.chrome3),
        beige1: g('--beige-1', C.beige1), beige2: g('--beige-2', C.beige2), beige3: g('--beige-3', C.beige3),
      };
      if (s) for (const br of s.bricks) br.color = rowColor(C, br.row);
    }

    function resize() {
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      LH = Math.max(160, (LW * r.height) / r.width);
      const k = cv.width / LW;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      if (s) { clampPaddle(); draw(); }
    }

    function buildBricks() {
      const cols = 8, gap = 4, bw = (LW - gap * (cols + 1)) / cols, bh = 11;
      const rowsN = Math.min(6, 4 + Math.min(2, s.level - 1));
      s.bricks = [];
      for (let r = 0; r < rowsN; r++) {
        for (let c = 0; c < cols; c++) {
          s.bricks.push({ x: gap + c * (bw + gap), y: 26 + r * (bh + gap), w: bw, h: bh, row: r, color: rowColor(C, r), alive: true });
        }
      }
    }
    function resetBall() {
      s.ball = { x: s.px, y: 0, vx: 0, vy: 0, r: 3.6, stuck: true, speed: 170 + 20 * (s.level - 1) };
    }
    function newGame() {
      s = { score: 0, lives: 3, level: 1, paused: false, over: false, px: LW / 2, pw: 56 };
      buildBricks();
      resetBall();
    }
    const clampPaddle = () => { s.px = clamp(s.px, s.pw / 2, LW - s.pw / 2); };
    const blip = () => OS.sound?.play?.('click');

    function burst(br) {
      if (OS.reduceMotion?.()) return;
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 60;
        sparks.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, color: br.color });
      }
    }

    function step(dt) {
      const py = LH - 14, b = s.ball;
      if (keys.l) s.px -= 260 * dt;
      if (keys.r) s.px += 260 * dt;
      clampPaddle();
      if (b.stuck) { b.x = s.px; b.y = py - b.r - 1; return; }

      const n = Math.ceil((b.speed * dt) / 2), h = dt / n;
      for (let k = 0; k < n; k++) {
        b.x += b.vx * h;
        b.y += b.vy * h;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > LW - b.r) { b.x = LW - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < 18 + b.r) { b.y = 18 + b.r; b.vy = Math.abs(b.vy); }

        if (b.vy > 0 && b.y + b.r >= py && b.y + b.r <= py + 8 &&
            b.x >= s.px - s.pw / 2 - b.r && b.x <= s.px + s.pw / 2 + b.r) {
          const ang = clamp((b.x - s.px) / (s.pw / 2), -1, 1) * 1.05;
          b.vx = b.speed * Math.sin(ang);
          b.vy = -b.speed * Math.cos(ang);
          b.y = py - b.r;
          blip();
        }

        for (const br of s.bricks) {
          if (!br.alive) continue;
          if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
            br.alive = false;
            s.score += 10 * s.level;
            burst(br);
            const ox = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
            const oy = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
            if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy;
            blip();
            break;
          }
        }

        if (b.y - b.r > LH) {
          if (--s.lives <= 0) s.over = true;
          resetBall();
          break;
        }
      }
      if (s.bricks.every(x => !x.alive)) { s.level++; buildBricks(); resetBall(); }
    }

    function stepSparks(dt) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt;
        if (p.life <= 0) sparks.splice(i, 1);
      }
    }

    function drawBrick(br) {
      const { x, y, w, h, color } = br;
      const X = Math.round(x * 2) / 2, Y = Math.round(y * 2) / 2;
      ctx.fillStyle = 'rgba(0,0,0,.35)';            // hard offset shadow
      ctx.fillRect(X + 1.5, Y + 1.5, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(X, Y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.65)';      // 1px light top edge
      ctx.fillRect(X, Y, w, 0.75);
      ctx.fillStyle = 'rgba(0,0,0,.28)';            // darker bottom edge
      ctx.fillRect(X, Y + h - 0.75, w, 0.75);
    }

    // A boxy terminal panel with a title cut into the top border.
    function panel(cx, cy, w, h, title) {
      const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(x + 4, y + 4, w, h);
      ctx.fillStyle = C.bg;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = C.fg;
      ctx.lineWidth = 0.75;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
      ctx.font = `14px ${PIXEL}`;
      const tw = ctx.measureText(title).width + 10;
      ctx.fillStyle = C.bg;
      ctx.fillRect(cx - tw / 2, y - 1, tw, 5);
      ctx.fillStyle = C.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, cx, y + 1.5);
    }

    function draw() {
      // deep terminal backdrop + faint grid
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, LW, LH);
      ctx.fillStyle = 'rgba(0,0,0,.42)';
      ctx.fillRect(0, 0, LW, LH);
      ctx.fillStyle = C.fg;
      ctx.globalAlpha = 0.07;
      for (let x = 0; x <= LW; x += 16) ctx.fillRect(x, 18, 0.5, LH);
      for (let y = 18; y <= LH; y += 16) ctx.fillRect(0, y, LW, 0.5);
      ctx.globalAlpha = 0.22;
      for (let x = 0; x <= LW; x += 64) for (let y = 18; y <= LH; y += 64) { ctx.fillRect(x - 2, y, 4.5, 0.5); ctx.fillRect(x, y - 2, 0.5, 4.5); }
      ctx.globalAlpha = 1;

      // HUD strip
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, LW, 18);
      ctx.fillStyle = C.fg;
      ctx.fillRect(0, 17.5, LW, 0.5);
      ctx.font = `13px ${PIXEL}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(`SCORE ${String(s.score).padStart(4, '0')}`, 6, 9.5);
      ctx.textAlign = 'center';
      ctx.fillText(`LVL ${s.level}`, LW / 2, 9.5);
      ctx.textAlign = 'right';
      ctx.fillStyle = C.riso;
      ctx.fillText('♥'.repeat(Math.max(0, s.lives)), LW - 6, 9.5);
      ctx.fillStyle = C.dim;
      ctx.fillText('♡'.repeat(Math.max(0, 3 - s.lives)), LW - 6 - ctx.measureText('♥'.repeat(Math.max(0, s.lives))).width, 9.5);

      for (const br of s.bricks) if (br.alive) drawBrick(br);

      for (const p of sparks) {
        ctx.globalAlpha = clamp(p.life * 2, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
      }
      ctx.globalAlpha = 1;

      // paddle: beige plastic bar with a chrome top edge
      const py = LH - 14, px = s.px - s.pw / 2, ph = 6;
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(px + 2, py + 2, s.pw, ph);
      ctx.fillStyle = C.beige1;
      ctx.fillRect(px, py, s.pw, ph);
      ctx.fillStyle = C.chrome1;
      ctx.fillRect(px, py, s.pw, 1);
      ctx.fillStyle = C.beige3;
      ctx.fillRect(px, py + ph - 1.25, s.pw, 1.25);
      ctx.fillStyle = C.beige2;
      for (let gx = px + 6; gx < px + s.pw - 5; gx += 4) ctx.fillRect(gx, py + 2.25, 1.5, 1.5); // vent slots
      ctx.fillStyle = C.riso;
      ctx.fillRect(px + s.pw - 5, py + 2.25, 2, 1.5);                                         // power LED

      // ball: tiny chrome sphere (sky above, ground below, a hot highlight)
      const b = s.ball;
      const bg = ctx.createLinearGradient(0, b.y - b.r, 0, b.y + b.r);
      bg.addColorStop(0, C.chrome1);
      bg.addColorStop(0.48, C.chrome2);
      bg.addColorStop(0.52, C.chrome3);
      bg.addColorStop(1, C.chrome2);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.38, b.y - b.r * 0.4, b.r * 0.32, 0, Math.PI * 2);
      ctx.fill();

      const touch = matchMedia('(pointer: coarse)').matches;
      const msg = s.over ? ['GAME OVER', `score ${String(s.score).padStart(4, '0')} · ${touch ? 'tap' : 'click'} to play again`]
        : s.paused ? ['PAUSED', `${touch ? 'tap' : 'click or space'} to resume`]
        : b.stuck ? ['', touch ? '> drag to move · tap to launch' : '> mouse or ← → to move · click or space to launch'] : null;
      if (msg) {
        if (msg[0]) {
          panel(LW / 2, LH / 2 - 2, 206, 50, s.over ? "┤ BRICK.EXE · HALT ├" : "┤ BRICK.EXE · WAIT ├");
          ctx.fillStyle = C.fg;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `22px ${PIXEL}`;
          ctx.fillText(msg[0], LW / 2, LH / 2 - 8);
          ctx.fillStyle = C.dim;
          ctx.font = `7.5px ${MONO}`;
          ctx.fillText(msg[1], LW / 2, LH / 2 + 10);
        } else {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `7.5px ${MONO}`;
          ctx.fillStyle = C.fg;
          const blink = OS.reduceMotion?.() || Math.floor(performance.now() / 530) % 2 === 0;
          ctx.fillText(msg[1] + (blink ? ' _' : '  '), LW / 2, LH / 2 + 34);
        }
      }
    }

    function loop(t) {
      raf = 0;
      if (closed) return;
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.033, (t - last) / 1000) : 0;
      last = t;
      if (!s.paused && !s.over) step(dt);
      stepSparks(dt);
      draw();
    }
    function start() { if (!raf && !closed) { last = 0; raf = requestAnimationFrame(loop); } }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; keys.l = keys.r = false; }

    function pause() {
      if (s && !s.over && !s.ball.stuck) s.paused = true;
      keys.l = keys.r = false;
    }
    function action() {
      if (s.over) newGame();
      else if (s.paused) s.paused = false;
      else if (s.ball.stuck) {
        const ang = Math.random() * 0.8 - 0.4;
        Object.assign(s.ball, { stuck: false, vx: s.ball.speed * Math.sin(ang), vy: -s.ball.speed * Math.cos(ang) });
      } else s.paused = true;
    }

    /* Pointer */
    const pointerX = e => {
      const r = cv.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * LW;
    };
    let down = null;
    cv.addEventListener('pointermove', e => {
      if (!s || s.paused || s.over) return;
      if (e.pointerType !== 'mouse' && !down) return;
      s.px = pointerX(e); clampPaddle();
    });
    cv.addEventListener('pointerdown', e => {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType };
      if (e.pointerType !== 'mouse') {
        cv.setPointerCapture?.(e.pointerId);
        if (!s.paused && !s.over) { s.px = pointerX(e); clampPaddle(); }
      }
      cv.focus({ preventScroll: true });
    });
    cv.addEventListener('pointerup', e => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const isTap = moved < 10 && performance.now() - down.t < 400;
      // Touch: a tap launches/resumes but a drag never pauses.
      if (isTap && !(down.type !== 'mouse' && !s.ball.stuck && !s.paused && !s.over)) action();
      down = null;
    });
    cv.addEventListener('pointercancel', () => { down = null; });

    /* Keys */
    function onKey(e, isDown) {
      if (!s) return false;
      if (e.key === 'ArrowLeft') { keys.l = isDown; return true; }
      if (e.key === 'ArrowRight') { keys.r = isDown; return true; }
      if (!isDown) return e.key === ' ' || e.key === 'p' || e.key === 'P';
      if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter') { action(); return true; }
      if (e.key === 'p' || e.key === 'P') { if (!s.over && !s.ball.stuck) s.paused = !s.paused; return true; }
      return false;
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(cv);
    const offTheme = OS.on('settings:theme', () => requestAnimationFrame(() => { readColors(); if (s && !raf) draw(); }));
    let offMin = null;

    function cleanup() {
      closed = true;
      stop();
      ro?.disconnect();
      offTheme?.();
      offMin?.();
    }

    const win = OS.wm.open({
      key: 'brick',
      title: 'Brick',
      icon: 'game',
      look: 'terminal',
      width: 520, height: 420, minWidth: 280, minHeight: 240,
      resizable: true,
      className: 'win-brick',
      content: root,
      scroll: false,
      onClose: cleanup,
      onResize: resize,
      onBlur: pause,
      onKey,
    });
    if (win && win.body && !win.body.contains(root)) { cleanup(); return win; }

    const offs = [
      OS.on('wm:minimize', w => { if (w === win) { pause(); stop(); } }),
      OS.on('wm:restore', w => { if (w === win) start(); }),
    ];
    offMin = () => offs.forEach(f => f?.());

    try { document.fonts?.load?.(`13px ${PIXEL}`).catch(() => {}); } catch (e) { /* ignore */ }
    readColors();
    newGame();
    requestAnimationFrame(() => { resize(); start(); });
    return win;
  }

  OS.registerApp('brick', { open });
})();
