/*
 * Folder app: icon view / terminal directory listing of item.items.
 * Styles live in css/wm.css (.folder-*, .term-table).
 */
(() => {
  const OS = window.OS;
  const { el, esc } = OS;
  const iconHTML = name => (OS.wm?.iconHTML ? OS.wm.iconHTML(name) : (OS.icon(name) || '<span class="icon-ph"></span>'));

  let viewMode = 'icons';      // remembered for the session

  function kindOf(item) {
    if (item.items) return 'Folder';
    if (item.href) return /^mailto:/i.test(item.href) ? 'Mail link' : 'Web link';
    if (item.text != null) return 'Document';
    if (item.music) return 'Music';
    if (item.game) return 'Game';
    if (item.settings) return 'Control panel';
    if (item.ipod) return 'Application';
    if (item.trash) return 'Trash';
    return 'Item';
  }

  const permOf = item => item.items ? 'drwx' : item.href ? 'lrwx' : (item.game || item.ipod || item.music || item.settings) ? '-rwx' : '-rw-';

  // Deterministic fake size + late-90s date, so the listing never changes between visits.
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function sizeOf(item) {
    let n;
    if (item.items) n = 512 * Math.max(1, item.items.length);
    else if (item.text != null) n = item.text.length;
    else if (item.music) n = 3.4e6 * item.music.length;
    else n = 1024 + (hash(item.label) % 60000);
    if (n < 1024) return n + 'B';
    if (n < 1048576) return (n / 1024).toFixed(1) + 'K';
    return (n / 1048576).toFixed(1) + 'M';
  }
  function dateOf(item) {
    const h = hash(item.label);
    return `${MON[h % 12]} ${String(1 + (h >>> 4) % 28).padStart(2, '0')} ${1997 + (h >>> 9) % 3}`;
  }

  const thumb = item => item.art
    ? `<img src="${esc(item.art)}" alt="" loading="lazy" draggable="false">`
    : iconHTML(OS.iconFor(item));

  function open(item) {
    if (!OS.wm) return null;
    const children = item.items || [];
    const root = el('div', 'folder-view');
    const path = '~/' + String(item.label).toLowerCase().replace(/\s+/g, '-');

    const toolbar = el('div', 'folder-toolbar');
    toolbar.innerHTML = `
      <div class="win-seg" role="group" aria-label="View">
        <button class="btn" type="button" data-mode="icons" aria-label="Icon view" title="Icons">
          <svg viewBox="0 0 12 12" aria-hidden="true"><g fill="currentColor"><rect x="0" y="0" width="5" height="5"/><rect x="7" y="0" width="5" height="5"/><rect x="0" y="7" width="5" height="5"/><rect x="7" y="7" width="5" height="5"/></g></svg>Icons
        </button>
        <button class="btn" type="button" data-mode="list" aria-label="List view" title="List">
          <svg viewBox="0 0 12 12" aria-hidden="true"><g fill="currentColor"><rect x="0" y="1" width="12" height="2"/><rect x="0" y="5" width="12" height="2"/><rect x="0" y="9" width="12" height="2"/></g></svg>List
        </button>
      </div>
      <span class="win-toolbar-spacer"></span>
      <span class="win-toolbar-label">${esc(path)}/</span>`;

    let win, selected = -1, els = [];
    const n = children.length;
    const statusText = () => `${n} item${n === 1 ? '' : 's'} ─ ${selected >= 0 ? 1 : 0} selected`;

    const openChild = (i) => {
      const child = children[i];
      if (!child) return;
      const node = els[i];
      OS.wm.setOrigin?.(node?.querySelector('.folder-img') || node);
      OS.openItem(child);
    };

    const select = (i, focus) => {
      selected = i;
      els.forEach((node, j) => {
        node.classList.toggle('selected', j === i);
        node.setAttribute('aria-selected', j === i ? 'true' : 'false');
        node.tabIndex = j === (i < 0 ? 0 : i) ? 0 : -1;
      });
      if (focus && els[i]) els[i].focus({ preventScroll: false });
      win?.setStatus(statusText());
    };

    const wire = (node, i) => {
      let last = 0;
      node.addEventListener('pointerdown', e => { if (e.button === 0) select(i); });
      node.addEventListener('click', e => {
        if (e.detail === 0) return;                       // keyboard handled in keydown
        if (OS.isPhone()) { openChild(i); return; }
        const now = Date.now();
        if (now - last < 450) { last = 0; openChild(i); } else last = now;
      });
      node.addEventListener('dblclick', e => e.preventDefault());
      node.addEventListener('focus', () => { if (selected !== i) select(i); });
    };

    function columns() {
      if (viewMode === 'list' || els.length < 2) return 1;
      const top = els[0].offsetTop;
      let c = 0;
      while (c < els.length && els[c].offsetTop === top) c++;
      return Math.max(1, c);
    }

    function onKey(e) {
      if (!els.length) return;
      const cols = columns();
      let i = selected < 0 ? 0 : selected;
      switch (e.key) {
        case 'ArrowRight': i = Math.min(els.length - 1, i + (viewMode === 'list' ? 0 : 1)); break;
        case 'ArrowLeft': i = Math.max(0, i - (viewMode === 'list' ? 0 : 1)); break;
        case 'ArrowDown': i = Math.min(els.length - 1, selected < 0 ? 0 : i + cols); break;
        case 'ArrowUp': i = Math.max(0, i - cols); break;
        case 'Enter': if (selected >= 0) { e.preventDefault(); openChild(selected); } return;
        default: return;
      }
      e.preventDefault();
      select(i, true);
    }

    function render() {
      root.innerHTML = '';
      root.className = 'folder-view folder-' + viewMode;
      toolbar.querySelectorAll('[data-mode]').forEach(b => {
        const on = b.dataset.mode === viewMode;
        b.classList.toggle('primary', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (!children.length) {
        root.append(el('div', 'folder-empty', 'empty directory'));
        els = [];
        return;
      }
      if (viewMode === 'icons') {
        const grid = el('div', 'folder-grid');
        grid.setAttribute('role', 'listbox');
        grid.setAttribute('aria-label', item.label);
        els = children.map((child, i) => {
          const b = el('button', 'folder-item' + (child.art ? ' has-art' : ''));
          b.type = 'button';
          b.setAttribute('role', 'option');
          b.innerHTML = `<span class="folder-img">${thumb(child)}</span><span class="folder-label">${esc(child.label)}</span>`;
          wire(b, i);
          grid.append(b);
          return b;
        });
        root.append(grid);
      } else {
        const table = el('table', 'term-table folder-table');
        table.setAttribute('role', 'grid');
        table.innerHTML = '<thead><tr><th scope="col" class="fl-perm">Mode</th><th scope="col">Name</th><th scope="col" class="fl-kind">Kind</th><th scope="col" class="fl-size">Size</th><th scope="col" class="fl-date">Modified</th></tr></thead>';
        const tbody = el('tbody');
        els = children.map((child, i) => {
          const tr = el('tr', 'folder-row');
          const slash = child.items ? '<span class="fl-slash">/</span>' : child.href ? '<span class="fl-slash"> →</span>' : '';
          tr.innerHTML =
            `<td class="fl-perm">${permOf(child)}</td>` +
            `<td class="fl-name">${esc(child.label)}${slash}</td>` +
            `<td class="fl-kind">${esc(kindOf(child))}</td>` +
            `<td class="fl-size">${sizeOf(child)}</td>` +
            `<td class="fl-date">${dateOf(child)}</td>`;
          wire(tr, i);
          tbody.append(tr);
          return tr;
        });
        table.append(tbody);
        root.append(table);
      }
      select(Math.min(selected, els.length - 1));
    }

    toolbar.addEventListener('click', e => {
      const b = e.target.closest('[data-mode]');
      if (!b || b.dataset.mode === viewMode) return;
      viewMode = b.dataset.mode;
      render();
      OS.sound?.play?.('click');
    });
    root.addEventListener('pointerdown', e => { if (e.target === root || e.target.classList.contains('folder-grid')) select(-1); });

    render();
    win = OS.wm.open({
      key: item.label,
      title: item.label,
      icon: 'folder',
      className: 'win-folder',
      width: 500, height: 320, minWidth: 260, minHeight: 140,
      content: root,
      toolbar,
      status: statusText(),
      onKey: (e, down) => { if (down) onKey(e); return e.defaultPrevented; },
    });
    return win;
  }

  OS.registerApp('folder', { open });
})();
