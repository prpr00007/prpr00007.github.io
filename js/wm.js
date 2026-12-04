/*
 * Window manager: boxy terminal / stained-paper windows inside #windows.
 * API: OS.wm.open(opts) → win, OS.wm.list(), OS.wm.focused(), OS.wm.closeAll()
 *   opts.look: 'terminal' (default) | 'paper'
 * Extras: OS.wm.setOrigin(elOrRect), OS.wm.unfocus(), OS.wm.iconHTML(name), OS.wm.area()
 */
(() => {
  const OS = window.OS;
  const { el, clamp } = OS;

  const root = () => document.getElementById('windows');
  const wins = [];            // open windows, oldest first
  let zTop = 1;
  let cascadeN = 0;
  let uid = 0;
  let focusedWin = null;
  let pendingOrigin = null;
  let phone = OS.isPhone();

  const motion = () => !OS.reduceMotion();
  const play = name => { try { OS.sound?.play?.(name); } catch {} };
  const cssPx = (name, fallback) => {
    const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    return Number.isFinite(v) ? v : fallback;
  };

  // Icon markup with a glossy placeholder if icons.js hasn't registered anything.
  function iconHTML(name) {
    let svg = '';
    try { svg = OS.icon(name); } catch {}
    return svg || '<span class="icon-ph" aria-hidden="true"></span>';
  }

  // Usable area between menubar and launcher.
  function area() {
    const top = cssPx('--menubar-h', 26);
    const launcherEl = document.getElementById('launcher');
    const lh = launcherEl && getComputedStyle(launcherEl).display !== 'none' ? cssPx('--launcher-h', 64) : 0;
    return { x: 0, y: top, w: innerWidth, h: Math.max(120, innerHeight - top - lh) };
  }

  function rectOf(src) {
    if (!src) return null;
    if (src instanceof Element) {
      if (!src.isConnected) return null;
      const r = src.getBoundingClientRect();
      return r.width || r.height ? r : null;
    }
    if (typeof src.left === 'number' || typeof src.x === 'number') {
      const left = src.left ?? src.x, top = src.top ?? src.y;
      return { left, top, width: src.width || 0, height: src.height || 0 };
    }
    return null;
  }

  // Offset from the window's centre to a source rect's centre (for minimize / restore).
  function offsetTo(winEl, src) {
    const r = winEl.getBoundingClientRect();
    const s = rectOf(src);
    if (!s || !r.width) return { dx: 0, dy: 0 };
    return { dx: s.left + s.width / 2 - (r.left + r.width / 2), dy: s.top + s.height / 2 - (r.top + r.height / 2) };
  }

  // Window open: a few frames of sliced, RGB-split signal (fx.js), fallback = quick fade.
  function glitchIn(node) {
    if (!motion()) return Promise.resolve();
    if (OS.fx?.glitch) return OS.fx.glitch(node, { reveal: true });
    return animate(node, [{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
  }

  // Window close: CRT switch-off — collapse to a bright scanline, then to a dot.
  function scanOut(node) {
    return animate(node, [
      { transform: 'none', opacity: 1, filter: 'none' },
      { transform: 'scale(1, .012)', opacity: 1, filter: 'brightness(1.8)', offset: .55 },
      { transform: 'scale(0, .012)', opacity: 0, filter: 'brightness(2)' },
    ], { duration: 230, easing: 'cubic-bezier(.5,0,.6,1)' });
  }

  function animate(node, frames, opts) {
    if (!motion() || !node.animate) return Promise.resolve();
    try {
      const a = node.animate(frames, { easing: 'cubic-bezier(.2,.8,.2,1)', ...opts });
      return a.finished.catch(() => {});
    } catch { return Promise.resolve(); }
  }

  // Faint riso marginalia for paper windows (drawn in currentColor = --riso).
  const PAPER_DECO = `
    <div class="win-deco" aria-hidden="true">
      <svg class="win-deco-tr" viewBox="0 0 150 120" width="150" height="120">
        <path d="M118 10l4.4 9 9.9 1.4-7.2 7 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z" fill="currentColor" opacity=".8"/>
        <path d="M8 96L142 30M40 112L128 4" stroke="currentColor" stroke-width=".8" stroke-dasharray="4 3" fill="none"/>
        <circle cx="74" cy="64" r="2.4" fill="currentColor"/><circle cx="112" cy="46" r="2.4" fill="currentColor"/>
        <text x="66" y="80" font-size="12" font-style="italic" fill="currentColor">A</text>
        <text x="114" y="62" font-size="12" font-style="italic" fill="currentColor">B</text>
      </svg>
      <svg class="win-deco-bl" viewBox="0 0 120 120" width="110" height="110">
        <circle cx="60" cy="60" r="40" stroke="currentColor" stroke-width=".9" fill="none"/>
        <circle cx="60" cy="60" r="22" stroke="currentColor" stroke-width=".6" stroke-dasharray="2 3" fill="none"/>
        <path d="M60 20L95 80H25z" stroke="currentColor" stroke-width=".8" fill="none"/>
        <path d="M60 20V100M10 60H110" stroke="currentColor" stroke-width=".6" stroke-dasharray="4 3" fill="none"/>
        <text x="56" y="14" font-size="11" font-style="italic" fill="currentColor">a</text>
        <text x="98" y="92" font-size="11" font-style="italic" fill="currentColor">b</text>
        <text x="12" y="92" font-size="11" font-style="italic" fill="currentColor">c</text>
        <text x="66" y="116" font-size="9" fill="currentColor">Fig. 6</text>
      </svg>
    </div>`;

  /* ── Window object ─────────────────────────────────── */

  function open(opts = {}) {
    if (opts.key != null) {
      const existing = wins.find(w => w.key === opts.key);
      if (existing) {
        pendingOrigin = null;
        if (existing.minimized) existing.restore();
        existing.focus();
        return existing;
      }
    }

    const id = ++uid;
    const o = { resizable: true, scroll: true, padded: false, width: 520, height: 400, minWidth: 220, minHeight: 120, look: 'terminal', ...opts };
    if (o.look !== 'paper') o.look = 'terminal';
    const winEl = el('div', 'win look-' + o.look + (o.className ? ' ' + o.className : ''));
    winEl.setAttribute('role', 'dialog');
    winEl.setAttribute('aria-label', o.title || 'Window');
    winEl.tabIndex = -1;
    winEl.dataset.winId = id;

    winEl.innerHTML = `
      ${o.look === 'paper' ? PAPER_DECO : ''}
      <div class="win-titlebar">
        <button class="win-back" type="button" aria-label="Back">&lt; BACK</button>
        <div class="win-title"><span class="win-icon">${o.icon ? iconHTML(o.icon) : ''}</span><span class="win-title-text"></span></div>
        <div class="win-buttons">
          <button class="win-btn win-min" type="button" aria-label="Minimize" title="Minimize">[_]</button>
          <button class="win-btn win-max" type="button" aria-label="Maximize" title="Maximize">[□]</button>
          <button class="win-btn win-close" type="button" aria-label="Close" title="Close">[×]</button>
        </div>
      </div>
      <div class="win-main"></div>`;
    const titlebar = winEl.querySelector('.win-titlebar');
    const titleText = winEl.querySelector('.win-title-text');
    const main = winEl.querySelector('.win-main');
    titleText.textContent = o.title || '';

    if (o.toolbar) {
      const tb = el('div', 'win-toolbar');
      tb.append(o.toolbar);
      main.append(tb);
    }
    const body = el('div', 'win-body' + (o.scroll ? ' scroll' : ' noscroll') + (o.padded ? ' padded' : ''));
    if (o.content instanceof Node) body.append(o.content);
    else if (o.content != null) body.innerHTML = o.content;
    main.append(body);
    const status = el('div', 'win-status');
    if (o.status != null) status.textContent = o.status; else status.hidden = true;
    main.append(status);

    if (o.resizable) {
      for (const d of ['n', 's', 'e', 'w', 'se', 'sw', 'ne', 'nw']) {
        const h = el('div', 'win-edge win-edge-' + d);
        h.dataset.dir = d;
        winEl.append(h);
      }
      const grip = el('div', 'win-grip');
      grip.dataset.dir = 'se';
      grip.setAttribute('aria-hidden', 'true');
      winEl.append(grip);
    } else {
      winEl.classList.add('fixed-size');
      winEl.querySelector('.win-max').disabled = true;
    }

    const win = {
      id, el: winEl, body, key: o.key, opts: o, title: o.title || '', icon: o.icon, look: o.look,
      minimized: false, maximized: false, collapsed: false, closed: false,
      geom: null, savedGeom: null,
      setTitle(s) { win.title = String(s ?? ''); titleText.textContent = win.title; winEl.setAttribute('aria-label', win.title); },
      setStatus(s) { if (s == null || s === '') { status.hidden = true; status.textContent = ''; } else { status.hidden = false; status.textContent = s; } },
      close: () => close(win),
      focus: () => focus(win),
      toggleMaximize: () => toggleMaximize(win),
      toggleCollapse: () => toggleCollapse(win),
      minimize: () => minimize(win),
      restore: () => restore(win),
      isFocused: () => focusedWin === win,
    };

    // Buttons
    winEl.querySelector('.win-close').addEventListener('click', () => win.close());
    winEl.querySelector('.win-back').addEventListener('click', () => win.close());
    winEl.querySelector('.win-max').addEventListener('click', () => win.toggleMaximize());
    winEl.querySelector('.win-min').addEventListener('click', () => win.minimize());
    titlebar.addEventListener('dblclick', e => {
      if (phone || e.target.closest('button')) return;
      win.toggleCollapse();
    });
    titlebar.title = 'Double-click to roll up';
    winEl.addEventListener('pointerdown', () => { if (focusedWin !== win) win.focus(); }, true);
    winEl.addEventListener('focusin', () => { if (focusedWin !== win) win.focus(); });

    setupDrag(win, titlebar);
    if (o.resizable) setupResize(win);

    root().append(winEl);
    wins.push(win);

    // Initial geometry: measure chrome, then size content to the preferred size.
    const a = area();
    body.style.height = '0px';
    winEl.style.width = '100px';
    const chrome = winEl.offsetHeight;
    body.style.height = '';
    const w = clamp(o.width, Math.min(o.minWidth, a.w - 16), a.w - 16);
    const h = clamp(o.height + chrome, Math.min(o.minHeight, a.h - 16), a.h - 16);
    // First window opens centred; later ones step down-right from the front window.
    const front = focusedWin && focusedWin !== win && !focusedWin.closed && !focusedWin.minimized ? focusedWin : null;
    let x, y;
    if (front && !front.maximized) {
      x = front.geom.x + 32;
      y = front.geom.y + 28;
      if (x + w > a.w - 8 || y + h > a.y + a.h - 8) { const n = cascadeN++ % 6; x = 40 + n * 32; y = a.y + 16 + n * 28; }
    } else {
      x = Math.round((a.w - w) / 2);
      y = a.y + Math.round((a.h - h) / 2.6);
    }
    x = clamp(x, 8, Math.max(8, a.w - w - 8));
    y = clamp(y, a.y + 8, Math.max(a.y + 8, a.y + a.h - h - 8));
    win.geom = { x, y, w, h };
    applyGeom(win);
    if (phone) winEl.classList.add('sheet');

    focus(win);
    play('open');

    pendingOrigin = null;
    glitchIn(winEl);
    OS.emit('wm:open', win);
    return win;
  }

  function applyGeom(win) {
    const g = win.geom, s = win.el.style;
    s.left = g.x + 'px'; s.top = g.y + 'px'; s.width = g.w + 'px'; s.height = g.h + 'px';
  }

  function callback(win, name) {
    const fn = win.opts[name];
    if (typeof fn === 'function') { try { fn(win); } catch (e) { console.error(e); } }
  }

  /* ── Focus / z-order ───────────────────────────────── */

  function focus(win) {
    if (!win || win.closed) return;
    win.el.style.zIndex = ++zTop;
    if (focusedWin === win) return;
    const prev = focusedWin;
    focusedWin = win;
    if (prev && !prev.closed) { prev.el.classList.remove('focused'); callback(prev, 'onBlur'); }
    win.el.classList.add('focused');
    if (!win.el.contains(document.activeElement)) {
      try { win.el.focus({ preventScroll: true }); } catch {}
    }
    callback(win, 'onFocus');
    OS.emit('wm:focus', win);
  }

  function unfocus() {
    if (!focusedWin) return;
    const prev = focusedWin;
    focusedWin = null;
    prev.el.classList.remove('focused');
    callback(prev, 'onBlur');
  }

  function focusTopmost() {
    const vis = wins.filter(w => !w.minimized && !w.closed);
    if (!vis.length) { focusedWin = null; return; }
    vis.sort((a, b) => (+a.el.style.zIndex) - (+b.el.style.zIndex));
    focus(vis[vis.length - 1]);
  }

  /* ── Close / minimize / restore ────────────────────── */

  async function close(win) {
    if (!win || win.closed) return;
    win.closed = true;
    const i = wins.indexOf(win);
    if (i >= 0) wins.splice(i, 1);
    if (focusedWin === win) { focusedWin = null; win.el.classList.remove('focused'); }
    callback(win, 'onClose');
    play('close');
    OS.emit('wm:close', win);
    focusTopmost();
    win.el.style.pointerEvents = 'none';
    await scanOut(win.el);
    win.el.remove();
  }

  function closeAll() { wins.slice().forEach(w => close(w)); }

  function launcherTarget(win) {
    return document.querySelector(`#launcher [data-win-id="${win.id}"]`) || document.getElementById('launcher');
  }

  async function minimize(win) {
    if (!win || win.closed || win.minimized || phone) return;
    win.minimized = true;
    if (focusedWin === win) { focusedWin = null; win.el.classList.remove('focused'); callback(win, 'onBlur'); }
    OS.emit('wm:minimize', win);      // desktop adds a launcher button first
    play('close');
    const { dx, dy } = offsetTo(win.el, launcherTarget(win));
    await animate(win.el, [
      { transform: 'none', opacity: 1 },
      { transform: 'scale(1, .012)', opacity: 1, offset: .4 },
      { transform: `translate(${dx}px, ${dy}px) scale(.04, .012)`, opacity: 0 },
    ], { duration: 300, easing: 'cubic-bezier(.5,0,.75,0)' });
    if (win.minimized) win.el.classList.add('minimized');
    focusTopmost();
  }

  function restore(win) {
    if (!win || win.closed || !win.minimized) return;
    const target = launcherTarget(win);
    const fromRect = rectOf(target);
    win.minimized = false;
    win.el.classList.remove('minimized');
    focus(win);
    play('open');
    const { dx, dy } = offsetTo(win.el, fromRect);
    animate(win.el, [
      { transform: `translate(${dx}px, ${dy}px) scale(.04, .012)`, opacity: 0 },
      { transform: 'scale(1, .012)', opacity: 1, offset: .55 },
      { transform: 'none', opacity: 1 },
    ], { duration: 280 });
    OS.emit('wm:restore', win);
  }

  /* ── Maximize / collapse ───────────────────────────── */

  function maxGeom() {
    const a = area();
    return { x: a.x, y: a.y, w: a.w, h: a.h };
  }

  function toggleMaximize(win) {
    if (!win || phone || !win.opts.resizable) return;
    if (win.collapsed) toggleCollapse(win);
    const before = win.el.getBoundingClientRect();
    if (win.maximized) {
      win.maximized = false;
      win.geom = win.savedGeom || win.geom;
    } else {
      win.savedGeom = { ...win.geom };
      win.maximized = true;
      win.geom = maxGeom();
    }
    win.el.classList.toggle('maximized', win.maximized);
    applyGeom(win);
    const after = win.el.getBoundingClientRect();
    if (after.width && after.height) {
      const sx = before.width / after.width, sy = before.height / after.height;
      const dx = before.left - after.left, dy = before.top - after.top;
      animate(win.el, [{ transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 220 });
    }
    callback(win, 'onResize');
  }

  function toggleCollapse(win) {
    if (!win || phone) return;
    win.collapsed = !win.collapsed;
    win.el.classList.toggle('collapsed', win.collapsed);
    play(win.collapsed ? 'collapse' : 'expand');
    if (!win.collapsed) callback(win, 'onResize');
  }

  /* ── Drag & resize ─────────────────────────────────── */

  function clampPos(win) {
    const g = win.geom, a = area();
    g.x = clamp(g.x, 80 - g.w, innerWidth - 80);
    g.y = clamp(g.y, a.y, innerHeight - 40);
  }

  function setupDrag(win, bar) {
    bar.addEventListener('pointerdown', e => {
      if (phone || e.button !== 0 || e.target.closest('button')) return;
      if (win.maximized) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, gx = win.geom.x, gy = win.geom.y;
      bar.setPointerCapture?.(e.pointerId);
      win.el.classList.add('dragging');
      const move = ev => {
        win.geom.x = gx + ev.clientX - sx;
        win.geom.y = gy + ev.clientY - sy;
        clampPos(win);
        win.el.style.left = win.geom.x + 'px';
        win.el.style.top = win.geom.y + 'px';
      };
      const up = () => {
        win.el.classList.remove('dragging');
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
        bar.removeEventListener('pointercancel', up);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });
  }

  function setupResize(win) {
    win.el.querySelectorAll('[data-dir]').forEach(h => {
      h.addEventListener('pointerdown', e => {
        if (phone || e.button !== 0 || win.collapsed) return;
        e.preventDefault();
        e.stopPropagation();
        focus(win);
        if (win.maximized) { win.maximized = false; win.el.classList.remove('maximized'); }
        const dir = h.dataset.dir;
        const sx = e.clientX, sy = e.clientY, g0 = { ...win.geom };
        const a = area();
        const minW = Math.min(win.opts.minWidth, a.w), minH = Math.min(win.opts.minHeight + 40, a.h);
        h.setPointerCapture?.(e.pointerId);
        win.el.classList.add('resizing');
        let raf = 0;
        const move = ev => {
          const dx = ev.clientX - sx, dy = ev.clientY - sy;
          const g = { ...g0 };
          if (dir.includes('e')) g.w = Math.max(minW, g0.w + dx);
          if (dir.includes('s')) g.h = Math.max(minH, Math.min(g0.h + dy, innerHeight - g0.y));
          if (dir.includes('w')) { g.w = Math.max(minW, g0.w - dx); g.x = g0.x + g0.w - g.w; }
          if (dir.includes('n')) {
            const ny = clamp(g0.y + dy, a.y, g0.y + g0.h - minH);
            g.h = g0.h + (g0.y - ny); g.y = ny;
          }
          win.geom = g;
          applyGeom(win);
          if (!raf) raf = requestAnimationFrame(() => { raf = 0; callback(win, 'onResize'); });
        };
        const up = () => {
          win.el.classList.remove('resizing');
          h.removeEventListener('pointermove', move);
          h.removeEventListener('pointerup', up);
          h.removeEventListener('pointercancel', up);
          callback(win, 'onResize');
        };
        h.addEventListener('pointermove', move);
        h.addEventListener('pointerup', up);
        h.addEventListener('pointercancel', up);
      });
    });
  }

  /* ── Viewport changes / phone mode ─────────────────── */

  function syncPhone() {
    phone = OS.isPhone();
    document.documentElement.classList.toggle('os-phone', phone);
  }

  let resizeRaf = 0;
  addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      syncPhone();
      for (const w of wins) {
        w.el.classList.toggle('sheet', phone);
        if (phone && w.collapsed) { w.collapsed = false; w.el.classList.remove('collapsed'); }
        if (phone && w.minimized) restore(w);
        if (!phone) {
          const a = area();
          if (w.maximized) w.geom = maxGeom();
          else {
            w.geom.w = Math.min(w.geom.w, a.w - 8);
            w.geom.h = Math.min(w.geom.h, a.h);
            clampPos(w);
          }
          applyGeom(w);
        }
        callback(w, 'onResize');
      }
    });
  });

  /* ── Keyboard ──────────────────────────────────────── */

  function onKey(e, down) {
    const w = focusedWin;
    if (!w || w.closed || w.minimized) return;
    if (down && (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'w' || e.key === 'W')) {
      e.preventDefault();
      w.close();
      return;
    }
    if (typeof w.opts.onKey === 'function') {
      let handled = false;
      try { handled = w.opts.onKey(e, down); } catch (err) { console.error(err); }
      if (handled) { e.preventDefault(); return; }
    }
    if (down && e.key === 'Escape' && phone && !e.defaultPrevented) {
      e.preventDefault();
      w.close();
    }
  }
  document.addEventListener('keydown', e => onKey(e, true));
  document.addEventListener('keyup', e => onKey(e, false));

  syncPhone();

  OS.wm = {
    open,
    list: () => wins.slice(),
    focused: () => (focusedWin && !focusedWin.closed && !focusedWin.minimized ? focusedWin : null),
    closeAll,
    // extras
    unfocus,
    area,
    iconHTML,
    setOrigin(src) { pendingOrigin = rectOf(src); },
    get isPhone() { return phone; },
  };
})();
