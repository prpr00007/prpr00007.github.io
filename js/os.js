/*
 * OS core: settings, events, app registry and the item dispatcher.
 * Every other script plugs into window.OS. See SPEC in the build notes.
 */
(() => {
  const SITE = window.SITE || { name: 'Prabu', menu: [] };

  /* ── Small helpers ─────────────────────────────────── */

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPhone = () => matchMedia('(max-width: 700px)').matches;

  /* ── Events ────────────────────────────────────────── */

  const handlers = {};
  const on = (name, fn) => { (handlers[name] ||= []).push(fn); return () => off(name, fn); };
  const off = (name, fn) => { handlers[name] = (handlers[name] || []).filter(f => f !== fn); };
  const emit = (name, data) => (handlers[name] || []).slice().forEach(fn => { try { fn(data); } catch (e) { console.error(e); } });

  /* ── Settings (persisted per visitor) ──────────────── */

  const THEMES = ['field', 'wizard', 'riso', 'phantom'];
  const DEFAULTS = { theme: 'field', sounds: false, introSeen: false };
  const KEY = 'prabu-os:';
  const store = {
    get(k) { try { const v = localStorage.getItem(KEY + k); return v == null ? undefined : JSON.parse(v); } catch { return undefined; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} },
  };
  const values = {};
  for (const k in DEFAULTS) values[k] = store.get(k) ?? DEFAULTS[k];
  if (!THEMES.includes(values.theme)) values.theme = DEFAULTS.theme;

  const settings = {
    get: k => values[k],
    set(k, v) {
      if (values[k] === v) return;
      values[k] = v;
      store.set(k, v);
      applySettings();
      emit('settings', { key: k, value: v });
      emit('settings:' + k, v);
    },
    reset() { for (const k in DEFAULTS) if (k !== 'introSeen') settings.set(k, DEFAULTS[k]); },
    defaults: DEFAULTS,
    themes: THEMES,
  };

  function applySettings() {
    const root = document.documentElement;
    root.dataset.theme = values.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--sky-top').trim() || meta.content;
  }

  /* ── App registry & item dispatch ──────────────────── */

  const apps = {};
  const registerApp = (id, def) => { apps[id] = def; };

  // Which app an item from content.js opens with.
  function appFor(item) {
    if (!item) return null;
    if (item.items) return 'folder';
    if (item.text != null) return 'document';
    if (item.music) return 'music';
    if (item.game) return item.game;            // e.g. "brick"
    if (item.settings) return 'settings';
    if (item.ipod) return 'ipod';
    if (item.trash) return 'trash';
    return null;
  }

  function openLink(href) {
    if (/^mailto:|^tel:/i.test(href)) location.href = href;
    else window.open(href, '_blank', 'noopener');
  }

  function openItem(item) {
    if (!item) return null;
    if (item.href) { sound.play('click'); openLink(item.href); return null; }
    if (item.action) return item.action();
    const id = appFor(item);
    if (id && apps[id]) return apps[id].open(item);
    console.warn('No app for item', item);
    return null;
  }

  const open = (id, arg) => (apps[id] ? apps[id].open(arg) : null);

  /* ── Icons (filled in by icons.js) ─────────────────── */

  const icons = {};      // name → function(uid) returning an <svg> string
  let uidN = 0;
  function icon(name) {
    const f = icons[name] || icons.document;
    return f ? f('i' + (++uidN)) : '';
  }
  function iconFor(item) {
    if (item.icon) return item.icon;
    if (item.items) return 'folder';
    if (item.href) return /^mailto:/i.test(item.href) ? 'mail' : 'link';
    if (item.music) return 'music';
    if (item.game) return 'game';
    if (item.settings) return 'settings';
    if (item.ipod) return 'ipod';
    if (item.trash) return 'trash';
    return 'document';
  }

  /* ── Sound (real implementation in sound.js) ───────── */

  const sound = { play() {}, unlock() {} };

  /* ── Boot ──────────────────────────────────────────── */

  function start() {
    applySettings();
    if (OS.desktop) OS.desktop.mount();
    if (OS.intro && OS.intro.play) OS.intro.play();
    emit('ready');
  }

  window.OS = {
    SITE, esc, el, clamp, reduceMotion, isPhone,
    on, off, emit,
    settings,
    apps, registerApp, appFor, openItem, open, openLink,
    icons, icon, iconFor,
    sound,
    start,
    // filled in by other scripts:
    wm: null,        // wm.js
    desktop: null,   // desktop.js
    intro: null,     // intro.js
    wallpaper: null, // wallpaper.js
  };
})();
