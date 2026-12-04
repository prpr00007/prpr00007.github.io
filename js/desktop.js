/*
 * Desktop shell: menu bar, desktop icons and the launcher shelf.
 * Defines OS.desktop = { mount(), cleanUp(), select(item) }.
 */
(() => {
  const OS = window.OS;
  const { el, esc, clamp } = OS;
  const SITE = OS.SITE;

  const iconHTML = name => (OS.wm?.iconHTML ? OS.wm.iconHTML(name) : (OS.icon(name) || '<span class="icon-ph"></span>'));
  const play = n => { try { OS.sound?.play?.(n); } catch {} };
  const items = () => [...(SITE.menu || []), ...(SITE.extras || [])];
  const findItem = pred => items().find(pred);
  const byLabel = label => findItem(i => i.label === label);

  /* ── Built-in documents ────────────────────────────── */

  const ABOUT_SITE = {
    label: 'About This Site',
    icon: 'logo',
    text: `
      <h2>About This Site</h2>
      <p>This is ${esc(SITE.fullName || SITE.name || 'Prabu')}'s personal site: a dreamcore late-90s desktop — cobalt skies, chrome spheres, riso collage — built by Prabu.</p>
      <p>It works like a little operating system. Folders open as terminal windows, pages are printed on stained paper, and the menu bar up top runs everything. Pick a different world from <b>View</b> &rsaquo; Theme.</p>
      <p>Everything is hand-written HTML, CSS and JavaScript with no frameworks and no build step. All the artwork, from the grass to the film grain, is original SVG, CSS and canvas.</p>
      <p>Prefer something smaller? There is also an <a href="ipod/">iPod version</a> of the site.</p>`,
  };
  const HELP = {
    label: 'Help',
    icon: 'help',
    text: `
      <h2>Using the desktop</h2>
      <p>A dreamcore late-90s desktop — cobalt skies, chrome spheres, riso collage — built by Prabu. Here is how to drive it.</p>
      <dl>
        <dt>Open</dt><dd>Double-click an icon (or select it and press Enter). On a phone, tap once.</dd>
        <dt>Move</dt><dd>Drag a window by its title bar. Drag icons to rearrange them; View &rsaquo; Clean Up puts them back.</dd>
        <dt>Resize</dt><dd>Drag the dotted corner or any edge.</dd>
        <dt>Controls</dt><dd>[_] tucks the window into the tray at the bottom, [□] fills the screen, [×] closes it. Double-click a title bar to roll the window up.</dd>
        <dt>Keyboard</dt><dd>Arrow keys move between icons, Enter opens, ${navigator.platform?.includes('Mac') ? '⌘' : 'Ctrl+'}W closes the front window, Esc closes menus.</dd>
        <dt>Themes</dt><dd>Field, Wizard, Riso and Phantom live under View &rsaquo; Theme. Sounds are in Settings.</dd>
      </dl>
      <p>Want the pocket edition? Try the <a href="ipod/">iPod version</a>.</p>`,
  };

  const openDoc = item => (OS.apps.document ? OS.apps.document.open(item) : null);
  function openSettings() {
    const s = findItem(i => i.settings);
    if (s) OS.openItem(s); else OS.open('settings');
  }

  /* ── Menu bar ──────────────────────────────────────── */

  let menubar, openMenu = null, menuDefs = [];

  function menus() {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const cmd = mac ? '⌘' : 'Ctrl+';
    return [
      { id: 'logo', html: `<span class="mb-logo">${iconHTML('logo')}</span>`, aria: 'Prabu menu', items: [
        { label: 'About This Site', action: () => openDoc(ABOUT_SITE) },
        { sep: true },
        { label: 'Settings…', action: openSettings },
        { sep: true },
        { label: 'Restart', action: () => { OS.wm?.closeAll(); if (OS.intro?.replay) OS.intro.replay(); else location.reload(); } },
      ] },
      { id: 'site', html: `<b>${esc(SITE.name || 'Prabu')}</b>`, aria: SITE.name || 'Site', items:
        (SITE.menu || []).map(item => ({ label: item.label, icon: OS.iconFor(item), action: () => OS.openItem(item) })) },
      { id: 'file', label: 'File', full: true, items: [
        { label: 'Open', shortcut: cmd + 'O', action: () => { const s = selectedItem(); if (s) openIcon(s); }, disabled: () => !selectedItem() },
        { label: 'Close Window', shortcut: cmd + 'W', action: () => OS.wm?.focused()?.close(), disabled: () => !OS.wm?.focused() },
        { label: 'Close All', action: () => OS.wm?.closeAll(), disabled: () => !OS.wm?.list().length },
      ] },
      { id: 'view', label: 'View', full: true, items: [
        { label: 'Clean Up', action: cleanUp },
        { sep: true },
        ...(OS.settings.themes || []).map(t => ({
          label: 'Theme: ' + t, check: () => OS.settings.get('theme') === t,
          action: () => OS.settings.set('theme', t),
        })),
        { sep: true },
        { label: 'Settings…', action: openSettings },
      ] },
      { id: 'help', label: 'Help', full: true, items: [
        { label: 'Desktop Help', action: () => openDoc(HELP) },
        { label: 'About This Site', action: () => openDoc(ABOUT_SITE) },
        { sep: true },
        { label: 'iPod Version', action: () => { location.href = 'ipod/'; } },
      ] },
    ];
  }

  function buildMenubar() {
    menubar = document.getElementById('menubar');
    if (!menubar) return;
    menubar.innerHTML = '';
    menuDefs = menus();
    const left = el('div', 'mb-left');
    left.setAttribute('role', 'menubar');
    menuDefs.forEach(def => {
      const wrap = el('div', 'mb-menu' + (def.full ? ' mb-full' : '') + ' mb-m-' + def.id);
      const title = el('button', 'mb-title', def.html || esc(def.label));
      title.type = 'button';
      title.setAttribute('aria-haspopup', 'true');
      title.setAttribute('aria-expanded', 'false');
      if (def.aria) title.setAttribute('aria-label', def.aria);
      const drop = el('div', 'mb-dropdown');
      drop.setAttribute('role', 'menu');
      wrap.append(title, drop);
      def.wrap = wrap; def.title = title; def.drop = drop;

      title.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (openMenu === def) closeMenus(); else showMenu(def);
      });
      title.addEventListener('click', e => {
        // keyboard activation (pointerdown already handled mouse/touch)
        if (e.detail === 0) { if (openMenu === def) closeMenus(); else showMenu(def, true); }
      });
      title.addEventListener('pointerenter', () => { if (openMenu && openMenu !== def) showMenu(def); });
      title.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); showMenu(def, true); }
      });
      left.append(wrap);
    });

    const right = el('div', 'mb-right');
    const clock = el('div', 'mb-clock');
    clock.setAttribute('aria-live', 'off');
    right.append(el('div', 'mb-sig', '<span class="mb-sig-dot" aria-hidden="true"></span>SIG'), clock, el('span', 'mb-cursor', ''));
    menubar.append(left, right);

    const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const tick = () => {
      const d = new Date();
      const h = d.getHours() % 12 || 12;
      clock.textContent = `${DAYS[d.getDay()]} ${String(h).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
      clock.title = d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };
    tick();
    setTimeout(() => { tick(); setInterval(tick, 60000); }, (60 - new Date().getSeconds()) * 1000 + 50);
  }

  function showMenu(def, focusFirst) {
    if (openMenu && openMenu !== def) hideMenu(openMenu);
    openMenu = def;
    const drop = def.drop;
    drop.innerHTML = '';
    const checks = def.items.some(it => it.check);
    def.items.forEach(it => {
      if (it.sep) { const sp = el('div', 'mb-sep'); sp.setAttribute('role', 'separator'); drop.append(sp); return; }
      const b = el('button', 'mb-item');
      b.type = 'button';
      const on = it.check ? !!it.check() : false;
      b.setAttribute('role', it.check ? 'menuitemradio' : 'menuitem');
      if (it.check) b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.innerHTML = (checks ? `<span class="mb-item-check" aria-hidden="true">${on ? '■' : (it.check ? '□' : '')}</span>` : '') +
        (it.icon ? `<span class="mb-item-icon">${iconHTML(it.icon)}</span>` : '') +
        `<span class="mb-item-label">${esc(it.label)}</span>` +
        (it.shortcut ? `<span class="mb-item-key">${esc(it.shortcut)}</span>` : '');
      if (typeof it.disabled === 'function' ? it.disabled() : it.disabled) b.disabled = true;
      b.addEventListener('click', () => { closeMenus(); play('click'); it.action?.(); });
      b.addEventListener('pointerenter', () => { if (!b.disabled) b.focus({ preventScroll: true }); });
      drop.append(b);
    });
    def.wrap.classList.add('open');
    def.title.setAttribute('aria-expanded', 'true');
    // keep dropdown on screen
    drop.style.left = '';
    const r = drop.getBoundingClientRect();
    if (r.right > innerWidth - 4) drop.style.left = (innerWidth - 4 - r.right) + 'px';
    if (focusFirst) drop.querySelector('.mb-item:not(:disabled)')?.focus();
  }

  function hideMenu(def) {
    def.wrap.classList.remove('open');
    def.title.setAttribute('aria-expanded', 'false');
  }

  function closeMenus(refocus) {
    if (!openMenu) return;
    const def = openMenu;
    hideMenu(def);
    openMenu = null;
    if (refocus) def.title.focus();
  }

  function menuKeys(e) {
    if (!openMenu) return false;
    const visible = menuDefs.filter(d => d.wrap.offsetParent !== null);
    const idx = visible.indexOf(openMenu);
    const rows = [...openMenu.drop.querySelectorAll('.mb-item:not(:disabled)')];
    const cur = rows.indexOf(document.activeElement);
    switch (e.key) {
      case 'Escape': closeMenus(true); return true;
      case 'ArrowDown': (rows[(cur + 1) % rows.length] || rows[0])?.focus(); return true;
      case 'ArrowUp': (rows[(cur - 1 + rows.length) % rows.length] || rows[rows.length - 1])?.focus(); return true;
      case 'ArrowRight': showMenu(visible[(idx + 1) % visible.length], true); return true;
      case 'ArrowLeft': showMenu(visible[(idx - 1 + visible.length) % visible.length], true); return true;
      case 'Tab': closeMenus(); return false;
    }
    return false;
  }

  /* ── Desktop icons ─────────────────────────────────── */

  const POS_KEY = 'prabu-os:iconpos';
  const CELL_W = 92, CELL_H = 94, PAD = 14;
  let desk, iconEls = [], selected = null;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(POS_KEY) || '{}') || {}; } catch { saved = {}; }
  const savePos = () => { try { localStorage.setItem(POS_KEY, JSON.stringify(saved)); } catch {} };

  const phone = () => OS.isPhone();

  function buildDesktop() {
    desk = document.getElementById('desktop');
    if (!desk) return;
    desk.innerHTML = '';
    desk.setAttribute('role', 'listbox');
    desk.setAttribute('aria-label', 'Desktop icons');
    iconEls = items().map((item, i) => {
      const b = el('button', 'dicon');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', 'false');
      b.tabIndex = i === 0 ? 0 : -1;
      b.innerHTML = `<span class="dicon-img">${iconHTML(OS.iconFor(item))}</span><span class="dicon-label">${esc(item.label)}</span>`;
      b._item = item;
      if (item.trash) b.classList.add('dicon-trash');
      wireIcon(b);
      desk.append(b);
      return b;
    });
    desk.addEventListener('pointerdown', e => {
      if (e.target === desk) { select(null); OS.wm?.unfocus?.(); closeMenus(); }
    });
    layout();
  }

  function gridSlot(i) {
    const h = desk.clientHeight || innerHeight - 90;
    const perCol = Math.max(1, Math.floor((h - PAD) / CELL_H));
    const col = Math.floor(i / perCol), row = i % perCol;
    const w = desk.clientWidth || innerWidth;
    return { x: w - PAD - CELL_W * (col + 1), y: PAD + row * CELL_H };
  }

  function layout() {
    if (!desk) return;
    const ph = phone();
    desk.classList.toggle('home-grid', ph);
    const w = desk.clientWidth, h = desk.clientHeight;
    iconEls.forEach((b, i) => {
      if (ph) { b.style.left = b.style.top = ''; return; }
      let p = saved[b._item.label] || gridSlot(i);
      p = { x: clamp(p.x, 0, Math.max(0, w - CELL_W)), y: clamp(p.y, 0, Math.max(0, h - CELL_H)) };
      b.style.left = p.x + 'px';
      b.style.top = p.y + 'px';
    });
  }

  function cleanUp() {
    saved = {};
    savePos();
    if (OS.reduceMotion() || phone()) { layout(); return; }
    desk.classList.add('cleaning');
    layout();
    setTimeout(() => desk.classList.remove('cleaning'), 400);
  }

  function select(b, focusIt) {
    if (selected === b) { if (b && focusIt) b.focus({ preventScroll: true }); return; }
    if (selected) { selected.classList.remove('selected'); selected.setAttribute('aria-selected', 'false'); }
    selected = b;
    iconEls.forEach(x => (x.tabIndex = x === b ? 0 : -1));
    if (!b) { if (iconEls[0]) iconEls[0].tabIndex = 0; return; }
    b.classList.add('selected');
    b.setAttribute('aria-selected', 'true');
    if (focusIt) b.focus({ preventScroll: true });
  }
  const selectedItem = () => selected?._item || null;

  function openIcon(b) {
    if (!b) return;
    OS.wm?.setOrigin?.(b.querySelector('.dicon-img'));
    b.classList.add('opening');
    setTimeout(() => b.classList.remove('opening'), 500);
    OS.openItem(b._item);
  }

  function wireIcon(b) {
    let lastClick = 0;
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      closeMenus();
      OS.wm?.unfocus?.();
      select(b);
      if (phone()) return;
      const sx = e.clientX, sy = e.clientY;
      const x0 = b.offsetLeft, y0 = b.offsetTop;
      let dragging = false;
      b.setPointerCapture?.(e.pointerId);
      const move = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!dragging && Math.hypot(dx, dy) < 5) return;
        if (!dragging) { dragging = true; b.classList.add('dragging'); }
        b.style.left = clamp(x0 + dx, 0, desk.clientWidth - CELL_W) + 'px';
        b.style.top = clamp(y0 + dy, 0, desk.clientHeight - CELL_H) + 'px';
      };
      const up = ev => {
        b.removeEventListener('pointermove', move);
        b.removeEventListener('pointerup', up);
        b.removeEventListener('pointercancel', up);
        if (dragging) {
          b.classList.remove('dragging');
          saved[b._item.label] = { x: b.offsetLeft, y: b.offsetTop };
          savePos();
          lastClick = 0;
          return;
        }
        if (ev.type === 'pointercancel') return;
        const now = Date.now();
        if (now - lastClick < 450) { lastClick = 0; openIcon(b); }
        else lastClick = now;
      };
      b.addEventListener('pointermove', move);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
    });
    b.addEventListener('click', e => {
      if (phone() && e.detail !== 0) openIcon(b);
    });
    b.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(b); openIcon(b); }
    });
    b.addEventListener('focus', () => { if (selected !== b && !phone()) select(b); });
  }

  // Pick the nearest icon in an arrow direction.
  function moveSelection(key) {
    if (!iconEls.length) return;
    if (!selected) { select(iconEls[0], true); return; }
    const c = b => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const o = c(selected);
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    let best = null, bestScore = Infinity;
    for (const b of iconEls) {
      if (b === selected) continue;
      const p = c(b), dx = p.x - o.x, dy = p.y - o.y;
      const along = dx * dir[0] + dy * dir[1];
      if (along <= 4) continue;
      const across = Math.abs(dx * dir[1] - dy * dir[0]);
      const score = along + across * 2.5;
      if (score < bestScore) { bestScore = score; best = b; }
    }
    if (best) select(best, true);
  }

  /* ── Launcher ──────────────────────────────────────── */

  const QUICK = ['About', 'Projects', 'Music', 'Mail'];
  let launcher, shelf, minBox, divider;
  const minButtons = new Map();

  function buildLauncher() {
    launcher = document.getElementById('launcher');
    if (!launcher) return;
    launcher.innerHTML = '';
    shelf = el('div', 'ln-shelf');
    shelf.append(el('span', 'ln-prompt', 'P:\\&gt;'));
    const quick = QUICK.map(byLabel).filter(Boolean);
    quick.forEach(item => {
      const b = el('button', 'ln-btn');
      b.type = 'button';
      b.dataset.key = item.label;
      b.setAttribute('aria-label', item.label);
      b.innerHTML = `<span class="ln-icon">${iconHTML(OS.iconFor(item))}</span><span class="ln-tip">${esc(item.label)}</span><span class="ln-dot" aria-hidden="true"></span>`;
      b.addEventListener('click', () => {
        OS.wm?.setOrigin?.(b.querySelector('.ln-icon'));
        b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce');
        OS.openItem(item);
      });
      shelf.append(b);
    });
    divider = el('div', 'ln-divider');
    divider.hidden = true;
    minBox = el('div', 'ln-min');
    shelf.append(divider, minBox);
    launcher.append(shelf);
  }

  function addMinButton(win) {
    if (!minBox || minButtons.has(win)) return;
    const b = el('button', 'ln-btn ln-win');
    b.type = 'button';
    b.dataset.winId = win.id;
    b.setAttribute('aria-label', 'Restore ' + (win.title || 'window'));
    b.innerHTML = `<span class="ln-icon ln-thumb"><span class="ln-thumb-bar"></span>${win.icon ? `<span class="ln-thumb-icon">${iconHTML(win.icon)}</span>` : ''}</span><span class="ln-tip">${esc(win.title || 'Window')}</span>`;
    b.addEventListener('click', () => win.restore());
    minBox.append(b);
    minButtons.set(win, b);
    divider.hidden = false;
  }
  function removeMinButton(win) {
    const b = minButtons.get(win);
    if (!b) return;
    minButtons.delete(win);
    b.remove();
    divider.hidden = minButtons.size === 0;
  }
  function syncRunning() {
    if (!shelf) return;
    const keys = new Set((OS.wm?.list() || []).map(w => w.key));
    shelf.querySelectorAll('.ln-btn[data-key]').forEach(b => b.classList.toggle('running', keys.has(b.dataset.key)));
  }

  /* ── Global keys ───────────────────────────────────── */

  function onKeyDown(e) {
    if (menuKeys(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (OS.wm?.focused?.()) return;              // keys belong to the front window
    if (t && t.closest && t.closest('#windows, #menubar, #launcher')) return;
    if (phone()) return;
    if (e.key.startsWith('Arrow')) { e.preventDefault(); moveSelection(e.key); }
    else if (e.key === 'Enter' && selected && t === document.body) { e.preventDefault(); openIcon(selected); }
    else if ((e.metaKey || e.ctrlKey) && (e.key === 'o' || e.key === 'O') && selected) { e.preventDefault(); openIcon(selected); }
  }

  /* ── Mount ─────────────────────────────────────────── */

  let mounted = false;
  function mount() {
    if (mounted) return;
    mounted = true;
    buildMenubar();
    buildDesktop();
    buildLauncher();

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', e => {
      if (openMenu && !e.target.closest('#menubar')) closeMenus();
    }, true);
    addEventListener('blur', () => closeMenus());

    let wasPhone = phone(), raf = 0;
    addEventListener('resize', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const p = phone();
        if (p !== wasPhone) { wasPhone = p; closeMenus(); }
        layout();
      });
    });

    OS.on('wm:minimize', addMinButton);
    OS.on('wm:restore', removeMinButton);
    OS.on('wm:close', w => { removeMinButton(w); syncRunning(); });
    OS.on('wm:open', syncRunning);
    OS.on('wm:focus', () => closeMenus());
  }

  OS.desktop = {
    mount,
    cleanUp,
    select(item) { const b = iconEls.find(x => x._item === item); select(b || null, !!b); },
    about: () => openDoc(ABOUT_SITE),
    help: () => openDoc(HELP),
  };
})();
