/*
 * Wallpaper — one original scene per theme, drawn with CSS, inline SVG
 * (feTurbulence textures) and a little canvas:
 *   field   cobalt sky, hazy glass city, textured grass hills, chrome spheres
 *   wizard  royal-blue sky full of flickering mono data boxes, moss + mushrooms
 *   riso    cracked pale-blue / mustard paper with hot-pink engraving diagrams
 *   phantom washed lilac haze, red gothic filigree column, heavy grain
 *
 * OS.wallpaper = { list, render(), build(id, opts) → el, thumb(id) → el }
 *   opts.lite   fewer elements (thumbs, intro)
 *   opts.still  no motion
 *   opts.scoped carry the scene's own theme tokens (data-theme on the element)
 * Scenes use container units, so the same markup works as a thumbnail.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;

  const list = [
    { id: 'field', name: 'Field' },
    { id: 'wizard', name: 'Wizard' },
    { id: 'riso', name: 'Riso' },
    { id: 'phantom', name: 'Phantom' },
  ];

  /* ── helpers ─────────────────────────────────────────── */

  // Deterministic pseudo-random so a scene looks the same every visit.
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const r1 = n => Math.round(n * 10) / 10;
  const r2 = n => Math.round(n * 100) / 100;
  const fv = v => `style="fill:var(--${v})"`;
  const sv = v => `style="stroke:var(--${v})"`;
  const stop = (o, v, a = 1) => `<stop offset="${o}" style="stop-color:var(--${v})"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;
  const stopc = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;
  const svg = (cls, vb, inner, par = 'xMidYMid slice') =>
    `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="${par}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;
  const dot = (x, y, r) => { r = r1(r); return `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0`; };
  const mk = (base, parts) => x => parts.reduce((s, [a, f, p]) => s + a * Math.sin(x * f + p), base);
  const edge = (f, x0, x1, step = 10) => { let s = ''; for (let x = x0; x <= x1; x += step) s += (s ? 'L' : 'M') + x + ' ' + r1(f(x)); return s; };
  const area = (f, x0, x1, bottom, step) => edge(f, x0, x1, step) + `L${x1} ${bottom}L${x0} ${bottom}Z`;
  const minOf = (f, x0, x1) => { let m = 1e9; for (let x = x0; x <= x1; x += 10) m = Math.min(m, f(x)); return m; };
  // A noise texture tile used as an SVG pattern (rasterised once, then repeated).
  const noisePattern = (id, size, filterBody, tf, fillAttr = 'fill="#000"') =>
    `<filter id="${id}f" x="0" y="0" width="${size}" height="${size}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${filterBody}</filter>` +
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}" patternTransform="${tf}"><rect width="${size}" height="${size}" ${fillAttr} filter="url(#${id}f)"/></pattern>`;

  let uid = 0;

  /* ── Mirror-chrome sphere (viewBox 100×100) ──────────── */

  function sphereSVG(id, { haze = 0, towers = true } = {}) {
    const g = k => id + k;
    // horizon reflection: a "smile" curve, ground below it, sky above
    const qx = t => (1 - t) ** 2 * -2 + 2 * t * (1 - t) * 50 + t * t * 102;
    const qy = t => (1 - t) ** 2 * 54 + 2 * t * (1 - t) * 84 + t * t * 54;
    let tw = '';
    if (towers) {
      [[.3, 1.6, 7], [.335, 2.4, 11], [.37, 1.5, 6], [.43, 2, 9]].forEach(([t, w, h]) => {
        const x = qx(t), y = qy(t);
        const ang = Math.atan2(60 * (1 - 2 * t), 104) * 180 / Math.PI;
        tw += `<rect x="${r1(x - w / 2)}" y="${r1(y - h)}" width="${w}" height="${h}" transform="rotate(${r1(ang)} ${r1(x)} ${r1(y)})" ${fv('sky-top')} opacity=".5"/>`;
      });
    }
    let streaks = '';
    for (let i = 0; i < 7; i++) {
      const x0 = 6 + i * 14.5;
      streaks += `M${r1(x0)} ${r1(qy(x0 / 104) + 1)}Q${r1(x0 + (50 - x0) * .25)} 90 ${r1(50 + (x0 - 50) * .35)} 100`;
    }
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>
<clipPath id="${g('c')}"><circle cx="50" cy="50" r="50"/></clipPath>
<linearGradient id="${g('s')}" x1="0" y1="0" x2="0" y2="1">${stop(0, 'sky-top')}${stop(.36, 'sky-mid')}${stop(.62, 'sky-haze')}</linearGradient>
<linearGradient id="${g('g')}" x1="0" y1=".55" x2="0" y2="1">${stop(0, 'ground-2')}${stop(.3, 'ground-1')}${stop(1, 'ground-3')}</linearGradient>
<radialGradient id="${g('r')}" cx=".5" cy=".5" r=".5">${stopc(.6, '#000a22', 0)}${stopc(.88, '#000a22', .3)}${stopc(1, '#00051a', .82)}</radialGradient>
<radialGradient id="${g('h')}" cx=".5" cy=".5" r=".5">${stopc(0, '#fff')}${stopc(.4, '#fff', .85)}${stopc(1, '#fff', 0)}</radialGradient>
<radialGradient id="${g('k')}" cx=".5" cy=".5" r=".5">${stopc(0, '#fff', .9)}${stopc(1, '#fff', 0)}</radialGradient>
</defs><g clip-path="url(#${g('c')})">
<rect width="100" height="100" fill="url(#${g('s')})"/>
<ellipse cx="22" cy="57" rx="16" ry="4" fill="url(#${g('k')})" opacity=".7"/><ellipse cx="74" cy="58" rx="20" ry="4.5" fill="url(#${g('k')})" opacity=".6"/>
${tw}
<path d="M-2 54Q50 84 102 54L102 102L-2 102Z" fill="url(#${g('g')})"/>
<path d="${streaks}" fill="none" stroke="#082006" stroke-opacity=".28" stroke-width=".7"/>
<path d="M-2 54Q50 84 102 54" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.6"/>
<path d="M-2 52Q50 80 102 52" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="4"/>
<circle cx="29" cy="21" r="10" fill="url(#${g('k')})" opacity=".75"/><circle cx="29" cy="21" r="2.6" fill="#fff"/>
${haze ? `<rect width="100" height="100" ${fv('sky-haze')} opacity="${haze}"/>` : ''}
<circle cx="50" cy="50" r="50" fill="url(#${g('r')})"/>
<ellipse cx="35" cy="26" rx="14" ry="7" transform="rotate(-34 35 26)" fill="url(#${g('h')})" opacity=".55"/>
<path d="M14 80Q50 104 86 80" fill="none" ${sv('ground-2')} stroke-opacity=".5" stroke-width="1.4"/>
<circle cx="50" cy="50" r="49.3" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/>
</g></svg>`;
  }

  /* ── FIELD ───────────────────────────────────────────── */

  function field({ lite, u }) {
    const W = 1600, H = 1000;
    const R = rng(1234);
    const hills = [
      { f: mk(597, [[6, .0061, 1], [4, .017, 2], [2, .041, .5]]), span: 40, haze: .5 },
      { f: mk(638, [[15, .0043, 2.2], [6, .0121, .3], [2.5, .033, 1]]), span: 80, haze: .26 },
      { f: mk(716, [[30, .0032, 4.1], [11, .0093, 1.2], [3.5, .027, 2]]), span: 150, haze: .08 },
      { f: mk(846, [[38, .0025, .4], [14, .0071, 2.6], [4, .021, 1]]), span: 160, haze: 0 },
    ];

    // Grass noise: A = horizontally stretched mottling (distance), B = vertical blades (near)
    const grassA = `<feTurbulence type="fractalNoise" baseFrequency=".03 .11" numOctaves="3" seed="4" stitchTiles="stitch" result="n"/>
<feColorMatrix in="n" values="0 0 0 0 .03 0 0 0 0 .1 0 0 0 0 .02 2.4 0 0 0 -1.02" result="d"/>
<feColorMatrix in="n" values="0 0 0 0 .86 0 0 0 0 .95 0 0 0 0 .6 0 -2.6 0 0 1.16" result="l"/>
<feMerge><feMergeNode in="d"/><feMergeNode in="l"/></feMerge>`;
    const grassB = `<feTurbulence type="fractalNoise" baseFrequency=".2 .028" numOctaves="3" seed="9" stitchTiles="stitch" result="n"/>
<feColorMatrix in="n" values="0 0 0 0 .02 0 0 0 0 .08 0 0 0 0 .01 2.8 0 0 0 -1.25" result="d"/>
<feColorMatrix in="n" values="0 0 0 0 .87 0 0 0 0 .96 0 0 0 0 .62 0 -3 0 0 1.3" result="l"/>
<feMerge><feMergeNode in="d"/><feMergeNode in="l"/></feMerge>`;

    let defs = '';
    defs += noisePattern(u + 'p0', 240, grassA, 'scale(.3 .2)');
    defs += noisePattern(u + 'p1', 240, grassA, 'scale(.5 .32)');
    defs += noisePattern(u + 'p2', 240, grassA, 'scale(.8 .55)');
    defs += noisePattern(u + 'q2', 240, grassB, 'scale(.6 .5)');
    defs += noisePattern(u + 'p3', 240, grassA, 'scale(1.3 .9)');
    defs += noisePattern(u + 'q3', 240, grassB, 'scale(1.05 1)');
    hills.forEach((h, i) => {
      const m = minOf(h.f, 0, W);
      defs += `<linearGradient id="${u}h${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(m)}" x2="0" y2="${r1(m + h.span)}">${stop(0, 'ground-2')}${stop(.45, 'ground-1')}${stop(1, 'ground-3')}</linearGradient>`;
      defs += `<clipPath id="${u}c${i}"><path d="${area(h.f, -20, W + 20, H + 20, 20)}"/></clipPath>`;
    });
    defs += `<linearGradient id="${u}hz" x1="0" y1="0" x2="0" y2="1">${stop(0, 'sky-haze', 0)}${stop(.72, 'sky-haze', .55)}${stop(1, 'sky-haze', .9)}</linearGradient>`;
    defs += `<radialGradient id="${u}chr" cx=".5" cy=".5" r=".5">${stop(0, 'sky-haze', .7)}${stop(.55, 'sky-haze', .35)}${stop(1, 'sky-haze', 0)}</radialGradient>`;
    defs += `<linearGradient id="${u}ch" x1="0" y1="0" x2="0" y2="1">${stop(0, 'sky-haze', .15)}${stop(1, 'sky-haze', .72)}</linearGradient>`;
    defs += `<radialGradient id="${u}cl" cx=".5" cy=".62" r=".5" fx=".5" fy=".35">${stopc(0, '#fff', .95)}${stopc(.55, '#fff', .62)}${stop(1, 'sky-haze', 0)}</radialGradient>`;
    defs += `<linearGradient id="${u}tf" x1="0" y1="0" x2="0" y2="1">${stop(0, 'sky-mid')}${stop(.42, 'sky-top')}${stop(.74, 'sky-haze')}${stop(1, 'sky-mid')}</linearGradient>`;
    defs += `<linearGradient id="${u}ts" x1="0" y1="0" x2="0" y2="1">${stop(0, 'sky-top')}${stopc(1, '#061445')}</linearGradient>`;
    defs += `<linearGradient id="${u}tg" x1="0" y1="0" x2="1" y2="1">${stopc(.35, '#fff', 0)}${stopc(.5, '#fff', .35)}${stopc(.62, '#fff', 0)}</linearGradient>`;
    defs += `<pattern id="${u}win" patternUnits="userSpaceOnUse" width="5" height="6"><path d="M0 .5H5M.5 0V6" stroke="#fff" stroke-opacity=".3" stroke-width=".5"/></pattern>`;
    defs += `<radialGradient id="${u}sun" cx=".16" cy=".5" r=".75">${stopc(0, '#fff6d8', .2)}${stopc(1, '#fff6d8', 0)}</radialGradient>`;
    defs += `<radialGradient id="${u}cs" cx=".5" cy=".5" r=".5">${stopc(0, '#061a04', .38)}${stopc(1, '#061a04', 0)}</radialGradient>`;
    defs += `<linearGradient id="${u}fg" x1="0" y1="0" x2="0" y2="1">${stopc(0, '#071a03', 0)}${stopc(1, '#071a03', .5)}</linearGradient>`;

    let body = '';
    // horizon haze (aligned with the hills, so it works at every aspect)
    body += `<rect x="0" y="360" width="${W}" height="252" fill="url(#${u}hz)"/>`;
    // low cloud bank
    for (let i = 0, n = lite ? 12 : 26; i < n; i++) {
      body += `<ellipse cx="${r1(R() * 1700 - 50)}" cy="${r1(588 - R() * 30)}" rx="${r1(70 + R() * 170)}" ry="${r1(12 + R() * 26)}" fill="url(#${u}cl)"/>`;
    }
    // glass towers
    const towers = [
      { x: 664, w: 30, h: 130, d: 9 },
      { x: 708, w: 40, h: 200, d: 12, crown: 1 },
      { x: 768, w: 26, h: 104, d: 8 },
      { x: 898, w: 34, h: 166, d: 10, crown: 2 },
    ];
    const base = 612;
    towers.forEach(t => {
      const y = base - t.h;
      body += `<path d="M${t.x + t.w} ${y}l${t.d} ${-t.d * .45}V${base}H${t.x + t.w}Z" fill="url(#${u}ts)" opacity=".92"/>`;
      body += `<path d="M${t.x} ${y}h${t.w}l${t.d} ${-t.d * .45}h${-t.w}Z" ${fv('sky-haze')} opacity=".8"/>`;
      body += `<rect x="${t.x}" y="${y}" width="${t.w}" height="${t.h}" fill="url(#${u}tf)"/>`;
      body += `<rect x="${t.x}" y="${y}" width="${t.w}" height="${t.h}" fill="url(#${u}win)"/>`;
      body += `<rect x="${t.x}" y="${y}" width="${t.w}" height="${t.h}" fill="url(#${u}tg)"/>`;
      body += `<path d="M${t.x + t.w + t.d * .5} ${y}V${base}" stroke="#fff" stroke-opacity=".18" stroke-width=".6"/>`;
      if (t.crown === 1) body += `<path d="M${t.x + t.w / 2} ${y - t.d * .2}v-34" stroke="#cfd9ef" stroke-width="1.2"/><circle cx="${t.x + t.w / 2}" cy="${y - 34}" r="1.4" fill="#ff5a6e"/>`;
      if (t.crown === 2) body += `<rect x="${t.x + 6}" y="${y - 12}" width="${t.w - 12}" height="12" fill="url(#${u}tf)"/><rect x="${t.x + 6}" y="${y - 12}" width="${t.w - 12}" height="12" fill="url(#${u}win)"/>`;
    });
    // low city strip
    let lowA = '', lowB = '';
    for (let x = 540; x < 1080;) {
      const w = 8 + R() * 18, h = 8 + R() * 30;
      (R() < .5 ? (lowA += `M${r1(x)} ${base}v${r1(-h)}h${r1(w - 2)}v${r1(h)}Z`) : (lowB += `M${r1(x)} ${base}v${r1(-h)}h${r1(w - 2)}v${r1(h)}Z`));
      x += w;
    }
    body += `<path d="${lowA}" ${fv('sky-mid')} opacity=".85"/><path d="${lowB}" ${fv('sky-top')} opacity=".7"/>`;
    body += `<path d="${lowA}${lowB}" fill="url(#${u}win)" opacity=".7"/>`;
    // aerial perspective over the city
    body += `<ellipse cx="820" cy="${base}" rx="460" ry="${base - 360}" fill="url(#${u}chr)"/>`;

    // hills, back to front
    const pats = [[`${u}p0`], [`${u}p1`], [`${u}p2`, `${u}q2`], [`${u}p3`, `${u}q3`]];
    const flowerCols = ['#fff7c2', '#ffffff', '#ffe24d', '#f4ecff'];
    const fCount = lite ? [0, 8, 14, 18] : [0, 22, 40, 56];
    hills.forEach((h, i) => {
      const d = area(h.f, -20, W + 20, H + 20, i < 2 ? 10 : 8);
      body += `<path d="${d}" fill="url(#${u}h${i})"/>`;
      pats[i].forEach(p => { body += `<path d="${d}" fill="url(#${p})"/>`; });
      // backlit crest
      body += `<path d="${edge(h.f, -20, W + 20, 10)}" fill="none" ${sv('ground-2')} stroke-opacity="${i < 2 ? .35 : .55}" stroke-width="${i < 2 ? 1 : 2}"/>`;
      // cloud shadows drifting over the near hills
      if (i >= 2) {
        const cx = i === 2 ? 1180 : 360, cy = h.f(cx) + (i === 2 ? 40 : 70);
        body += `<g clip-path="url(#${u}c${i})"><ellipse cx="${cx}" cy="${r1(cy)}" rx="${i === 2 ? 300 : 420}" ry="${i === 2 ? 45 : 70}" fill="url(#${u}cs)"/></g>`;
      }
      if (h.haze) body += `<path d="${d}" ${fv('sky-haze')} opacity="${h.haze}"/>`;
      // wildflowers in clusters, larger toward the camera
      if (fCount[i]) {
        const buckets = flowerCols.map(() => '');
        for (let k = 0; k < fCount[i]; k++) {
          const cx = R() * W, cy = h.f(cx) + 6 + R() * (i === 3 ? 140 : 70);
          const persp = .4 + (cy - 600) / 400 * 2;
          const n = 3 + (R() * 7 | 0);
          for (let j = 0; j < n; j++) {
            const x = cx + (R() - .5) * 46 * persp, y = cy + (R() - .5) * 9 * persp;
            if (y < h.f(x) + 2) continue;
            const c = (R() * flowerCols.length) | 0;
            buckets[c] += dot(x, y, Math.max(.5, (.4 + R() * .55) * persp));
          }
        }
        buckets.forEach((b, c) => { if (b) body += `<path d="${b}" fill="${flowerCols[c]}" opacity=".9"/>`; });
      }
      // tiny chrome sphere resting far away on the second hill
      if (i === 1) {
        let bx = 700, gap = -1;
        for (let x = 640; x <= 960; x += 4) { const g = hills[2].f(x) - h.f(x); if (g > gap) { gap = g; bx = x; } }
        const by = h.f(bx) + Math.min(12, gap * .35), r = 7;
        body += `<ellipse cx="${bx}" cy="${r1(by)}" rx="11" ry="2.2" fill="#041402" opacity=".5"/>`;
        body += `<svg x="${bx - r}" y="${r1(by - 2 * r + .8)}" width="${2 * r}" height="${2 * r}" viewBox="0 0 100 100">${sphereSVG(u + 'ts', { haze: .3, towers: false }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
      }
    });
    // warm sunlight from the left
    body += `<path d="${area(hills[1].f, -20, W + 20, H + 20, 20)}" fill="url(#${u}sun)"/>`;
    // foreground grass blades
    let bladeD = '', bladeL = '';
    for (let i = 0, n = lite ? 110 : 260; i < n; i++) {
      const x = R() * (W + 40) - 20, h = 22 + R() * 80 * (R() < .2 ? 1.5 : 1), w = 2 + R() * 4, lean = (R() - .5) * 46;
      const p = `M${r1(x - w / 2)} ${H + 4}Q${r1(x + lean * .35)} ${r1(H - h * .6)} ${r1(x + lean)} ${r1(H - h)}Q${r1(x + lean * .4 + w * .4)} ${r1(H - h * .5)} ${r1(x + w / 2)} ${H + 4}Z`;
      if (R() < .6) bladeD += p; else bladeL += p;
    }
    body += `<rect x="0" y="870" width="${W}" height="130" fill="url(#${u}fg)"/>`;
    body += `<path d="${bladeL}" ${fv('ground-1')}/><path d="${bladeD}" ${fv('ground-3')}/>`;

    const land = svg('fd-land', `0 0 ${W} ${H}`, `<defs>${defs}</defs>${body}`, 'xMidYMax slice');

    // floating spheres (HTML layers, so drifting never repaints the land)
    const SPH = [
      { l: 57, t: 7, s: 31, lp: 50, tp: 43, sp: 40, dx: -1.2, dy: 1.6, d: 52 },
      { l: 10, t: 33, s: 13, lp: 5, tp: 52, sp: 17, dx: 1.4, dy: -1.3, d: 41 },
      { l: 38, t: 21, s: 5.5, lp: 30, tp: 47, sp: 7, dx: .9, dy: 1, d: 33, haze: .3 },
    ];
    const spheres = SPH.map((p, i) =>
      `<div class="fd-sphere" style="--l:${p.l}%;--t:${p.t}%;--s:${p.s}cqmin;--lp:${p.lp}%;--tp:${p.tp}%;--sp:${p.sp}cqw;--dx:${p.dx}cqw;--dy:${p.dy}cqh;--d:${p.d}s;--dl:${-i * 11}s">${sphereSVG(u + 's' + i, { haze: p.haze || 0 })}</div>`).join('');

    // out-of-focus blades in the bottom corners (photographic depth)
    let blur = '';
    if (!lite) {
      const B = rng(77);
      let d = '';
      for (let i = 0; i < 9; i++) {
        const x = 20 + B() * 260, h = 120 + B() * 170, lean = (B() - .3) * 120, w = 10 + B() * 10;
        d += `M${r1(x - w / 2)} 305Q${r1(x + lean * .3)} ${r1(300 - h * .6)} ${r1(x + lean)} ${r1(300 - h)}Q${r1(x + lean * .4 + w * .5)} ${r1(300 - h * .5)} ${r1(x + w / 2)} 305Z`;
      }
      const bl = svg('fd-blur', '0 0 300 300', `<path d="${d}" fill="#0d2a07"/>`, 'xMidYMax meet');
      blur = `<div class="fd-blurs fd-blur-l">${bl}</div><div class="fd-blurs fd-blur-r">${bl}</div>`;
    }

    return `<div class="fd-sky"></div><div class="fd-sun"></div>${land}${spheres}${blur}<div class="fd-vig"></div>`;
  }

  /* ── WIZARD ──────────────────────────────────────────── */

  const satCache = new Map();
  function satURL(seed) {
    if (satCache.has(seed)) return satCache.get(seed);
    let url = '';
    try {
      const S = 40, G = 6, R = rng(seed * 97 + 13);
      const grid = Array.from({ length: (G + 1) * (G + 1) }, () => R());
      const c = document.createElement('canvas');
      c.width = c.height = S;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(S, S);
      const pal = seed % 3 === 0
        ? [[54, 60, 58], [92, 98, 96], [140, 146, 140], [190, 194, 188], [230, 232, 228]]
        : [[30, 58, 34], [58, 92, 52], [96, 122, 70], [140, 138, 104], [176, 170, 150]];
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const gx = x / S * G, gy = y / S * G, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy;
        const a = grid[iy * (G + 1) + ix], b = grid[iy * (G + 1) + ix + 1], cc = grid[(iy + 1) * (G + 1) + ix], d = grid[(iy + 1) * (G + 1) + ix + 1];
        let v = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy;
        v = Math.min(.999, Math.max(0, v * .8 + R() * .3 - .05));
        const p = pal[(v * pal.length) | 0], o = (y * S + x) * 4;
        img.data[o] = p[0]; img.data[o + 1] = p[1]; img.data[o + 2] = p[2]; img.data[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      // a road / river line
      ctx.strokeStyle = seed % 2 ? 'rgba(230,230,210,.7)' : 'rgba(40,60,90,.8)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, R() * S); ctx.bezierCurveTo(S * .3, R() * S, S * .6, R() * S, S, R() * S); ctx.stroke();
      url = c.toDataURL();
    } catch { url = ''; }
    satCache.set(seed, url);
    return url;
  }

  function wizard({ lite, u }) {
    const R = rng(4242);
    const pad = (s, n) => String(s).padStart(n, '0');
    const num = (a, b, d) => (a + R() * (b - a)).toFixed(d);
    const hex = n => Array.from({ length: n }, () => '0123456789ABCDEF'[(R() * 16) | 0]).join('');
    const live = s => `<span class="wz-live">${s}</span>`;
    const img = s => satURL(s) ? `<img class="wz-img" src="${satURL(s)}" alt="">` : '<i class="wz-img"></i>';
    const DIRS = ['N ', 'NE', 'E ', 'SE', 'S ', 'SW', 'W ', 'NW'];
    const LOG = ['> scanning field', '> signal .... weak', '> dream index 0.82', '> moss density HIGH', '> clouds: none', '> sky: #2430D8', '> waiting for key', '> lens 04 clean', '> horizon lock OK'];
    const BOX = {
      coords: () => ['COORD', `LAT  ${live(num(10, 70, 4))}°N\nLON ${live(pad(num(0, 179, 4), 8))}°W\nALT  ${live(pad(num(0, 900, 1), 5))} m\nHDG  ${pad((R() * 360) | 0, 3)}°`],
      hex: () => ['MEM', Array.from({ length: 5 }, () => `${pad(((R() * 65535) | 0).toString(16).toUpperCase(), 4)}  ${live([hex(2), hex(2), hex(2), hex(2)].join(' '))}`).join('\n')],
      table: () => ['TABLE', 'ID SECT  VAL\n' + Array.from({ length: 4 }, (_, i) => `${pad(i + 1, 2)} ${DIRS[(R() * 8) | 0]}   ${live(num(0, 1, 3))}`).join('\n')],
      clock: () => ['CLOCK', `UTC <span class="wz-clock">14:22:07.3</span>\nT+  ${live('00:' + pad((R() * 60) | 0, 2) + ':' + pad((R() * 60) | 0, 2))}\nORB ${pad((R() * 999) | 0, 3)}  FR ${live(pad((R() * 9999) | 0, 4))}`],
      sat: () => ['SAT', null, `${img((R() * 900) | 0)}<pre>SAT-${pad((R() * 40) | 0, 2)}\nPASS ${live(String((R() * 9) | 0))}\n${num(0, 90, 2)}°</pre>`],
      bars: () => ['LEVEL', Array.from({ length: 3 }, () => { const k = 1 + ((R() * 8) | 0); return `${hex(2)} [${'#'.repeat(k)}${'.'.repeat(8 - k)}] ${live(pad(k * 12 + ((R() * 9) | 0), 2))}%`; }).join('\n')],
      log: () => { const o = (R() * LOG.length) | 0; return ['LOG', [0, 2, 4, 6].map(k => LOG[(o + k) % LOG.length]).join('\n')]; },
      grid: () => ['GRID', null, `<span class="wz-imgs">${img((R() * 900) | 0)}${img((R() * 900) | 0)}${img((R() * 900) | 0)}${img((R() * 900) | 0)}</span><pre>TILE ${live(hex(3))}</pre>`],
    };
    const types = Object.keys(BOX);
    const N = lite ? 9 : 24, cols = lite ? 3 : 6, rows = Math.ceil(N / cols);
    const cw = 96 / cols, ch = 64 / rows;
    let boxes = '';
    for (let i = 0; i < N; i++) {
      const c = i % cols, r = (i / cols) | 0;
      const x = 2 + c * cw + R() * cw * .22, y = 5 + r * ch + R() * ch * .3, w = cw * (.66 + R() * .22);
      const pc = i % 3, pr = (i / 3) | 0;
      const xs = 2 + pc * 32.6 + R() * 2.5, ys = 7 + pr * 10.8 + R() * 1.4, ws = 28 + R() * 2;
      const [label, text, html] = BOX[types[(i * 5 + ((R() * 3) | 0)) % types.length]]();
      const big = !lite && R() < .18 ? ' wz-big' : '';
      const solid = R() < .5 ? ' wz-solid' : '';
      boxes += `<div class="wz-box${big}${solid}${i >= 18 ? ' wz-xs-hide' : ''}" style="--x:${r2(x)}%;--y:${r2(y)}%;--w:${r2(w)}%;--xs:${r2(xs)}%;--ys:${r2(ys)}%;--ws:${r2(ws)}%">` +
        `<span class="wz-tag">[${pad(i, 2)}] ${label}</span>${html || `<pre>${text}</pre>`}</div>`;
    }
    // hairline instruments: crosshairs and rules
    let hair = '';
    [[22, 44, 3], [71, 28, 4.5], [48, 61, 2.5]].forEach(([x, y, r]) => {
      hair += `<circle cx="${x}" cy="${y}" r="${r}" fill="none"/><path d="M${x - r * 1.8} ${y}h${r * 3.6}M${x} ${y - r * 1.8}v${r * 3.6}"/>`;
    });
    hair += `<path d="M0 38.5H100M63 0V78" stroke-dasharray=".6 .9"/>`;
    const hairSVG = svg('wz-hair', '0 0 100 100', `<g fill="none" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".5">${hair}</g>`);

    // moss + mushrooms
    const MW = 1600, MH = 320;
    const mf = mk(84, [[10, .006, 1], [6, .019, 2], [3, .05, .3], [1.6, .13, 1]]);
    const mf2 = mk(168, [[14, .0045, 3], [6, .015, .7], [2.5, .06, 2]]);
    const M = rng(31);
    let bumps = '', bumps2 = '';
    for (let x = -10; x < MW + 10; x += 5 + M() * 5) bumps += dot(x, mf(x) + 2, 2 + M() * 4);
    for (let x = -10; x < MW + 10; x += 6 + M() * 6) bumps2 += dot(x, mf2(x) + 2, 2.5 + M() * 5);
    const moss = `<feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="5" stitchTiles="stitch" result="n"/>
<feDiffuseLighting in="n" surfaceScale="5" diffuseConstant="1.15" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="42"/></feDiffuseLighting>
<feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0"/>`;
    let mdefs = noisePattern(u + 'm1', 200, moss, 'scale(.8)', fv('ground-2')) + noisePattern(u + 'm2', 200, moss, 'scale(1.3 1.1)', fv('ground-1'));
    mdefs += `<linearGradient id="${u}mc" x1="0" y1="0" x2="0" y2="1">${stop(0, 'beige-1')}${stop(.7, 'beige-2')}${stop(1, 'beige-3')}</linearGradient>`;
    mdefs += `<linearGradient id="${u}md" x1="0" y1="0" x2="0" y2="1">${stopc(0, '#020a03', 0)}${stopc(1, '#020a03', .6)}</linearGradient>`;
    let mbody = `<path d="${area(mf, -10, MW + 10, MH + 10, 10)}${bumps}" ${fv('ground-3')}/>`;
    mbody += `<path d="${area(mf, -10, MW + 10, MH + 10, 10)}${bumps}" fill="url(#${u}m1)" opacity=".95"/>`;
    // moss sporophytes
    let stalks = '', caps = '';
    for (let i = 0, n = lite ? 24 : 70; i < n; i++) {
      const x = M() * MW, y = mf(x) + 4, h = 10 + M() * 22, b = (M() - .5) * 8;
      stalks += `M${r1(x)} ${r1(y)}q${r1(b * .3)} ${r1(-h / 2)} ${r1(b)} ${r1(-h)}`;
      caps += dot(x + b, y - h, 1.3 + M() * .8);
    }
    mbody += `<path d="${stalks}" fill="none" stroke="#b39d58" stroke-width="1" opacity=".85"/><path d="${caps}" fill="#dcc47e"/>`;
    // shelf-mushroom clusters
    const cluster = (cx, s) => {
      const cy = mf(cx) + 10;
      let g = `<ellipse cx="${r1(cx)}" cy="${r1(cy + 8 * s)}" rx="${r1(44 * s)}" ry="${r1(12 * s)}" fill="#0a2410" opacity=".7"/>`;
      g += `<path d="M${r1(cx - 22 * s)} ${r1(cy + 10 * s)}C${r1(cx - 20 * s)} ${r1(cy - 40 * s)} ${r1(cx + 18 * s)} ${r1(cy - 46 * s)} ${r1(cx + 24 * s)} ${r1(cy + 10 * s)}Z" fill="#3b3524"/>`;
      g += `<path d="M${r1(cx - 22 * s)} ${r1(cy + 10 * s)}C${r1(cx - 20 * s)} ${r1(cy - 40 * s)} ${r1(cx + 18 * s)} ${r1(cy - 46 * s)} ${r1(cx + 24 * s)} ${r1(cy + 10 * s)}Z" fill="url(#${u}m2)" opacity=".55"/>`;
      const caps = [];
      for (let k = 0, n = 4 + ((M() * 3) | 0); k < n; k++) caps.push({ x: cx + (M() - .5) * 56 * s, y: cy - 4 * s - M() * 34 * s, w: (13 + M() * 15) * s });
      caps.sort((a, b) => a.y - b.y).forEach(({ x, y, w }) => {
        const h = w * .5;
        g += `<path d="M${r1(x - w)} ${r1(y)}Q${r1(x)} ${r1(y + h * .6)} ${r1(x + w)} ${r1(y)}Z" fill="#4a4230" opacity=".6"/>`;
        g += `<path d="M${r1(x - w)} ${r1(y)}C${r1(x - w * .9)} ${r1(y - h * 1.25)} ${r1(x + w * .9)} ${r1(y - h * 1.25)} ${r1(x + w)} ${r1(y)}Q${r1(x)} ${r1(y + h * .32)} ${r1(x - w)} ${r1(y)}Z" fill="url(#${u}mc)"/>`;
        g += `<path d="M${r1(x - w * .72)} ${r1(y - h * .1)}C${r1(x - w * .6)} ${r1(y - h * .82)} ${r1(x + w * .6)} ${r1(y - h * .82)} ${r1(x + w * .72)} ${r1(y - h * .1)}M${r1(x - w * .42)} ${r1(y - h * .3)}C${r1(x - w * .34)} ${r1(y - h * .66)} ${r1(x + w * .34)} ${r1(y - h * .66)} ${r1(x + w * .42)} ${r1(y - h * .3)}" fill="none" ${sv('beige-3')} stroke-width=".8" opacity=".6"/>`;
        g += `<path d="M${r1(x - w * .98)} ${r1(y - h * .05)}Q${r1(x)} ${r1(y + h * .36)} ${r1(x + w * .98)} ${r1(y - h * .05)}" fill="none" stroke="#fffaf0" stroke-width=".9" opacity=".55"/>`;
      });
      // two little button mushrooms
      for (let k = 0; k < 2; k++) {
        const x = cx + (k ? 34 : -36) * s + (M() - .5) * 8, y = mf(x) + 12 * s, h = (10 + M() * 8) * s, w = (5 + M() * 3) * s;
        g += `<path d="M${r1(x - 1.4 * s)} ${r1(y)}l${r1(.6 * s)} ${r1(-h)}h${r1(1.6 * s)}l${r1(.6 * s)} ${r1(h)}Z" ${fv('beige-2')}/>`;
        g += `<path d="M${r1(x - w)} ${r1(y - h + 1)}Q${r1(x)} ${r1(y - h - w * 1.3)} ${r1(x + w)} ${r1(y - h + 1)}Z" fill="url(#${u}mc)"/>`;
      }
      return g;
    };
    [[150, .9], [470, 1.1], [800, 1.55], [1130, 1], [1450, .9]].forEach(([x, s]) => { mbody += cluster(x, s); });
    mbody += `<path d="${area(mf2, -10, MW + 10, MH + 10, 10)}${bumps2}" ${fv('ground-3')}/>`;
    mbody += `<path d="${area(mf2, -10, MW + 10, MH + 10, 10)}${bumps2}" fill="url(#${u}m2)" opacity=".9"/>`;
    mbody += `<rect x="0" y="200" width="${MW}" height="120" fill="url(#${u}md)"/>`;
    const ground = svg('wz-moss', `0 0 ${MW} ${MH}`, `<defs>${mdefs}</defs>${mbody}`, 'xMidYMax slice');

    return `<div class="wz-sky"></div>${hairSVG}<div class="wz-boxes">${boxes}</div>${ground}`;
  }

  // flicker a few characters; keep the clocks running
  function wizardInit(el) {
    const lives = [...el.querySelectorAll('.wz-live')];
    const clocks = [...el.querySelectorAll('.wz-clock')];
    const boxes = [...el.querySelectorAll('.wz-box')];
    let n = 0, lit = null;
    const HEX = '0123456789ABCDEF';
    el._tick = () => {
      n++;
      for (let k = 0; k < 2 && lives.length; k++) {
        const s = lives[(Math.random() * lives.length) | 0];
        const t = s.textContent, i = (Math.random() * t.length) | 0, ch = t[i];
        let rep = null;
        if (/\d/.test(ch)) rep = String((Math.random() * 10) | 0);
        else if (/[A-F]/.test(ch)) rep = HEX[(Math.random() * 16) | 0];
        if (rep != null) s.textContent = t.slice(0, i) + rep + t.slice(i + 1);
      }
      if (n % 6 === 0) {
        const d = new Date(), p = v => String(v).padStart(2, '0');
        const txt = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}.${(d.getUTCMilliseconds() / 100) | 0}`;
        clocks.forEach(c => { c.textContent = txt; });
      }
      if (lit) { lit.classList.remove('wz-blink'); lit = null; }
      if (boxes.length && Math.random() < .07) { lit = boxes[(Math.random() * boxes.length) | 0]; lit.classList.add('wz-blink'); }
    };
  }

  /* ── RISO ────────────────────────────────────────────── */

  const star = (x, y, r) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r;
      d += (i ? 'L' : 'M') + r1(x + rr * Math.cos(a)) + ' ' + r1(y + rr * Math.sin(a));
    }
    return d + 'Z';
  };
  const label = (x, y, t, size = 26) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" text-anchor="middle" dominant-baseline="middle">${t}</text>`;

  function circleDiagram(u) {
    const O = [300, 300], r = 230;
    const P = a => [O[0] + r * Math.cos(a * Math.PI / 180), O[1] - r * Math.sin(a * Math.PI / 180)];
    const pts = { A: P(205), B: P(335), C: P(62), D: P(124), F: P(270) };
    const L = (a, b) => `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
    let hatch = '';
    for (let i = -600; i < 600; i += 7) hatch += `M${i} 0L${i + 600} 600`;
    const F = pts.F;
    const pink =
      `<circle cx="300" cy="300" r="${r}" stroke-width="2.6"/><circle cx="300" cy="300" r="${r + 4}" stroke-width=".8"/>` +
      `<circle cx="300" cy="300" r="150" stroke-dasharray="7 6" stroke-width="1.2"/>` +
      `<path d="${L(pts.A, pts.B)}${L(pts.A, pts.C)}${L(pts.B, pts.D)}${L(O, pts.A)}${L(O, pts.B)}" stroke-width="1.6"/>` +
      `<path d="M-40 300H640M${r1(F[0] - 330)} ${r1(F[1])}H${r1(F[0] + 330)}${L(O, pts.C)}${L(O, pts.D)}M300 30V600" stroke-dasharray="10 7" stroke-width="1.1"/>` +
      `<path d="M260 300A40 40 0 0 1 263.7 283.1" stroke-width="1.4"/><path d="M342 300A42 42 0 0 0 338 282" stroke-width="1.4"/>` +
      `<mask id="${u}cm"><rect width="600" height="600" fill="#000"/><circle cx="300" cy="300" r="${r}" fill="#fff"/><circle cx="348" cy="272" r="206" fill="#000"/></mask>` +
      `<path d="${hatch}" stroke-width=".9" mask="url(#${u}cm)"/>` +
      `<path d="${Object.values(pts).map(p => dot(p[0], p[1], 5)).join('')}${dot(300, 300, 4)}" class="rs-fill"/>` +
      `<path d="${star(pts.C[0] + 48, pts.C[1] - 30, 16)}${star(70, 90, 12)}${star(520, 520, 10)}" class="rs-fill"/>`;
    const black =
      `<circle cx="300" cy="300" r="${r}" stroke-width=".7" opacity=".55"/>` +
      Object.entries(pts).map(([k, p]) => {
        const dx = p[0] - 300, dy = p[1] - 300, l = Math.hypot(dx, dy);
        return label(p[0] + dx / l * 28, p[1] + dy / l * 28, k);
      }).join('') + label(284, 318, 'O', 24);
    return { pink, black, vb: '-40 0 680 600' };
  }

  function orbitDiagram() {
    let rays = '';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rays += `M${r1(470 + 15 * Math.cos(a))} ${r1(180 + 15 * Math.sin(a))}L${r1(470 + 26 * Math.cos(a))} ${r1(180 + 26 * Math.sin(a))}`; }
    const pink =
      `<path d="M20 300H620" stroke-width="2"/><path d="M70 300A250 250 0 0 1 570 300" stroke-width="1.8"/>` +
      `<path d="M320 300V30" stroke-dasharray="8 6" stroke-width="1.2"/><path d="M312 44L320 26L328 44Z" class="rs-fill"/>` +
      `<path d="M230 300A90 250 0 0 1 410 300" stroke-dasharray="4 5" stroke-width="1"/>` +
      `<ellipse cx="320" cy="210" rx="230" ry="62" transform="rotate(-14 320 210)" stroke-width="1.5"/>` +
      `<circle cx="470" cy="180" r="12" class="rs-fill"/><path d="${rays}" stroke-width="1.6"/>` +
      `<path d="M320 300L515 148" stroke-width="1.1"/><path d="M390 300A70 70 0 0 0 375 257" stroke-width="1.3"/>` +
      `<path d="${dot(130, 247, 6)}${dot(250, 155, 4)}${dot(560, 150, 5)}" class="rs-fill"/>` +
      `<path d="M182 262l14 -2l-8 12Z" class="rs-fill"/>` +
      `<path d="${star(560, 64, 13)}${star(96, 120, 9)}" class="rs-fill"/>`;
    const black = label(320, 14, 'Z', 24) + label(320, 318, 'O', 22) + label(36, 282, 'H', 22) + label(604, 282, 'R', 22) + label(410, 278, 'h', 22) +
      label(130, 226, 'a', 20) + label(250, 136, 'b', 20) + label(578, 170, 'c', 20) +
      `<text x="350" y="60" font-size="15" letter-spacing="2">ZENITH</text><text x="430" y="326" font-size="15" letter-spacing="2">HORIZON</text>`;
    return { pink, black, vb: '0 0 640 340' };
  }

  function pulleyDiagram() {
    let hatch = '';
    for (let x = 36; x < 228; x += 9) hatch += `M${x} 20l-10 -12`;
    let spokes = '';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; spokes += `M${r1(130 + 9 * Math.cos(a))} ${r1(110 + 9 * Math.sin(a))}L${r1(130 + 50 * Math.cos(a))} ${r1(110 + 50 * Math.sin(a))}`; }
    let wh = '';
    for (let y = 408; y < 470; y += 6) wh += `M${r1(50 - (y - 400) * .14)} ${y}H${r1(94 + (y - 400) * .14)}`;
    const pink =
      `<path d="M28 20H232" stroke-width="2.4"/><path d="${hatch}" stroke-width="1"/>` +
      `<path d="M108 20L130 110L152 20" stroke-width="1.8"/>` +
      `<circle cx="130" cy="110" r="58" stroke-width="2.4"/><circle cx="130" cy="110" r="50" stroke-width=".8"/>` +
      `<path d="${spokes}" stroke-width="1.4"/><circle cx="130" cy="110" r="8" class="rs-fill"/>` +
      `<path d="M72 110V392M188 110V300" stroke-width="1.6"/><circle cx="72" cy="397" r="5" stroke-width="1.4"/>` +
      `<path d="M50 402H94L104 470H40Z" stroke-width="1.8"/><path d="${wh}" stroke-width=".8"/>` +
      `<path d="M188 300V350M180 336L188 352L196 336" stroke-width="1.6"/>` +
      `<path d="M20 520H240" stroke-width="1.6"/><path d="M118 470V520" stroke-dasharray="5 4" stroke-width="1"/><path d="M110 470h16M110 520h16" stroke-width="1"/>` +
      `<path d="${star(218, 200, 12)}" class="rs-fill"/>`;
    const black = label(72, 436, 'W', 30) + label(206, 372, 'P', 24) + label(140, 498, 'h', 20) + label(160, 92, 'C', 20) + label(48, 112, 'A', 20) + label(212, 112, 'B', 20);
    return { pink, black, vb: '0 0 260 540' };
  }

  function riso({ lite, u }) {
    const R = rng(606);
    // hand-drawn cracks (random walks)
    let crack = '';
    for (let k = 0, n = lite ? 4 : 9; k < n; k++) {
      let x = R() * 1600, y = R() < .5 ? -5 : R() * 1000, a = Math.PI / 2 + (R() - .5) * 1.6;
      if (y > 0) { x = R() < .5 ? -5 : 1605; a = x < 0 ? (R() - .5) : Math.PI + (R() - .5); }
      crack += `M${r1(x)} ${r1(y)}`;
      for (let i = 0, m = 18 + R() * 26; i < m; i++) {
        a += (R() - .5) * .9; const l = 10 + R() * 18;
        x += Math.cos(a) * l; y += Math.sin(a) * l;
        crack += `L${r1(x)} ${r1(y)}`;
        if (R() < .08) { const bx = x + Math.cos(a + 1) * 40, by = y + Math.sin(a + 1) * 40; crack += `L${r1(bx)} ${r1(by)}M${r1(x)} ${r1(y)}`; }
      }
    }
    let stains = '';
    [[1270, 760, 90], [260, 820, 60], [1420, 190, 46]].forEach(([x, y, r]) => {
      stains += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" style="stroke:var(--paper-stain)" stroke-width="5"/><circle cx="${x + 4}" cy="${y - 3}" r="${r - 8}" fill="none" style="stroke:var(--paper-stain)" stroke-width="1.5"/>`;
    });
    const mustard = seed => `<feTurbulence type="fractalNoise" baseFrequency=".0032 .0042" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 0 0 0 ${seed}" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/>`;
    const defs =
      `<filter id="${u}mo" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".0022 .003" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 0 0 0 -1.2" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>` +
      `<filter id="${u}mr" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">${mustard(-4.72)}</filter>` +
      `<filter id="${u}mu" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">${mustard(-5.05)}</filter>` +
      `<filter id="${u}cr" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="turbulence" baseFrequency=".006 .009" numOctaves="3" seed="3" result="n"/>` +
      `<feColorMatrix in="n" values="0 0 0 0 .12 0 0 0 0 .1 0 0 0 0 .12 -16 0 0 0 1.1" result="d"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -16 0 0 0 1.1"/><feOffset dx="1.4" dy="1.2" result="l"/>` +
      `<feMerge><feMergeNode in="l"/><feMergeNode in="d"/></feMerge></filter>`;
    const paper = svg('rs-paper', '0 0 1600 1000',
      `<defs>${defs}</defs><rect width="1600" height="1000" ${fv('sky-top')}/>` +
      `<rect width="1600" height="1000" ${fv('paper-bg')} filter="url(#${u}mo)"/>` +
      `<rect width="1600" height="1000" ${fv('ground-3')} filter="url(#${u}mr)" opacity=".55"/>` +
      `<rect width="1600" height="1000" ${fv('ground-1')} filter="url(#${u}mu)" opacity=".92"/>` +
      `<rect width="1600" height="1000" fill="#000" filter="url(#${u}cr)" opacity=".38"/>` +
      `<path d="${crack}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" transform="translate(1.2 1.2)"/><path d="${crack}" fill="none" stroke="#2b2620" stroke-opacity=".5" stroke-width=".9"/>` +
      stains);

    const diag = (cls, d) =>
      `<div class="rs-diag ${cls}">` +
      svg('rs-pink', d.vb, `<g fill="none" ${sv('riso')}>${d.pink}</g>`, 'xMidYMid meet') +
      svg('rs-black', d.vb, `<g fill="none" stroke="#14141c" class="rs-k">${d.black}</g>`, 'xMidYMid meet') +
      `</div>`;
    const circ = circleDiagram(u);
    let out = paper + diag('rs-circle', circ) + diag('rs-orbit', orbitDiagram());
    if (!lite) out += diag('rs-pulley', pulleyDiagram());
    out += `<p class="rs-caption"><span class="rs-sc">Fig. 6.</span> — The way in which the observer is placed. Let O be the eye, A B the line of the horizon, and let the weight W be raised as the wheel C is turned.</p>`;
    if (!lite) out += `<p class="rs-head">OF THE HORIZON. <span>47</span></p>`;
    out += '<div class="rs-grain"></div>';
    return out;
  }

  /* ── PHANTOM ─────────────────────────────────────────── */

  // Builds the left half of a symmetric filigree (x ≤ 0) as filled path data.
  function filigree(kind) {
    const P = [];
    const pt = (x, y) => `${r1(x)} ${r1(y)}`;
    const bez = (a, b, c, d, n = 22) => {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, m = 1 - t;
        o.push([m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * d[0], m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * d[1]]);
      }
      return o;
    };
    const spiral = (cx, cy, ra, rb, a0, turns, n = 34) => {
      const o = [];
      for (let i = 1; i <= n; i++) { const t = i / n, a = a0 + t * turns * Math.PI * 2, rr = ra + (rb - ra) * t; o.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
      return o;
    };
    const taper = (pts, w0, w1, bulge = 0) => {
      const L = [], Rt = [], n = pts.length;
      for (let i = 0; i < n; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        let tx = b[0] - a[0], ty = b[1] - a[1];
        const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        const t = i / (n - 1), w = (w0 + (w1 - w0) * t + bulge * Math.sin(t * Math.PI)) / 2;
        L.push([p[0] - ty * w, p[1] + tx * w]); Rt.push([p[0] + ty * w, p[1] - tx * w]);
      }
      return 'M' + L.map(q => pt(q[0], q[1])).join('L') + 'L' + Rt.reverse().map(q => pt(q[0], q[1])).join('L') + 'Z';
    };
    const thorn = (x, y, ang, len, w, bend = .3) => {
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const c = [x + dx * len * .5 - dy * len * bend, y + dy * len * .5 + dx * len * bend];
      P.push(taper(bez([x, y], c, c, [x + dx * len, y + dy * len], 10), w, 0));
    };
    // sweep out from the spine and roll into a spiral; dir 1 = curls downward, -1 = upward
    const curl = (y, s, dir = 1) => {
      const sweep = bez([0, y], [-40 * s, y - 8 * s * dir], [-100 * s, y + 10 * s * dir], [-104 * s, y + 52 * s * dir]);
      const e = sweep[sweep.length - 1], cx = -76 * s, cy = y + 50 * s * dir;
      const sp = spiral(cx, cy, Math.hypot(e[0] - cx, e[1] - cy), 4 * s, Math.atan2(e[1] - cy, e[0] - cx), -1.1 * dir);
      P.push(taper(sweep.concat(sp), 13 * s, 1.4 * s));
      thorn(-62 * s, y + 2 * s * dir, -Math.PI / 2 * dir - .5, 32 * s, 8 * s, .25 * dir);
      thorn(-100 * s, y + 26 * s * dir, Math.PI + .2 * dir, 26 * s, 7 * s, -.3 * dir);
      P.push(taper(bez([0, y + 26 * s * dir], [-26 * s, y + 34 * s * dir], [-38 * s, y + 66 * s * dir], [-24 * s, y + 92 * s * dir], 14), 8 * s, 0));
    };
    const diamond = (y, s) => P.push(`M0 ${r1(y - 22 * s)}L${r1(-15 * s)} ${r1(y)}L0 ${r1(y + 22 * s)}ZM0 ${r1(y - 10 * s)}L0 ${r1(y + 10 * s)}L${r1(-6 * s)} ${r1(y)}Z`);
    const arch = (y, s) => {
      P.push(taper(bez([0, y], [-22 * s, y + 20 * s], [-58 * s, y + 50 * s], [-58 * s, y + 92 * s]).concat([[-58 * s, y + 170 * s]]), 7 * s, 7 * s));
      P.push(taper(bez([0, y + 30 * s], [-14 * s, y + 44 * s], [-38 * s, y + 66 * s], [-38 * s, y + 100 * s]).concat([[-38 * s, y + 158 * s]]), 3 * s, 3 * s));
      thorn(-58 * s, y + 120 * s, Math.PI + .5, 34 * s, 8 * s, -.3);
      thorn(-58 * s, y + 160 * s, Math.PI - .3, 26 * s, 7 * s, .3);
      // half of a ring on the axis
      const ring = [];
      for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 - i / 16 * Math.PI; ring.push([16 * s * Math.cos(a), y + 104 * s + 16 * s * Math.sin(a)]); }
      P.push(taper(ring, 5 * s, 5 * s));
    };
    const flame = (y, s) => {
      P.push(taper(bez([0, y], [-30 * s, y + 8 * s], [-86 * s, y + 60 * s], [-150 * s, y + 150 * s], 26), 22 * s, 0, 8 * s));
      P.push(taper(bez([0, y + 30 * s], [-24 * s, y + 40 * s], [-56 * s, y + 80 * s], [-90 * s, y + 150 * s], 20), 12 * s, 0));
    };
    const spike = (y0, y1, w) => P.push(`M0 ${y0}C${r1(-w * .2)} ${r1(y0 + (y1 - y0) * .4)} ${r1(-w * .7)} ${r1(y0 + (y1 - y0) * .7)} ${-w} ${y1}L0 ${r1(y1 - (y1 - y0) * .12)}Z`);
    const bead = (y, rr) => P.push(dot(0, y, rr));

    if (kind === 1) {
      P.push(`M-3 60H0V940H-3Z`);
      spike(4, 112, 28); thorn(-22, 92, -2.3, 40, 9, .2);
      diamond(134, 1); curl(176, 1, 1);
      arch(300, 1); diamond(404, .7);
      flame(486, 1); bead(560, 9);
      curl(690, 1.15, -1); diamond(724, 1.2);
      curl(770, .85, 1); flame(850, .62);
      spike(1000, 880, 26); bead(870, 6);
    } else {
      P.push(`M-2 90H0V910H-2Z`);
      spike(40, 130, 18); diamond(160, .7);
      arch(200, .8); curl(380, .8, 1);
      bead(470, 6); flame(500, .7);
      arch(610, .75); curl(790, .75, -1);
      diamond(850, .8); spike(960, 880, 18);
    }
    return P.join('');
  }

  function phantom({ lite }) {
    const half = filigree(1), side = filigree(2);
    const col = (cls, d) => svg(cls, '-170 0 340 1000', `<path d="${d}"/><path d="${d}" transform="scale(-1 1)"/>`, 'xMidYMid meet');
    let out = '<div class="ph-base"></div><div class="ph-glow"></div><div class="ph-streaks"></div>';
    out += col('ph-side ph-left', side) + col('ph-side ph-right', side);
    if (!lite) out += col('ph-col ph-bloom', half) + col('ph-col ph-ghost', half);
    out += col('ph-col ph-main', half);
    out += '<div class="ph-haze"></div><div class="ph-grain"></div>';
    return out;
  }

  /* ── Public API ─────────────────────────────────────── */

  const SCENES = {
    field: { html: field },
    wizard: { html: wizard, init: wizardInit },
    riso: { html: riso },
    phantom: { html: phantom },
  };

  function build(id, opts = {}) {
    const scene = SCENES[id] ? id : 'field';
    const o = { lite: !!opts.lite, still: !!opts.still, u: 'w' + (++uid) + '_' };
    const el = document.createElement('div');
    el.className = `wp wp-${scene}` + (o.lite ? ' wp-lite' : '') + (o.still ? ' wp-still' : '');
    el.dataset.id = scene;
    if (opts.scoped) el.dataset.theme = scene;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = SCENES[scene].html(o);
    if (!o.still && SCENES[scene].init) SCENES[scene].init(el);
    return el;
  }

  let current = null, tickT = null;
  function startTick() {
    clearInterval(tickT); tickT = null;
    if (!current || !current._tick || OS.reduceMotion()) return;
    tickT = setInterval(() => { if (!document.hidden && current && current._tick) current._tick(); }, 170);
  }

  function render() {
    const host = document.getElementById('wallpaper');
    if (!host) return;
    const id = SCENES[OS.settings.get('theme')] ? OS.settings.get('theme') : 'field';
    if (current && current.dataset.id === id) return;
    const next = build(id);
    if (document.hidden) next.classList.add('wp-paused');
    const prev = current;
    current = next;
    if (prev) {
      next.classList.add('wp-enter');
      host.appendChild(next);
      void next.offsetWidth;
      requestAnimationFrame(() => next.classList.remove('wp-enter'));
      setTimeout(() => next.classList.remove('wp-enter'), 60);     // rAF stalls in background tabs
      setTimeout(() => prev.remove(), 1000);
    } else {
      host.appendChild(next);
    }
    startTick();
  }

  function thumb(id) {
    const t = document.createElement('div');
    t.className = 'wp-thumb';
    const scene = SCENES[id] ? id : 'field';
    t.dataset.wallpaper = scene;
    t.dataset.theme = scene;
    t.appendChild(build(scene, { lite: true, still: true, scoped: true }));
    return t;
  }

  document.addEventListener('visibilitychange', () => {
    document.querySelectorAll('.wp').forEach(w => w.classList.toggle('wp-paused', document.hidden));
  });
  try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', startTick); } catch {}
  OS.on('settings:theme', render);

  OS.wallpaper = { list, render, build, thumb };
  render();
})();
