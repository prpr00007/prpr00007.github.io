/*
 * Music — a dreamcore terminal media player.
 * Songs come from item.music ({ title, artist, album, duration "m:ss", art?, audio? }).
 * Playback is simulated with a timer unless a song has `audio`.
 * Cover art is an ordered-dither duotone drawn on a tiny canvas.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;
  const { esc, el, clamp } = OS;

  /* ── Helpers ─────────────────────────────────────── */

  const parseDur = d => {
    const p = String(d || '0:00').split(':').map(Number);
    return p.reduce((a, n) => a * 60 + (isFinite(n) ? n : 0), 0) || 0;
  };
  const fmt = sec => {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
  };
  const hue = str => { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const pad2 = n => String(n).padStart(2, '0');

  // hsl → [r,g,b]
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }

  /* Cover art: a riso-style two-ink ordered dither of a generated scene
     (gradient sky, a chrome-ish sphere, horizon rings). */
  const ART = 64;
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + 0.5) / 64);

  function inks(song) {
    const h = hue(song.title + song.artist);
    return { dark: hsl(h, 72, 20), light: hsl((h + 48) % 360, 92, 74), h };
  }

  function ditherInto(cv, song, img) {
    cv.width = cv.height = ART;
    const c = cv.getContext('2d');
    const { dark, light, h } = inks(song);
    let lum = null;
    if (img) {
      try {
        c.drawImage(img, 0, 0, ART, ART);
        const d = c.getImageData(0, 0, ART, ART).data;
        lum = new Float32Array(ART * ART);
        for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
      } catch (e) { lum = null; } // tainted canvas: fall back to the generated scene
    }
    if (!lum) {
      lum = new Float32Array(ART * ART);
      const sx = 0.36 + (h % 30) / 100, sy = 0.4, sr = 0.24;
      for (let y = 0; y < ART; y++) {
        for (let x = 0; x < ART; x++) {
          const u = x / ART, v = y / ART;
          let L = 0.85 - v * 0.75 + Math.sin(u * 5 + h) * 0.04;                 // sky
          if (v > 0.68) L = 0.18 + Math.abs(Math.sin((v - 0.68) * 60 + u * 3)) * 0.35; // furrowed ground
          const dx = u - sx, dy = v - sy, d = Math.hypot(dx, dy);
          if (d < sr) {                                                           // chrome sphere: fisheye bands
            const z = Math.sqrt(1 - (d / sr) ** 2);
            L = 0.15 + (dy / sr < 0.15 ? 0.6 * (1 - dy / sr) : 0.2) * z + Math.max(0, 1 - Math.hypot(dx + sr * 0.35, dy + sr * 0.4) / (sr * 0.35)) * 0.7;
          } else if (Math.abs(d - sr * 1.55) < 0.012) L = 1;                       // orbit ring
          lum[y * ART + x] = clamp(L, 0, 1);
        }
      }
    }
    const out = c.createImageData(ART, ART), o = out.data;
    for (let y = 0; y < ART; y++) {
      for (let x = 0; x < ART; x++) {
        const i = y * ART + x, on = lum[i] > BAYER[(y & 7) * 8 + (x & 7)];
        const p = on ? light : dark;
        o[i * 4] = p[0]; o[i * 4 + 1] = p[1]; o[i * 4 + 2] = p[2]; o[i * 4 + 3] = 255;
      }
    }
    c.putImageData(out, 0, 0);
  }

  // Crisp little pixel glyphs (fonts rarely agree on ◀ ▶ widths).
  const G = (d) => `<svg viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">${d}</svg>`;
  const GLYPH = {
    prev: G('<rect x="1" y="2" width="1.5" height="6"/><path d="M9 2v6L3 5z"/>'),
    next: G('<path d="M1 2v6l6-3z"/><rect x="7.5" y="2" width="1.5" height="6"/>'),
    play: G('<path d="M2.5 1.5v7l6-3.5z"/>'),
    pause: G('<rect x="2" y="2" width="2.2" height="6"/><rect x="5.8" y="2" width="2.2" height="6"/>'),
  };

  /* ── App ─────────────────────────────────────────── */

  function open(item) {
    if (!OS.wm?.open) { console.warn('Music: window manager unavailable'); return null; }
    const songs = (item && Array.isArray(item.music) ? item.music : []).map(s => ({ ...s, secs: parseDur(s.duration) }));

    const st = { cur: songs.length ? 0 : -1, sel: songs.length ? 0 : -1, playing: false, pos: 0, vol: 0.8, t0: 0 };
    let timer = 0, raf = 0, audio = null, seeking = false, lastPointer = 'mouse', closed = false;
    const NB = 12;
    const bars = new Array(NB).fill(0), targets = new Array(NB).fill(0), peaks = new Array(NB).fill(0);
    let colors = { hi: '#7dfcff', dim: '#9db1ff', riso: '#ff3b5c' };
    let cells = 20, cellW = 8;

    /* DOM */
    const root = el('div', 'mus-root');
    root.innerHTML = `
      <div class="mus-top">
        <div class="mus-art" aria-hidden="true"><canvas class="mus-art-cv"></canvas><span class="mus-art-tag">SIDE A</span></div>
        <div class="mus-readout" role="group" aria-label="Now playing">
          <span class="mus-legend" aria-hidden="true">┤ NOW PLAYING ├</span>
          <span class="mus-idx" aria-hidden="true"></span>
          <div class="mus-title"></div>
          <div class="mus-sub"></div>
          <div class="mus-time"><span class="mus-state">STOPPED</span><span class="mus-el">00:00</span><span class="mus-arrow">▸</span><span class="mus-rem">-00:00</span></div>
          <div class="mus-bar" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
            <span class="mus-br" aria-hidden="true">[</span>
            <span class="mus-track"><span class="mus-fill"></span></span>
            <span class="mus-br" aria-hidden="true">]</span>
          </div>
        </div>
        <canvas class="mus-viz" aria-hidden="true"></canvas>
      </div>
      <div class="mus-ctl">
        <div class="mus-transport">
          <button class="mus-btn mus-prev" type="button" aria-label="Previous">[${GLYPH.prev}]</button>
          <button class="mus-btn mus-play" type="button" aria-label="Play">[<span class="mus-pg">${GLYPH.play}</span>]</button>
          <button class="mus-btn mus-next" type="button" aria-label="Next">[${GLYPH.next}]</button>
        </div>
        <label class="mus-vol" title="Volume">
          <span class="mus-vol-lbl">VOL</span>
          <input class="mus-vol-range" type="range" min="0" max="100" value="80" aria-label="Volume">
          <span class="mus-vol-num">080</span>
        </label>
      </div>
      <div class="mus-list scroll" tabindex="-1">
        <table class="mus-table">
          <thead><tr><th class="mus-c-n">##</th><th>TITLE</th><th class="mus-c-ar">ARTIST</th><th class="mus-c-al">ALBUM</th><th class="mus-c-t">TIME</th></tr></thead>
          <tbody></tbody>
        </table>
        ${songs.length ? '' : '<div class="mus-empty">&gt; playlist is empty_</div>'}
      </div>`;

    const $ = s => root.querySelector(s);
    const ui = {
      play: $('.mus-play'), pg: $('.mus-pg'), prev: $('.mus-prev'), next: $('.mus-next'),
      vol: $('.mus-vol-range'), volNum: $('.mus-vol-num'),
      art: $('.mus-art-cv'), title: $('.mus-title'), sub: $('.mus-sub'), idx: $('.mus-idx'), state: $('.mus-state'),
      el: $('.mus-el'), rem: $('.mus-rem'), bar: $('.mus-bar'), track: $('.mus-track'), fill: $('.mus-fill'),
      viz: $('.mus-viz'), list: $('.mus-list'), tbody: $('tbody'),
    };
    const vctx = ui.viz.getContext('2d');

    ui.tbody.innerHTML = songs.map((s, i) => `
      <tr data-i="${i}" aria-selected="false">
        <td class="mus-c-n"><span class="mus-mark" aria-hidden="true"></span><span class="mus-num">${pad2(i + 1)}</span></td>
        <td class="mus-c-ti">${esc(s.title)}</td>
        <td class="mus-c-ar">${esc(s.artist)}</td>
        <td class="mus-c-al">${esc(s.album)}</td>
        <td class="mus-c-t">${esc(s.duration || fmt(s.secs))}</td>
      </tr>`).join('');
    const rows = [...ui.tbody.rows];

    function readColors() {
      const cs = getComputedStyle(root);
      colors = {
        hi: cs.getPropertyValue('--term-hi').trim() || colors.hi,
        dim: cs.getPropertyValue('--term-dim').trim() || colors.dim,
        riso: cs.getPropertyValue('--riso').trim() || colors.riso,
      };
      drawViz();
    }

    /* State → UI */
    const song = () => songs[st.cur];
    const length = () => (audio && isFinite(audio.duration) && audio.duration > 0 ? audio.duration : song()?.secs || 0);
    const position = () => {
      if (audio) return audio.currentTime || 0;
      return st.playing ? st.pos + (performance.now() - st.t0) / 1000 : st.pos;
    };

    let artFor = -1;
    function renderArt() {
      const s = song();
      if (!s || artFor === st.cur) return;
      artFor = st.cur;
      if (s.art) {
        const img = new Image();
        const want = st.cur;
        img.onload = () => { if (artFor === want) ditherInto(ui.art, s, img); };
        img.onerror = () => { if (artFor === want) ditherInto(ui.art, s); };
        img.src = s.art;
        ditherInto(ui.art, s);
      } else ditherInto(ui.art, s);
    }

    function renderSong() {
      const s = song();
      if (!s) {
        ui.title.textContent = 'NO SIGNAL';
        ui.sub.textContent = 'insert a song';
        ui.idx.textContent = '00/00';
        return;
      }
      ui.title.textContent = s.title || 'Untitled';
      ui.sub.innerHTML = `<span class="mus-ar">${esc(s.artist || 'unknown artist')}</span>${s.album ? ` <span class="mus-sl">/</span> <span class="mus-al">${esc(s.album)}</span>` : ''}`;
      ui.idx.textContent = `${pad2(st.cur + 1)}/${pad2(songs.length)}`;
      renderArt();
      rows.forEach((r, i) => {
        r.classList.toggle('mus-now', i === st.cur);
        r.querySelector('.mus-mark').textContent = i === st.cur ? '▸' : '';
      });
    }
    function renderSel() {
      rows.forEach((r, i) => { r.classList.toggle('mus-sel', i === st.sel); r.setAttribute('aria-selected', i === st.sel); });
    }
    function renderPlay() {
      ui.pg.innerHTML = st.playing ? GLYPH.pause : GLYPH.play;
      ui.play.setAttribute('aria-label', st.playing ? 'Pause' : 'Play');
      ui.play.classList.toggle('mus-on', st.playing);
      root.classList.toggle('mus-is-playing', st.playing);
      ui.state.textContent = !song() ? 'STOPPED' : st.playing ? 'PLAYING' : position() > 0 ? 'PAUSED' : 'READY';
      renderSong();
    }
    function measureBar() {
      const w = ui.track.clientWidth;
      if (!w) return;
      cellW = OS.isPhone?.() ? 9 : 8;
      cells = Math.max(4, Math.floor(w / cellW));
      ui.track.style.setProperty('--mus-cell', cellW + 'px');
      ui.track.style.setProperty('--mus-cells-w', cells * cellW + 'px');
      renderTime();
    }
    function renderTime() {
      const L = length(), p = clamp(position(), 0, L || 0);
      const pct = L ? (p / L) * 100 : 0;
      ui.el.textContent = fmt(p);
      ui.rem.textContent = '-' + fmt(L - p);
      const n = Math.round((pct / 100) * cells);
      ui.fill.style.width = n * cellW + 'px';
      ui.bar.setAttribute('aria-valuenow', Math.round(pct));
      ui.bar.setAttribute('aria-valuetext', `${fmt(p)} of ${fmt(L)}`);
    }

    /* Transport */
    function loadAudio() {
      if (audio) { audio.pause(); audio.src = ''; audio = null; }
      const s = song();
      if (s?.audio) {
        audio = new Audio(s.audio);
        audio.volume = st.vol;
        audio.preload = 'auto';
        audio.addEventListener('ended', () => next(true));
        audio.addEventListener('loadedmetadata', renderTime);
        audio.addEventListener('error', () => { audio = null; }); // fall back to simulation
      }
    }
    function setPlaying(on) {
      if (!song()) return;
      if (on === st.playing) return;
      if (on) {
        st.t0 = performance.now();
        if (audio) audio.play().catch(() => {});
        timer = setInterval(tick, 250);
        startViz();
      } else {
        st.pos = position();
        if (audio) audio.pause();
        clearInterval(timer); timer = 0;
      }
      st.playing = on;
      renderPlay();
      renderTime();
    }
    function playIndex(i, autoplay = true) {
      if (!songs.length) return;
      i = (i + songs.length) % songs.length;
      const was = st.playing;
      setPlaying(false);
      st.cur = i; st.pos = 0;
      st.sel = i; renderSel();
      loadAudio();
      renderSong();
      renderTime();
      if (autoplay || was) setPlaying(true);
      else renderPlay();
      rows[i]?.scrollIntoView?.({ block: 'nearest' });
    }
    function next(auto) { playIndex(st.cur + 1, auto ? true : st.playing); }
    function prev() {
      if (position() > 3) { seek(0); return; }
      playIndex(st.cur - 1, st.playing);
    }
    function toggle() {
      if (st.cur < 0) return;
      if (!st.playing && st.cur !== st.sel && st.sel >= 0) { playIndex(st.sel); return; }
      setPlaying(!st.playing);
    }
    function seek(sec) {
      const L = length();
      sec = clamp(sec, 0, Math.max(0, L - 0.05));
      if (audio) audio.currentTime = sec;
      st.pos = sec; st.t0 = performance.now();
      renderTime();
    }
    function tick() {
      if (!st.playing) return;
      if (!audio && position() >= length()) { next(true); return; }
      renderTime();
    }

    /* Visualizer: chunky block bars with a riso peak cap */
    function sizeViz() {
      measureBar();
      const r = ui.viz.getBoundingClientRect();
      if (!r.width) return;
      const dpr = window.devicePixelRatio || 1;
      ui.viz.width = Math.round(r.width * dpr);
      ui.viz.height = Math.round(r.height * dpr);
      drawViz();
    }
    function drawViz() {
      const W = ui.viz.width, H = ui.viz.height;
      if (!W || !H) return;
      vctx.clearRect(0, 0, W, H);
      const dpr = window.devicePixelRatio || 1;
      const rowsN = 12, gap = Math.max(1, Math.round(2 * dpr));
      const bw = Math.floor((W - gap * (NB - 1)) / NB), sh = Math.floor((H - gap * (rowsN - 1)) / rowsN);
      const x0 = Math.floor((W - (bw * NB + gap * (NB - 1))) / 2);
      for (let i = 0; i < NB; i++) {
        const x = x0 + i * (bw + gap);
        const lit = Math.round(bars[i] * rowsN), pk = Math.round(peaks[i] * rowsN);
        for (let j = 0; j < rowsN; j++) {
          const y = H - (j + 1) * sh - j * gap;
          if (j < lit) { vctx.globalAlpha = 1; vctx.fillStyle = colors.hi; }
          else if (j === pk && pk > 0) { vctx.globalAlpha = 1; vctx.fillStyle = colors.riso; }
          else { vctx.globalAlpha = 0.16; vctx.fillStyle = colors.dim; }
          vctx.fillRect(x, y, bw, sh);
        }
      }
      vctx.globalAlpha = 1;
    }
    let lastT = 0;
    function vizFrame(t) {
      raf = 0;
      if (closed) return;
      // step at ~20fps for a chunky, low-framerate feel
      if (t - lastT < 50) { raf = requestAnimationFrame(vizFrame); return; }
      lastT = t;
      let alive = false;
      for (let i = 0; i < NB; i++) {
        if (st.playing) {
          if (Math.random() < 0.35) {
            const base = 0.78 - Math.abs(i - NB * 0.3) / NB;
            targets[i] = clamp(base + (Math.random() - 0.4) * 0.6 + Math.sin(t / 340 + i) * 0.12, 0.08, 1);
          }
        } else targets[i] = 0;
        bars[i] += (targets[i] - bars[i]) * (st.playing ? 0.5 : 0.3);
        peaks[i] = bars[i] >= peaks[i] ? bars[i] + 1 / 12 : Math.max(0, peaks[i] - 0.025);
        if (bars[i] > 0.01 || peaks[i] > 0.01) alive = true;
      }
      drawViz();
      if (st.playing || alive) raf = requestAnimationFrame(vizFrame);
    }
    function startViz() {
      if (OS.reduceMotion?.()) return;
      if (!raf) raf = requestAnimationFrame(vizFrame);
    }

    /* Events */
    ui.play.addEventListener('click', toggle);
    ui.next.addEventListener('click', () => next(false));
    ui.prev.addEventListener('click', prev);
    const setVol = () => {
      st.vol = ui.vol.value / 100;
      if (audio) audio.volume = st.vol;
      ui.vol.style.setProperty('--mus-v', ui.vol.value + '%');
      ui.volNum.textContent = String(ui.vol.value).padStart(3, '0');
    };
    ui.vol.addEventListener('input', setVol);
    setVol();

    const seekFromEvent = e => {
      const r = ui.track.getBoundingClientRect();
      const w = cells * cellW || r.width;
      seek(clamp((e.clientX - r.left) / w, 0, 1) * length());
    };
    ui.bar.addEventListener('pointerdown', e => {
      if (!song()) return;
      seeking = true;
      ui.bar.setPointerCapture?.(e.pointerId);
      ui.bar.classList.add('mus-seeking');
      seekFromEvent(e);
      e.preventDefault();
    });
    ui.bar.addEventListener('pointermove', e => { if (seeking) seekFromEvent(e); });
    const endSeek = () => { seeking = false; ui.bar.classList.remove('mus-seeking'); };
    ui.bar.addEventListener('pointerup', endSeek);
    ui.bar.addEventListener('pointercancel', endSeek);
    ui.bar.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        seek(position() + (e.key === 'ArrowRight' ? 5 : -5));
        e.preventDefault(); e.stopPropagation();
      }
    });

    ui.tbody.addEventListener('pointerdown', e => { lastPointer = e.pointerType || 'mouse'; });
    ui.tbody.addEventListener('click', e => {
      const tr = e.target.closest('tr[data-i]');
      if (!tr) return;
      const i = +tr.dataset.i;
      if (lastPointer === 'touch') { playIndex(i); return; }
      st.sel = i; renderSel();
    });
    ui.tbody.addEventListener('dblclick', e => {
      const tr = e.target.closest('tr[data-i]');
      if (tr) playIndex(+tr.dataset.i);
    });

    function onKey(e, down) {
      if (e.target?.matches?.('input, textarea')) return false;
      if (!down) return e.key === ' '; // swallow keyup so a focused button doesn't also click
      switch (e.key) {
        case ' ': case 'Spacebar': toggle(); return true;
        case 'ArrowRight': next(false); return true;
        case 'ArrowLeft': prev(); return true;
        case 'ArrowDown': case 'ArrowUp': {
          if (!songs.length) return true;
          st.sel = clamp((st.sel < 0 ? 0 : st.sel + (e.key === 'ArrowDown' ? 1 : -1)), 0, songs.length - 1);
          renderSel();
          rows[st.sel]?.scrollIntoView?.({ block: 'nearest' });
          return true;
        }
        case 'Enter': if (st.sel >= 0) playIndex(st.sel); return true;
      }
      return false;
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sizeViz) : null;
    ro?.observe(ui.viz);
    ro?.observe(ui.track);
    const offTheme = OS.on('settings:theme', () => requestAnimationFrame(readColors));

    function cleanup() {
      closed = true;
      clearInterval(timer); timer = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (audio) { audio.pause(); audio.src = ''; audio = null; }
      ro?.disconnect();
      offTheme?.();
    }

    const win = OS.wm.open({
      key: 'music',
      title: item?.label || 'Music',
      icon: 'music',
      look: 'terminal',
      width: 660, height: 460, minWidth: 340, minHeight: 320,
      resizable: true,
      className: 'win-music',
      content: root,
      scroll: false,
      status: songs.length ? `${songs.length} track${songs.length === 1 ? '' : 's'} · ${fmt(songs.reduce((a, s) => a + s.secs, 0))} total · space play/pause · ←→ skip` : '',
      onClose: cleanup,
      onResize: sizeViz,
      onKey,
    });
    // If the key matched an existing window, our fresh DOM wasn't used: drop our state.
    if (win && win.body && !win.body.contains(root)) { cleanup(); return win; }

    loadAudio();
    renderSel();
    renderPlay();
    renderTime();
    requestAnimationFrame(() => { readColors(); sizeViz(); });
    return win;
  }

  OS.registerApp('music', { open });
})();
