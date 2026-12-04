/*
 * FX overlay: film grain, faint scanlines, vignette (+ bloom on phantom) in #fx,
 * and OS.fx.glitch(el?, { reveal }) — a brief sliced / RGB-split signal glitch.
 * Styles live in css/desktop.css (.fx-*). The grain moves with a CSS steps()
 * animation (compositor only); it pauses when the tab is hidden and under
 * reduced motion.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;
  const motion = () => !OS.reduceMotion();

  let root = null;

  function grainTile(size = 128) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const img = g.createImageData(size, size);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() < .5 ? 0 : 255;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = Math.random() * 255 | 0;
      }
      g.putImageData(img, 0, 0);
      return c.toDataURL('image/png');
    } catch { return ''; }
  }

  function mount() {
    root = document.getElementById('fx');
    if (!root || root.dataset.fx) return;
    root.dataset.fx = '1';
    const layer = cls => { const d = document.createElement('div'); d.className = cls; root.append(d); return d; };
    const grain = layer('fx-grain');
    const tile = grainTile();
    if (tile) grain.style.backgroundImage = `url(${tile})`;
    layer('fx-scan');
    layer('fx-bloom');
    layer('fx-vignette');

    const sync = () => root.classList.toggle('paused', document.hidden || !motion());
    document.addEventListener('visibilitychange', sync);
    try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync); } catch {}
    sync();
  }

  /* ── Glitch ────────────────────────────────────────── */

  const rnd = (a, b) => a + Math.random() * (b - a);
  const RGB = 'drop-shadow(-3px 0 0 rgba(255, 40, 100, .75)) drop-shadow(3px 0 0 rgba(40, 230, 255, .7))';

  // Element glitch. reveal:true = the element appears through the glitch (window open).
  function glitchEl(node, { reveal = false, duration = 180 } = {}) {
    if (!node?.animate || !motion()) return Promise.resolve();
    const n = 5, frames = [];
    for (let i = 0; i < n; i++) {
      const grow = reveal ? (i + 1) / n : 1;
      const band = Math.max(6, 100 * grow * rnd(.45, 1));
      const top = rnd(0, 100 - band);
      const full = !reveal && i % 2 === 1;
      frames.push({
        offset: i / n,
        clipPath: full ? 'inset(-20px -20px -20px -20px)' : `inset(${top.toFixed(1)}% -20px ${(100 - top - band).toFixed(1)}% -20px)`,
        transform: `translate(${rnd(-10, 10).toFixed(1)}px, 0) skewX(${rnd(-4, 4).toFixed(1)}deg)`,
        filter: RGB,
        opacity: reveal && i === 0 ? .7 : 1,
        easing: 'steps(1, end)',
      });
    }
    frames.push({ offset: 1, clipPath: 'inset(-20px -20px -20px -20px)', transform: 'none', filter: 'none', opacity: 1 });
    try { return node.animate(frames, { duration }).finished.catch(() => {}); }
    catch { return Promise.resolve(); }
  }

  // Whole-screen glitch: a few difference-blended bars + a horizontal jolt of the scene.
  function glitchScreen({ duration = 220 } = {}) {
    if (!root || !motion()) return Promise.resolve();
    const box = document.createElement('div');
    box.className = 'fx-glitch';
    const colors = ['var(--riso)', 'var(--term-hi)', 'var(--term-bg)', '#fff'];
    for (let i = 0; i < 5; i++) {
      const b = document.createElement('i');
      b.style.top = rnd(0, 96).toFixed(1) + '%';
      b.style.height = rnd(.6, 6).toFixed(1) + '%';
      b.style.background = colors[i % colors.length];
      b.style.transform = `translateX(${rnd(-30, 30).toFixed(0)}px)`;
      b.style.opacity = rnd(.25, .6).toFixed(2);
      box.append(b);
    }
    root.append(box);
    const steps = { easing: 'steps(1, end)' };
    const flick = box.animate?.([{ opacity: 1, ...steps }, { opacity: 0, ...steps }, { opacity: 1, ...steps }, { opacity: 0 }], { duration });
    ['wallpaper', 'desktop', 'windows'].forEach(id => {
      const t = document.getElementById(id);
      t?.animate?.([
        { transform: `translateX(${rnd(-6, 6).toFixed(1)}px)`, filter: RGB, ...steps },
        { transform: `translateX(${rnd(-4, 4).toFixed(1)}px)`, ...steps },
        { transform: 'none', filter: 'none' },
      ], { duration: duration * .7 });
    });
    const done = flick ? flick.finished.catch(() => {}) : Promise.resolve();
    return done.then(() => box.remove());
  }

  function glitch(node, opts) {
    if (node && !(node instanceof Element) && typeof node === 'object') { opts = node; node = null; }
    return node ? glitchEl(node, opts) : glitchScreen(opts);
  }

  mount();
  OS.on('settings:theme', () => glitchScreen());

  OS.fx = { glitch, mount };
})();
