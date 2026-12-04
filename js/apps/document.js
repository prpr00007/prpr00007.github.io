/*
 * Document app: a readable stained-paper window (look:'paper') for items with
 * `text` (trusted HTML from content.js). Styles live in css/wm.css (.doc-*).
 */
(() => {
  const OS = window.OS;
  const { el, esc } = OS;

  // Where an item lives in the site menu → { parent label, 1-based index } (for the kicker line).
  function locate(item) {
    const walk = (list, parent) => {
      for (let i = 0; i < (list || []).length; i++) {
        const it = list[i];
        if (it === item || (it.label === item.label && it.text === item.text)) return { parent, n: i + 1 };
        if (it.items) { const r = walk(it.items, it.label); if (r) return r; }
      }
      return null;
    };
    return walk(OS.SITE.menu, null) || walk(OS.SITE.extras, null);
  }

  const FIG = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="1"/><path d="M20 5L33 27H7z" fill="none" stroke="currentColor" stroke-width=".9"/><path d="M2 20H38M20 2V38" stroke="currentColor" stroke-width=".7" stroke-dasharray="2 2"/><circle cx="20" cy="5" r="1.6" fill="currentColor"/></svg>`;

  // Light-touch typographic pass over the trusted content HTML.
  function dress(paper, item) {
    const ps = [...paper.querySelectorAll(':scope > p')];
    ps.forEach(p => {
      const first = p.firstElementChild;
      const lead = p.firstChild;
      const startsBold = first && (first.tagName === 'B' || first.tagName === 'STRONG') && lead === first;
      if (startsBold && /^stack\s*:?$/i.test(first.textContent.trim())) p.classList.add('doc-stack');
      else if (p.children.length === 1 && first?.tagName === 'A' && p.textContent.trim() === first.textContent.trim()) p.classList.add('doc-linkline');
    });
    const h = paper.querySelector(':scope > h2, :scope > h1');
    if (h) {
      h.insertAdjacentHTML('beforeend', '<span class="doc-star" aria-hidden="true">★</span>');
      const next = h.nextElementSibling;
      // "Founder · 2023 – Present" style lines become a mono meta row
      if (next?.tagName === 'P' && next.firstChild === next.firstElementChild && /^(B|STRONG)$/.test(next.firstElementChild?.tagName || '') && /·/.test(next.textContent) && next.textContent.length < 90) {
        next.classList.add('doc-meta');
      }
      const lede = [...paper.querySelectorAll(':scope > p')].find(p => !p.className && p.textContent.trim().length > 60 && /^[A-Za-z]/.test(p.textContent.trim()));
      if (lede && lede.firstChild?.nodeType === 3) lede.classList.add('doc-lede');
    }
    const loc = locate(item);
    const kicker = el('div', 'doc-kicker', `<b>§</b> ${esc(loc?.parent || 'Prabu')} · No. ${String(loc?.n || 1).padStart(2, '0')}`);
    paper.prepend(kicker);
    const fig = el('div', 'doc-fig', `${FIG}<span><b>Fig. ${loc?.n || 1}.</b> &nbsp;${esc(item.label)}, as shown.</span>`);
    fig.setAttribute('aria-hidden', 'true');
    paper.append(fig);
  }

  function open(item) {
    if (!OS.wm) return null;
    const paper = el('article', 'doc-paper', item.text || '');
    paper.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href') || '';
      if (/^(mailto|tel):/i.test(href) || href.startsWith('#') || !/^[a-z]+:/i.test(href)) return;
      a.target = '_blank';
      a.rel = 'noopener';
    });
    paper.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; img.draggable = false; });
    try { dress(paper, item); } catch (e) { console.error(e); }

    return OS.wm.open({
      key: item.label,
      title: item.label,
      icon: OS.iconFor(item),
      look: 'paper',
      className: 'win-document',
      width: item.width || 580,
      height: item.height || 520,
      minWidth: 280, minHeight: 160,
      content: paper,
      onKey(e, down) {
        if (!down) return false;
        const body = paper.parentElement;
        if (!body || e.target.closest?.('input, textarea')) return false;
        const page = body.clientHeight * .9;
        const by = { ArrowDown: 40, ArrowUp: -40, PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page }[e.key];
        if (by == null) {
          if (e.key === 'Home') { body.scrollTop = 0; return true; }
          if (e.key === 'End') { body.scrollTop = body.scrollHeight; return true; }
          return false;
        }
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') { if (e.key === ' ') return false; }
        body.scrollBy({ top: by, behavior: OS.reduceMotion() ? 'auto' : 'smooth' });
        return true;
      },
    });
  }

  OS.registerApp('document', { open });
})();
