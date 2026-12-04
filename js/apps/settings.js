/*
 * Settings — the "Control Panel": theme, sound, startup, and a system-info readout.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;
  const { esc, el } = OS;

  // Names, moods and a tiny palette per theme (palette only feeds the fallback
  // tile and the ink strip; the real thumbnail comes from OS.wallpaper.thumb).
  const THEMES = {
    field:   { name: 'Field',   mood: 'cobalt sky, rolling grass, chrome spheres over a glass city.',
               sky: ['#0b3bd6', '#b9cdf2'], ground: ['#8cc653', '#2f6a1c'], ink: ['#1530c8', '#ff3b5c', '#c4daee', '#ece4cf'] },
    wizard:  { name: 'Wizard',  mood: 'a royal-blue field of white data boxes, moss and pale mushrooms.',
               sky: ['#1418b4', '#3b49e6'], ground: ['#3f9446', '#0f3d18'], ink: ['#1b22c4', '#f1f4ff', '#b8ffcf', '#e8dcc0'] },
    riso:    { name: 'Riso',    mood: 'cracked blue paper, mustard stains, hot-pink engravings.',
               sky: ['#a9c8e6', '#d6d3a8'], ground: ['#dcd6a2', '#9e9866'], ink: ['#ff2d6f', '#b7d3ec', '#c9c28a', '#1d1d28'] },
    phantom: { name: 'Phantom', mood: 'washed lilac haze, film grain, red gothic filigree.',
               sky: ['#cfc8de', '#efe9f2'], ground: ['#aab3c6', '#5e6880'], ink: ['#2c2f4a', '#e0243c', '#ebe6f0', '#a9a5c2'] },
  };
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const meta = id => THEMES[id] || { name: cap(id), mood: '', sky: ['#334', '#99a'], ground: ['#686', '#242'], ink: ['#333', '#999'] };

  function fallbackTile(box, id) {
    const m = meta(id);
    box.classList.add('set-thumb-fb');
    box.style.background =
      `repeating-linear-gradient(0deg, rgba(255,255,255,.06) 0 1px, transparent 1px 3px),
       linear-gradient(${m.sky[0]}, ${m.sky[1]} 58%, ${m.ground[0]} 58%, ${m.ground[1]})`;
    box.innerHTML = `<span class="set-fb-orb" style="--o:${m.ink[0]}"></span>`;
  }

  function fillThumb(box, id) {
    let t = null;
    try { t = OS.wallpaper?.thumb?.(id); } catch (e) { t = null; }
    if (t instanceof Node) { box.appendChild(t); return; }
    if (typeof t === 'string' && t.trim()) {
      const v = t.trim();
      if (v.startsWith('<')) { box.innerHTML = v; return; }
      if (/gradient\(|^url\(|^#|^rgb|^hsl/i.test(v)) { box.style.background = v; box.style.backgroundSize = 'cover'; return; }
      box.style.background = `center / cover no-repeat url("${v.replace(/"/g, '%22')}")`;
      return;
    }
    fallbackTile(box, id);
  }

  function open() {
    if (!OS.wm?.open) { console.warn('Settings: window manager unavailable'); return null; }

    const ids = Array.isArray(OS.settings.themes) && OS.settings.themes.length ? OS.settings.themes : Object.keys(THEMES);
    const root = el('div', 'set-root');
    root.innerHTML = `
      <section class="set-sec">
        <h3 class="set-h"><span>THEME</span></h3>
        <p class="set-note">&gt; choose a world. windows, wallpaper and ink re-tint live.</p>
        <div class="set-themes" role="radiogroup" aria-label="Theme">
          ${ids.map((id, i) => {
            const m = meta(id);
            return `
            <button type="button" class="set-theme" role="radio" aria-checked="false" data-theme-id="${esc(id)}" aria-label="${esc(m.name)} theme">
              <span class="set-thumb"></span>
              <span class="set-theme-meta">
                <span class="set-theme-name"><span class="set-theme-n">${String(i + 1).padStart(2, '0')}</span> ${esc(m.name.toUpperCase())}</span>
                <span class="set-theme-mood">${esc(m.mood)}</span>
                <span class="set-theme-foot">
                  <span class="set-inks" aria-hidden="true">${m.ink.map(c => `<i style="background:${c}"></i>`).join('')}</span>
                  <span class="set-theme-state"></span>
                </span>
              </span>
            </button>`;
          }).join('')}
        </div>
      </section>
      <section class="set-sec">
        <h3 class="set-h"><span>SOUND</span></h3>
        <div class="set-row">
          <p class="set-note">&gt; clicks, chimes and the startup sound.</p>
          <div class="set-row-ctl">
            <button type="button" class="set-switch" role="switch" aria-checked="false" aria-label="Sound effects">
              <span class="set-sw-box" aria-hidden="true"><span class="set-sw-knob"></span></span>
              <span class="set-sw-txt"></span>
            </button>
            <button type="button" class="btn set-test">Test sound</button>
          </div>
        </div>
      </section>
      <section class="set-sec">
        <h3 class="set-h"><span>STARTUP</span></h3>
        <div class="set-row">
          <p class="set-note">&gt; watch the boot sequence again, or start fresh.</p>
          <div class="set-row-ctl">
            <button type="button" class="btn primary set-replay">Replay intro</button>
            <button type="button" class="btn set-reset">Reset all settings</button>
          </div>
        </div>
      </section>
      <footer class="set-about" aria-label="About this computer">
        <span class="set-about-legend" aria-hidden="true">┤ SYSTEM INFO ├</span>
        <div class="set-about-logo" aria-hidden="true">${OS.icon?.('logo') || '<span class="set-about-p">P</span>'}</div>
        <dl class="set-about-text">
          <div><dt>SYSTEM</dt><dd>PRABU OS 2.0</dd></div>
          <div><dt>MEMORY</dt><dd>∞</dd></div>
          <div><dt>BUILT WITH</dt><dd>HTML CSS JS</dd></div>
          <div><dt>THEME</dt><dd class="set-about-theme"></dd></div>
          <div><dt>LOCATION</dt><dd>a field somewhere</dd></div>
        </dl>
      </footer>`;

    root.querySelectorAll('.set-theme').forEach(b => fillThumb(b.querySelector('.set-thumb'), b.dataset.themeId));

    const sync = () => {
      const theme = OS.settings.get('theme'), snd = !!OS.settings.get('sounds');
      root.querySelectorAll('.set-theme').forEach(b => {
        const on = b.dataset.themeId === theme;
        b.classList.toggle('set-on', on);
        b.setAttribute('aria-checked', on);
        b.querySelector('.set-theme-state').textContent = on ? '◉ ACTIVE' : '○ SELECT';
      });
      const sw = root.querySelector('.set-switch');
      sw.classList.toggle('set-on', snd);
      sw.setAttribute('aria-checked', snd);
      sw.querySelector('.set-sw-txt').textContent = snd ? '[ ON ]' : '[ OFF ]';
      root.querySelector('.set-about-theme').textContent = meta(theme).name.toUpperCase();
    };

    root.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.themeId) { OS.settings.set('theme', t.dataset.themeId); OS.sound?.play?.('click'); }
      else if (t.classList.contains('set-switch')) {
        const on = !OS.settings.get('sounds');
        if (on) OS.sound?.unlock?.();
        OS.settings.set('sounds', on);
        if (on) OS.sound?.play?.('click');
      } else if (t.classList.contains('set-test')) { OS.sound?.unlock?.(); OS.sound?.play?.('startup'); }
      else if (t.classList.contains('set-replay')) {
        if (OS.intro?.replay) OS.intro.replay();
        else if (OS.intro?.play) OS.intro.play(true);
      } else if (t.classList.contains('set-reset')) OS.settings.reset();
    });

    // Arrow keys move between theme cards (radiogroup behaviour).
    root.querySelector('.set-themes').addEventListener('keydown', e => {
      const cards = [...root.querySelectorAll('.set-theme')];
      const i = cards.indexOf(document.activeElement);
      if (i < 0) return;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      const n = cards[(i + d + cards.length) % cards.length];
      n.focus();
      n.click();
      e.preventDefault(); e.stopPropagation();
    });

    const off = OS.on('settings', sync);

    const win = OS.wm.open({
      key: 'settings',
      title: 'Control Panel',
      icon: 'settings',
      look: 'terminal',
      width: 600, height: 520, minWidth: 320, minHeight: 320,
      className: 'win-settings',
      content: root,
      padded: false,
      scroll: true,
      onClose: () => off?.(),
    });
    if (win && win.body && !win.body.contains(root)) { off?.(); return win; }
    sync();
    return win;
  }

  OS.registerApp('settings', { open });
})();
