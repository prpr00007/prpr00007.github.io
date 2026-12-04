/*
 * Icons: original "dreamcore" SVG set, registered as OS.icons[name] = uid => '<svg…>'.
 * Two families that share one ink + one riso pink:
 *   • mirror-chrome objects — sky-over-grass reflections, sharp highlights, dark rims
 *   • engraving / riso line art — thin hatching, a hot-pink overprint offset ~1.5px
 *     (misregistration), ★ and lettered-point accents
 * Every gradient / pattern / clip id is suffixed with uid so copies never clash.
 * Colours that should follow the theme use CSS vars (with fallbacks).
 */
(() => {
  const OS = window.OS;
  if (!OS) return;

  /* ── palette ─────────────────────────────────────────── */

  const INK = '#1b1d2b';
  const RISO = 'var(--riso, #ff3b5c)';
  const PAPER = '#f1ead6';
  const v = (name, fb) => `var(--${name}, ${fb})`;
  const SKY_T = v('sky-top', '#0b3bd6'), SKY_M = v('sky-mid', '#2a62ea'), SKY_H = v('sky-haze', '#b9cdf2');
  const GR_1 = v('ground-1', '#4f9a2c'), GR_2 = v('ground-2', '#8cc653'), GR_3 = v('ground-3', '#2f6a1c');
  const BG1 = v('beige-1', '#ece4cf'), BG2 = v('beige-2', '#cfc4a6'), BG3 = v('beige-3', '#9d9378');
  const TERM = v('term-bg', '#1530c8'), TERM_FG = v('term-fg', '#f3f6ff'), TERM_HI = v('term-hi', '#7dfcff');

  /* ── tiny SVG builders ───────────────────────────────── */

  const n = x => +x.toFixed(2);
  const stop = ([o, c, op]) => c.startsWith('var(')
    ? `<stop offset="${o}" style="stop-color:${c}${op != null ? ';stop-opacity:' + op : ''}"/>`
    : `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`;
  const lin = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
    `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(stop).join('')}</linearGradient>`;
  const rad = (id, stops, cx = .5, cy = .5, r = .5, fx = cx, fy = cy) =>
    `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}">${stops.map(stop).join('')}</radialGradient>`;
  // parallel-line hatching; colour may be a var()
  const hatch = (id, color, angle = 45, gap = 2.4, w = .7) =>
    `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">` +
    `<path d="M0 0V${gap}" style="stroke:${color}" stroke-width="${w}"/></pattern>`;
  // shared defs every icon gets: ink hatch (hk), riso hatch (hr), cross-mesh (hx), chrome bar (cm)
  const common = u =>
    hatch('hk' + u, INK, 45, 2.2, .6) + hatch('hr' + u, RISO, -40, 2.4, .9) +
    hatch('hx' + u, INK, -45, 2.2, .6) +
    lin('cm' + u, [[0, '#ffffff'], [.12, SKY_H], [.42, SKY_T], [.5, '#ffffff'], [.56, GR_3], [.82, GR_1], [1, '#e9f1ff']]) +
    lin('bg' + u, [[0, BG1], [1, BG2]]);

  // isolation keeps the riso multiply inside the icon, whatever it sits on
  const svg = (u, body, defs = '') =>
    `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" style="isolation:isolate">` +
    `<defs>${common(u)}${defs}</defs>${body}</svg>`;

  // riso overprint: pink layer, slightly off-register, multiplied onto the drawing
  // (solid = normal blending, for key marks that must survive a pale theme riso like wizard's)
  const riso = (body, dx = 1.5, dy = 1, op = .9, solid = false) =>
    `<g transform="translate(${dx} ${dy})"${solid ? '' : ' style="mix-blend-mode:multiply"'} opacity="${op}">${body}</g>`;

  const starPath = (cx, cy, R, r = R * .42) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R;
      d += (i ? 'L' : 'M') + n(cx + q * Math.cos(a)) + ' ' + n(cy + q * Math.sin(a));
    }
    return d + 'Z';
  };
  const star = (cx, cy, R, fill = RISO) => `<path d="${starPath(cx, cy, R)}" style="fill:${fill}"/>`;
  // lettered construction point: dot + tiny serif letter
  const pt = (x, y, ch, dx = 1.6, dy = -1.4) =>
    `<circle cx="${x}" cy="${y}" r=".9" style="fill:${RISO}"/>` +
    `<text x="${n(x + dx)}" y="${n(y + dy)}" font-family="IM Fell English, Georgia, serif" font-size="5.2" font-style="italic" style="fill:${RISO}">${ch}</text>`;

  // Mirror-chrome sphere reflecting sky over grass (fisheye horizon, tiny towers, sharp highlight)
  function sphere(u, k, cx, cy, r, { rim = 1.3, city = true, fixed = false } = {}) {
    const id = k + u, hy = cy + r * .18;
    // fixed = always cobalt sky over green grass (the logo stays the same in every theme)
    const [ST, SM, SH, G1, G2, G3] = fixed
      ? ['#0b3bd6', '#2a62ea', '#b9cdf2', '#4f9a2c', '#8cc653', '#2f6a1c']
      : [SKY_T, SKY_M, SKY_H, GR_1, GR_2, GR_3];
    const defs =
      `<clipPath id="c${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
      lin('s' + id, [[0, ST], [.62, SM], [1, SH]]) +
      lin('g' + id, [[0, G2], [.45, G1], [1, G3]]) +
      rad('e' + id, [[0, '#fff', 0], [.66, '#fff', 0], [.9, '#06103a', .32], [1, '#020617', .8]], .5, .5, .5, .42, .4);
    let towers = '';
    if (city) {
      const tw = [[-.34, .16], [-.26, .26], [-.19, .12], [.14, .2], [.22, .3], [.3, .14]];
      towers = `<g fill="#e7efff" opacity=".7">` + tw.map(([x, h]) =>
        `<rect x="${n(cx + x * r)}" y="${n(hy - h * r)}" width="${n(r * .065)}" height="${n(h * r + 1)}"/>`).join('') + `</g>`;
    }
    const body =
      `<g clip-path="url(#c${id})">` +
      `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="url(#s${id})"/>` + towers +
      `<path d="M${cx - r} ${n(hy + r * .14)}Q${cx} ${n(hy - r * .2)} ${cx + r} ${n(hy + r * .14)}V${cy + r}H${cx - r}Z" fill="url(#g${id})"/>` +
      `<path d="M${n(cx - r * .2)} ${n(hy + r * .05)}Q${n(cx + r * .35)} ${n(hy - r * .2)} ${cx + r} ${n(hy + r * .3)}V${cy + r}H${n(cx - r * .2)}Z" style="fill:${G3}" opacity=".45"/>` +
      `<path d="M${cx - r} ${n(hy + r * .14)}Q${cx} ${n(hy - r * .2)} ${cx + r} ${n(hy + r * .14)}" fill="none" stroke="#fff" stroke-width="${n(r * .05)}" opacity=".85"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#e${id})"/>` +
      `<path d="M${n(cx + r * .2)} ${n(cy + r * .86)}A${r * .9} ${r * .9} 0 0 0 ${n(cx + r * .86)} ${n(cy + r * .24)}" fill="none" stroke="#fff" stroke-width="${n(r * .06)}" opacity=".6" stroke-linecap="round"/>` +
      `</g>` +
      `<ellipse cx="${n(cx - r * .38)}" cy="${n(cy - r * .48)}" rx="${n(r * .3)}" ry="${n(r * .15)}" transform="rotate(-32 ${n(cx - r * .38)} ${n(cy - r * .48)})" fill="#fff" opacity=".9"/>` +
      `<circle cx="${n(cx - r * .02)}" cy="${n(cy - r * .66)}" r="${n(r * .05)}" fill="#fff"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="${rim}"/>`;
    return { defs, body };
  }

  const icons = {};

  /* Logo: chrome sphere with an etched "P" (bold enough for 16px) */
  const P = 'M24 15h11.5a10.5 10.5 0 0 1 0 21H32v12h-8zM32 22v7h3.2a3.5 3.5 0 0 0 0-7z';
  icons.logo = u => {
    const s = sphere(u, 'a', 32, 32, 28, { rim: 1.8, city: false, fixed: true });
    return svg(u, s.body +
      `<path d="${P}" fill-rule="evenodd" fill="${INK}" transform="translate(-1.2 -1.2)" opacity=".9"/>` +
      `<path d="${P}" fill-rule="evenodd" fill="#f6f9ff" stroke="${INK}" stroke-width="1.1"/>` +
      `<path d="M25.5 16.5h2v30h-2z" fill="#9fb6d9" opacity=".7"/>`, s.defs);
  };

  /* Sphere: a plain floating mirror ball */
  icons.sphere = u => {
    const s = sphere(u, 'a', 32, 29, 24);
    return svg(u, `<ellipse cx="32" cy="59" rx="16" ry="2.6" fill="${INK}" opacity=".22"/>` + s.body, s.defs);
  };

  /* Folder: manila paper, sheet peeking out, riso hatching + tiny ★ */
  icons.folder = u => svg(u,
    `<path d="M6 13h17l4 5h31v36H6z" style="fill:${BG2}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M11 31V11h30l5 5v15z" fill="${PAPER}" stroke="${INK}" stroke-width="1"/>` +
    `<path d="M15 16h20M15 19.5h25M15 23h17" stroke="${INK}" stroke-width=".9" opacity=".55"/>` +
    `<path d="M4 25h56l-3 30H7z" fill="url(#bg${u})" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M46 26l-2.6 28.4H56.6l2.2-28.4z" fill="url(#hk${u})" opacity=".45"/>` +
    `<path d="M8 29.5h48" stroke="${INK}" stroke-width=".7" stroke-dasharray="1.6 1.4" opacity=".6"/>` +
    riso(`<path d="M7 41h50.6l-1.1 12.6H8.2z" fill="url(#hr${u})"/>` + star(49, 35, 4.6)) +
    `<rect x="12" y="34" width="16" height="6" fill="none" stroke="${INK}" stroke-width=".8"/>` +
    `<path d="M14 37h10" stroke="${INK}" stroke-width=".8"/>`);

  /* Document: old serif text lines + a riso geometry stamp */
  icons.document = u => svg(u,
    `<path d="M11 5h30l12 12v42H11z" fill="${PAPER}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M41 5v12h12" fill="${BG2}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<rect x="16" y="11" width="6" height="7" fill="${INK}" opacity=".85"/>` +
    `<g stroke="${INK}" stroke-width="1.15" opacity=".7">` +
    `<path d="M24 12.5h13M24 16.5h11M16 22h31M16 26h28M16 30h31M16 34h18M16 38h17M16 42h16M16 46h18M16 50h29M16 54h22"/></g>` +
    riso(`<circle cx="42" cy="42" r="8" fill="none" style="stroke:${RISO}" stroke-width="1.1" stroke-dasharray="2 1.4"/>` +
      `<path d="M35 46L42 34L49 46Z" fill="url(#hr${u})" style="stroke:${RISO}" stroke-width="1"/>` +
      `<path d="M30 42h24" style="stroke:${RISO}" stroke-width=".7" stroke-dasharray="1 1.2"/>` +
      pt(42, 34, 'A', 1.6, -1) + pt(35, 46, 'B', -4.4, 3.6) + star(50, 26, 2.6), 1.4, 1, .95));

  /* User: engraved profile bust inside a chrome oval frame */
  const HEAD = 'M23 51c.6-4.4-1.4-7.6-1.8-12.6-.6-8.6 3.8-17.2 11.6-17.6 6-.3 9.6 3.4 10.2 8.2l2.6 5-2.2.6.4 3-1 1 .4 2.4c-.4 2-3.4 2.2-5.8 2l-.4 4.4c3.6 1 6.8 2.6 8 3.6z';
  icons.user = u => svg(u,
    `<ellipse cx="32" cy="32" rx="25" ry="29" fill="url(#cm${u})" stroke="${INK}" stroke-width="1.3"/>` +
    `<ellipse cx="32" cy="32" rx="25" ry="29" fill="none" stroke="#fff" stroke-width=".8" opacity=".6" transform="translate(0 .2) scale(.98) translate(.65 .5)"/>` +
    `<ellipse cx="32" cy="32" rx="19.5" ry="23.5" fill="${PAPER}" stroke="${INK}" stroke-width="1.1"/>` +
    `<clipPath id="uc${u}"><ellipse cx="32" cy="32" rx="19.5" ry="23.5"/></clipPath>` +
    `<g clip-path="url(#uc${u})">` +
    riso(`<path d="${HEAD}" style="fill:${RISO}"/>`, 1.8, 1.2, .6) +
    `<path d="${HEAD}" fill="url(#hk${u})" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M21.4 36c-.8-8 3-14.6 11-15 5-.2 8.4 2.2 9.6 5.6-3.4-1.2-6.8-.6-9 1.6-1.6-1.6-4-1.8-5.2 0-1.4 2-1 5-2.8 6.6z" fill="${INK}"/>` +
    `<path d="M39.4 31.6h2.2" stroke="${INK}" stroke-width="1"/>` +
    `<path d="M13 22h7M13 25h5" stroke="${INK}" stroke-width=".6" opacity=".5"/></g>` +
    riso(star(49, 13, 3.6), 1, .6));

  /* Code: beige mini CRT, royal-blue screen with </> */
  icons.code = u => svg(u,
    `<path d="M22 47h20l3.5 8h-27z" style="fill:${BG2}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<rect x="7" y="7" width="50" height="41" rx="2.5" fill="url(#bg${u})" stroke="${INK}" stroke-width="1.3"/>` +
    `<rect x="11.5" y="11" width="41" height="28" rx="1.5" style="fill:${BG3}"/>` +
    `<rect x="14" y="13.5" width="36" height="23" rx="2" style="fill:${TERM}" stroke="${INK}" stroke-width=".9"/>` +
    `<path d="M15 16.5h34M15 19.5h34M15 22.5h34M15 25.5h34M15 28.5h34M15 31.5h34M15 34.5h34" stroke="#fff" stroke-width=".4" opacity=".14"/>` +
    `<g fill="none" style="stroke:${TERM_FG}" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter">` +
    `<path d="M24.5 20l-5.5 5 5.5 5M39.5 20l5.5 5-5.5 5M34.4 18.4l-4.8 13.2"/></g>` +
    `<path d="M15.5 15.5l9-1.6-9 8z" fill="#fff" opacity=".18"/>` +
    `<rect x="34" y="42" width="15" height="2" fill="${INK}" opacity=".7"/>` +
    `<rect x="13" y="41.6" width="3" height="3" style="fill:${RISO}"/>` +
    `<path d="M50.5 9v36" stroke="url(#hk${u})" stroke-width="5" opacity=".5"/>`);

  /* Terminal: royal-blue box, white text lines, hard offset shadow */
  icons.terminal = u => svg(u,
    `<g shape-rendering="crispEdges">` +
    `<rect x="9" y="12" width="51" height="44" fill="${INK}" opacity=".4"/>` +
    `<rect x="5" y="8" width="51" height="44" style="fill:${TERM};stroke:${TERM_FG}" stroke-width="1.2"/>` +
    `<path d="M5 15h51" style="stroke:${TERM_FG}" stroke-width="1"/>` +
    `<g fill="none" style="stroke:${TERM_FG}" stroke-width=".9"><rect x="40" y="10" width="3.4" height="3.4"/><rect x="45" y="10" width="3.4" height="3.4"/><rect x="50" y="10" width="3.4" height="3.4"/></g>` +
    `<rect x="8" y="11" width="16" height="1.4" style="fill:${TERM_FG}" opacity=".8"/>` +
    `<g style="fill:${TERM_FG}"><rect x="9" y="20" width="3" height="2"/><rect x="14" y="20" width="22" height="2"/>` +
    `<rect x="9" y="26" width="34" height="2" opacity=".7"/><rect x="9" y="31" width="28" height="2" opacity=".7"/>` +
    `<rect x="9" y="36" width="38" height="2" opacity=".7"/><rect x="9" y="43" width="3" height="2"/></g>` +
    `<rect x="14" y="41" width="4" height="6" style="fill:${TERM_HI}"/>` +
    `<path d="M44 20h8v8h-8z" fill="none" style="stroke:${TERM_FG}" stroke-width=".8" stroke-dasharray="1 1"/></g>`);

  /* Link: two interlocked chrome rings + dashed construction line */
  const RING = 'M-13-7h26a7 7 0 0 1 0 14h-26a7 7 0 0 1 0-14z';
  const ring = (u, x, y, part = '') =>
    `<g transform="translate(${x} ${y}) rotate(-45)"${part}>` +
    `<path d="${RING}" fill="none" stroke="${INK}" stroke-width="7.6"/>` +
    `<path d="${RING}" fill="none" stroke="url(#cm${u})" stroke-width="5"/>` +
    `<path d="M-12-5.6h24" stroke="#fff" stroke-width="1" opacity=".8"/></g>`;
  icons.link = u => svg(u,
    riso(`<path d="M6 58L58 6" style="stroke:${RISO}" stroke-width=".9" stroke-dasharray="2 1.6"/>` + pt(10, 54, 'a', 1.6, 4) + star(53, 11, 3.6), 1.2, .8) +
    ring(u, 23, 41) + ring(u, 41, 23) +
    `<clipPath id="lk${u}"><rect x="27" y="29" width="10" height="10" transform="rotate(45 32 34)"/></clipPath>` +
    ring(u, 23, 41, ` clip-path="url(#lk${u})"`));

  /* Mail: paper envelope with a riso wax seal ★ */
  const blob = (cx, cy, r, k = 9, w = .12) => {
    let d = '';
    for (let i = 0; i <= 36; i++) {
      const a = i / 36 * Math.PI * 2, q = r * (1 + w * Math.sin(a * k) * .5 + w * .3 * Math.cos(a * 5));
      d += (i ? 'L' : 'M') + n(cx + q * Math.cos(a)) + ' ' + n(cy + q * Math.sin(a));
    }
    return d + 'Z';
  };
  icons.mail = u => svg(u,
    `<rect x="5" y="14" width="54" height="37" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>` +
    `<path d="M5 51l20-17M59 51L39 34" stroke="${INK}" stroke-width="1" fill="none"/>` +
    `<path d="M6 51L26 34.5h12L58 51z" fill="url(#hk${u})" opacity=".4"/>` +
    `<path d="M5 14l27 22 27-22" style="fill:${BG1}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M10 14l22 18 22-18" fill="url(#hx${u})" opacity=".3"/>` +
    riso(`<path d="${blob(32, 35, 8.4)}" style="fill:${RISO}" stroke="${INK}" stroke-width=".8"/>`, 1.4, 1, 1, true) +
    `<path d="${starPath(33.4, 36, 4.8)}" fill="none" stroke="${PAPER}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<circle cx="33.4" cy="36" r="7" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="1 1.2" opacity=".55"/>`);

  /* Music: chrome sphere with a riso eighth-note overprinted */
  const NOTE = 'M27 17l15-3v4.4L31 20.6V40.5a5.6 4.4 0 1 1-4-4.2z';
  icons.music = u => {
    const s = sphere(u, 'a', 32, 32, 27);
    return svg(u, s.body +
      riso(`<path d="${NOTE}" style="fill:${RISO}" transform="translate(1 2)"/>`, 1.8, 1.2, 1, true) +
      `<path d="${NOTE}" fill="none" stroke="${INK}" stroke-width="1.1" transform="translate(1 2)" stroke-linejoin="round"/>` +
      `<path d="M44 13l1.6 3M47.4 16.6l-3 .6" stroke="#fff" stroke-width="1"/>`, s.defs);
  };

  /* Game: pixel-block joystick in front of a little brick wall */
  icons.game = u => {
    const px = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:${f}"/>`;
    let bricks = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      const x = 4 + c * 11 + (r % 2 ? -5.5 : 0);
      if (x < 4 || x > 50) continue;
      bricks += px(x, 6 + r * 6, 10, 5, r % 2 ? TERM : RISO);
    }
    return svg(u, `<g shape-rendering="crispEdges">` +
      `<g opacity=".85">${bricks}</g>` +
      `<rect x="4" y="6" width="56" height="23" fill="none" stroke="${INK}" stroke-width="1"/>` +
      px(10, 44, 44, 12, INK) + `<rect x="11" y="45" width="42" height="9" fill="url(#bg${u})"/>` +
      px(11, 52, 42, 2, BG3) +
      px(30, 24, 4, 22, INK) + px(31, 24, 1, 20, '#fff') +
      px(26, 14, 12, 12, INK) + px(24, 16, 16, 8, INK) +
      px(27, 15, 10, 10, RISO) + px(25, 17, 14, 6, RISO) +
      px(28, 17, 3, 3, '#fff') +
      px(42, 47, 5, 4, RISO) + px(47.5, 47, 4, 4, TERM) +
      `<rect x="42" y="47" width="5" height="4" fill="none" stroke="${INK}" stroke-width=".8"/>` +
      `<rect x="47.5" y="47" width="4" height="4" fill="none" stroke="${INK}" stroke-width=".8"/>` +
      px(14, 48, 10, 1.4, INK) + `</g>`);
  };

  /* Settings: engraved gear with dashed construction circles */
  const gear = (cx, cy, R, r, teeth = 8) => {
    let d = '';
    const step = Math.PI * 2 / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step - Math.PI / 2;
      const pts = [[a - step * .5, r], [a - step * .22, r], [a - step * .16, R], [a + step * .16, R], [a + step * .22, r]];
      pts.forEach(([t, q], j) => { d += (i + j ? 'L' : 'M') + n(cx + q * Math.cos(t)) + ' ' + n(cy + q * Math.sin(t)); });
    }
    return d + 'Z';
  };
  icons.settings = u => {
    const G = gear(32, 32, 21, 16);
    return svg(u,
      riso(`<circle cx="32" cy="32" r="27" fill="none" style="stroke:${RISO}" stroke-width=".9" stroke-dasharray="2 1.6"/>` +
        `<path d="M3 32h58M32 3v58" style="stroke:${RISO}" stroke-width=".7" stroke-dasharray="1 1.4"/>` +
        pt(51.1, 12.9, 'A', 1.2, -.6) + pt(12.9, 51.1, 'B', -4.6, 3), 1, .8, .9) +
      `<path d="${G}" fill="${PAPER}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<path d="${G}" fill="url(#hk${u})" opacity=".55"/>` +
      riso(`<path d="M32 16a16 16 0 0 1 16 16h-7a9 9 0 0 0-9-9z" style="fill:${RISO}"/>`, 1.4, 1, .75) +
      `<circle cx="32" cy="32" r="9" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/>` +
      `<circle cx="32" cy="32" r="4.2" fill="url(#cm${u})" stroke="${INK}" stroke-width="1.1"/>` +
      `<circle cx="32" cy="32" r="12.6" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="1.4 1.2"/>`);
  };

  /* iPod: little beige-white player with a click wheel */
  icons.ipod = u => svg(u,
    `<rect x="17.5" y="5.5" width="32" height="54" rx="5" fill="url(#cm${u})" stroke="${INK}" stroke-width="1"/>` +
    `<rect x="15" y="5" width="32" height="54" rx="5" style="fill:${BG1}" stroke="${INK}" stroke-width="1.3"/>` +
    `<rect x="16.6" y="6.6" width="28.8" height="50.8" rx="3.8" fill="#fbf9f2" opacity=".6"/>` +
    `<rect x="19.5" y="10" width="23" height="17" fill="#bcd0e4" stroke="${INK}" stroke-width="1"/>` +
    `<path d="M22 14h12M22 17.5h16M22 21h10" stroke="${INK}" stroke-width="1" opacity=".7"/>` +
    `<rect x="22" y="23.4" width="18" height="1.6" fill="none" stroke="${INK}" stroke-width=".5"/>` +
    `<rect x="22" y="23.4" width="10" height="1.6" style="fill:${RISO}"/>` +
    `<circle cx="31" cy="43" r="11" style="fill:${BG2}" stroke="${INK}" stroke-width="1.1"/>` +
    `<circle cx="31" cy="43" r="11" fill="url(#hk${u})" opacity=".22"/>` +
    `<circle cx="31" cy="43" r="4.2" fill="#fbf9f2" stroke="${INK}" stroke-width="1"/>` +
    `<g fill="${INK}" opacity=".75"><rect x="28.5" y="33.6" width="5" height="1.2"/>` +
    `<path d="M29.6 50.2v2.6l2.2-1.3zM32.4 50.2h.6v2.6h-.6z"/><path d="M38.6 42v2l1.4-1zM40 42v2l1.4-1zM23.4 42v2L22 43zM22 42v2l-1.4-1z"/></g>`, '');

  /* Trash: wire-mesh bin with engraving hatching */
  const BIN = 'M14 19h36l-4 37H18z';
  const binBody = u =>
    `<clipPath id="bc${u}"><path d="${BIN}"/></clipPath>` +
    `<path d="${BIN}" style="fill:${BG1}" opacity=".55"/>` +
    `<g clip-path="url(#bc${u})"><rect x="10" y="15" width="44" height="45" fill="url(#hk${u})"/><rect x="10" y="15" width="44" height="45" fill="url(#hx${u})"/>` +
    riso(`<path d="M40 19h12l-5 38h-9z" fill="url(#hr${u})"/>`, 1.4, .8, .9) + `</g>` +
    `<path d="${BIN}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M17 37.5h30" stroke="url(#cm${u})" stroke-width="2.2"/><path d="M17 37.5h30" stroke="${INK}" stroke-width=".5" transform="translate(0 1.4)"/>` +
    `<rect x="16" y="53" width="32" height="3.4" fill="url(#cm${u})" stroke="${INK}" stroke-width="1"/>`;
  const binRim = u => `<rect x="11" y="15" width="42" height="5" fill="url(#cm${u})" stroke="${INK}" stroke-width="1.2"/>`;
  icons.trash = u => svg(u, binBody(u) + binRim(u) + riso(star(52, 9, 3), 1, .6));

  /* Trash (full): crumpled paper balls above the rim */
  const crumple = (cx, cy, r, rot) => {
    let d = '';
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + rot, q = r * (i % 2 ? .82 : 1.04);
      d += (i ? 'L' : 'M') + n(cx + q * Math.cos(a)) + ' ' + n(cy + q * Math.sin(a));
    }
    return `<path d="${d}Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` +
      `<path d="M${n(cx - r * .6)} ${n(cy - r * .2)}L${n(cx)} ${n(cy + r * .15)}L${n(cx + r * .45)} ${n(cy - r * .5)}M${n(cx)} ${n(cy + r * .15)}L${n(cx + r * .1)} ${n(cy + r * .75)}M${n(cx - r * .3)} ${n(cy + r * .55)}L${n(cx)} ${n(cy + r * .15)}L${n(cx + r * .7)} ${n(cy + r * .25)}" fill="none" stroke="${INK}" stroke-width=".7" opacity=".7"/>`;
  };
  icons['trash-full'] = u => svg(u,
    binBody(u) + crumple(24, 14, 7, .3) + crumple(39, 11, 8, 1.1) +
    riso(`<path d="M33 4l14 2-3 9-12-1z" fill="url(#hr${u})"/>`, 1.2, .8, .8) + crumple(31, 17, 5.6, 2) +
    binRim(u));

  /* Image: taped photo of the dreamcore field — sky, hills, a floating sphere */
  icons.image = u => {
    const s = sphere(u, 'b', 42, 22, 5.5, { rim: .8, city: false });
    return svg(u,
      `<rect x="9" y="12" width="50" height="42" fill="${INK}" opacity=".3"/>` +
      `<rect x="6" y="9" width="50" height="42" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/>` +
      `<clipPath id="pc${u}"><rect x="10" y="13" width="42" height="28"/></clipPath>` +
      `<g clip-path="url(#pc${u})">` +
      `<rect x="10" y="13" width="42" height="28" fill="url(#ps${u})"/>` +
      `<g fill="#e9f0ff" opacity=".65"><rect x="16" y="27" width="1.6" height="6"/><rect x="18.4" y="25" width="1.6" height="8"/><rect x="21" y="28" width="1.4" height="5"/></g>` +
      `<path d="M10 34q9-6 18-1t24-3v11H10z" style="fill:${GR_2}"/>` +
      `<path d="M24 41q8-9 28-6v6z" style="fill:${GR_1}"/>` +
      `<path d="M10 41q6-4 14-2v2z" style="fill:${GR_3}"/>` +
      `<g fill="#fff"><circle cx="14" cy="38" r=".6"/><circle cx="20" cy="37" r=".5"/><circle cx="33" cy="38.5" r=".6"/><circle cx="44" cy="37.5" r=".5"/></g>` +
      `</g>` + s.body +
      `<rect x="10" y="13" width="42" height="28" fill="none" stroke="${INK}" stroke-width=".9"/>` +
      `<path d="M12 46h22M12 48.6h14" stroke="${INK}" stroke-width=".8" opacity=".6"/>` +
      riso(star(48, 46, 3)) +
      `<rect x="1" y="7" width="15" height="5.5" transform="rotate(-28 8 10)" style="fill:${BG2}" opacity=".85"/>`,
      s.defs + lin('ps' + u, [[0, SKY_T], [.7, SKY_M], [1, SKY_H]]));
  };

  /* Globe: engraved meridians, riso continents, chrome stand */
  icons.globe = u => svg(u,
    `<path d="M12.5 41a22 22 0 0 0 38 0" fill="none" stroke="${INK}" stroke-width="4.6"/>` +
    `<path d="M12.5 41a22 22 0 0 0 38 0" fill="none" stroke="url(#cm${u})" stroke-width="2.6"/>` +
    `<path d="M26 58h12l-2-6h-8z" fill="url(#cm${u})" stroke="${INK}" stroke-width="1.1"/>` +
    `<circle cx="31.5" cy="29" r="20" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>` +
    `<clipPath id="gc${u}"><circle cx="31.5" cy="29" r="20"/></clipPath>` +
    `<g clip-path="url(#gc${u})">` +
    riso(`<g style="fill:${RISO}"><path d="M17 16c5-4 11-3 13 1s-2 7-5 8-2 5-6 6-7-2-6-7 1-5 4-8z"/><path d="M35 28c4-2 9-1 11 3s0 8-3 9-4 7-8 6-3-4-2-7-3-7 2-11z"/><path d="M38 12c4-1 8 1 9 4-3 1-6 1-9-1z"/></g>`, 1.5, 1, .85) +
    `<path d="M40 9a20 20 0 0 1 0 40a26 26 0 0 0 0-40z" fill="url(#hk${u})"/>` +
    `<g fill="none" stroke="${INK}" stroke-width=".7" opacity=".75"><ellipse cx="31.5" cy="29" rx="8" ry="20"/><ellipse cx="31.5" cy="29" rx="15" ry="20"/><path d="M11.5 29h40M13.5 19h36M13.5 39h36"/></g></g>` +
    pt(31.5, 9, 'N', 1.4, -.6));

  /* Briefcase: engraved case, chrome handle + clasps, riso band */
  icons.briefcase = u => svg(u,
    `<path d="M24 18v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" fill="none" stroke="${INK}" stroke-width="4.4"/>` +
    `<path d="M24 18v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" fill="none" stroke="url(#cm${u})" stroke-width="2.4"/>` +
    `<rect x="6" y="17" width="52" height="37" style="fill:${BG2}" stroke="${INK}" stroke-width="1.3"/>` +
    `<rect x="6" y="36" width="52" height="18" fill="url(#hk${u})" opacity=".5"/>` +
    riso(`<rect x="6" y="28" width="52" height="5" fill="url(#hr${u})"/>` + star(48, 45, 3.4), 1.4, 1) +
    `<path d="M6 31h52" stroke="${INK}" stroke-width="1"/>` +
    `<rect x="9" y="20" width="46" height="31" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="1.6 1.2"/>` +
    `<rect x="14" y="27" width="6" height="7" fill="url(#cm${u})" stroke="${INK}" stroke-width="1"/>` +
    `<rect x="44" y="27" width="6" height="7" fill="url(#cm${u})" stroke="${INK}" stroke-width="1"/>`);

  /* Star: chrome star with an off-register riso outline */
  const STAR = starPath(32, 33, 27, 11.5);
  icons.star = u => svg(u,
    riso(`<path d="${STAR}" style="fill:${RISO}"/>`, 2.4, 1.8, .9) +
    `<path d="${STAR}" fill="url(#cm${u})" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M32 9.5l-3.6 13.2" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>` +
    `<circle cx="26" cy="27" r="1.4" fill="#fff"/>`);

  /* Help: engraved serif "?" inside a dashed construction circle */
  const Q = 'M23 22.5a9 9 0 1 1 13.2 8c-3 1.8-4.4 3.4-4.4 7.4v2';
  icons.help = u => svg(u,
    `<circle cx="32" cy="32" r="25" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>` +
    `<circle cx="32" cy="32" r="25" fill="url(#hk${u})" opacity=".2"/>` +
    riso(`<circle cx="32" cy="32" r="20" fill="none" style="stroke:${RISO}" stroke-width=".9" stroke-dasharray="2 1.5"/>` +
      `<path d="${Q}" fill="none" style="stroke:${RISO}" stroke-width="6" stroke-linecap="round"/><circle cx="31.8" cy="48" r="3.4" style="fill:${RISO}"/>`, 1.8, 1.2, .85) +
    `<path d="${Q}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<circle cx="31.8" cy="48" r="2.8" fill="${INK}"/>` +
    pt(52, 15, 'Q', 1.2, -.4) + riso(star(12, 13, 3), 1, .6));

  /* Eye: engraved almond eye with radial iris hatching */
  icons.eye = u => {
    let rays = '';
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2;
      rays += `M${n(32 + 4.8 * Math.cos(a))} ${n(32 + 4.8 * Math.sin(a))}L${n(32 + 10 * Math.cos(a))} ${n(32 + 10 * Math.sin(a))}`;
    }
    const ALM = 'M5 32C15 17 49 17 59 32 49 47 15 47 5 32z';
    return svg(u,
      `<g stroke="${INK}" stroke-width="1" stroke-linecap="round"><path d="M14 23l-3-5M22 19.5l-1.6-5.4M32 18v-5.6M42 19.5l1.6-5.4M50 23l3-5"/></g>` +
      `<path d="${ALM}" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/>` +
      `<clipPath id="ec${u}"><path d="${ALM}"/></clipPath>` +
      `<g clip-path="url(#ec${u})"><path d="M5 32C15 47 49 47 59 32V48H5z" fill="url(#hk${u})" opacity=".45"/>` +
      riso(`<circle cx="32" cy="32" r="10.5" style="fill:${RISO}"/>`, 1.6, 1, .85) +
      `<circle cx="32" cy="32" r="10.5" fill="none" stroke="${INK}" stroke-width="1.2"/>` +
      `<path d="${rays}" stroke="${INK}" stroke-width=".7"/>` +
      `<circle cx="32" cy="32" r="4.6" fill="${INK}"/><circle cx="29.6" cy="29.4" r="1.8" fill="#fff"/></g>` +
      riso(`<circle cx="32" cy="32" r="29" fill="none" style="stroke:${RISO}" stroke-width=".7" stroke-dasharray="1.4 1.6"/>` + star(55, 50, 2.6), 1, .6, .8));
  };

  /* Hand: engraved pointing hand ☞ with a lace cuff */
  const HAND = 'M17 27c4-2 8-3 12-3h25c2.8 0 4.4 1.6 4.4 3.5S56.8 31 54 31H38.5c2.6 0 4 1.5 4 3.4s-1.5 3.1-4 3.1c2.6 0 3.6 1.5 3.6 3.2s-1.5 2.9-4 2.9c2 0 3 1.4 3 2.8 0 1.6-1.5 2.6-4 2.6H29c-5 0-8.4-1.6-12-3z';
  icons.hand = u => svg(u,
    riso(`<path d="${HAND}" style="fill:${RISO}"/>`, 1.8, 1.4, .75) +
    `<path d="${HAND}" fill="${PAPER}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M18 37c4 6 10 8 19 9.5V49H29c-5 0-8.4-1.6-12-3z" fill="url(#hk${u})"/>` +
    `<g fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"><path d="M27 31.4c4-.4 7.6.8 10 3.4"/><path d="M33.5 37.5h5M33.5 43.6h4.6M46 27.5h3"/></g>` +
    `<rect x="6" y="23" width="11" height="28" style="fill:${BG1}" stroke="${INK}" stroke-width="1.3"/>` +
    `<rect x="6" y="23" width="11" height="28" fill="url(#hx${u})" opacity=".55"/>` +
    `<path d="M6 23q-2.6 2.3 0 4.6t0 4.6 0 4.6 0 4.6 0 4.6 0 4.6" fill="none" stroke="${INK}" stroke-width="1"/>` +
    `<circle cx="11.5" cy="29" r="1.3" fill="url(#cm${u})" stroke="${INK}" stroke-width=".6"/><circle cx="11.5" cy="45" r="1.3" fill="url(#cm${u})" stroke="${INK}" stroke-width=".6"/>` +
    riso(star(56, 17, 3) + `<path d="M44 20h14" style="stroke:${RISO}" stroke-width=".7" stroke-dasharray="1 1.2"/>`, 1, .6));

  /* Disk: 3.5" floppy, chrome shutter, handwritten label */
  icons.disk = u => svg(u,
    `<path d="M7 7h44l6 6v44H7z" fill="#262b4a" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M9 9h40.6l5.4 5.4V55H9z" fill="none" stroke="#fff" stroke-width=".6" opacity=".22"/>` +
    `<rect x="19" y="7" width="26" height="17" fill="url(#cm${u})" stroke="${INK}" stroke-width="1.1"/>` +
    `<rect x="36" y="10" width="5.4" height="11" fill="#262b4a"/>` +
    `<rect x="12" y="31" width="40" height="26" fill="${PAPER}" stroke="${INK}" stroke-width="1"/>` +
    `<path d="M15 38h34M15 43h34M15 48h34M15 53h34" style="stroke:${RISO}" stroke-width=".5" opacity=".7"/>` +
    `<path d="M16 41.5c2-2 3.4 1.4 5.4-.6s3 1.4 5-.4 3.2 1.2 5.4-.6M16 46.6c2.4-1.6 4 1 6.4-.4s3.6 1.2 6.4-.2" fill="none" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>` +
    riso(star(44, 44, 4.6), 1.2, .8) +
    `<rect x="47.5" y="9.5" width="3" height="3.4" fill="#fff" opacity=".7"/>`);

  Object.assign(OS.icons, icons);
})();
