/*
 * Trash — a terminal listing of jokes. Double-click (or Enter) an entry to
 * `cat` it. "Empty Trash" runs `rm -rf ./trash`; it refills next time the
 * window is opened.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;
  const { esc, el } = OS;

  const ITEMS = [
    { name: 'bugs.txt', icon: 'document', size: '4.2K', joke: 'Deleted 3,412 bugs. 3,413 remain. Nobody knows how.' },
    { name: 'old_resume_v17_FINAL_final.docx', icon: 'document', size: '88K', joke: 'v18_FINAL_final_REAL is in progress.' },
    { name: 'sleep_schedule', icon: 'star', size: '0', joke: 'Last seen sometime before finals week.' },
    { name: 'Internet Explorer', icon: 'globe', size: '1.1G', joke: 'Still loading… please wait… please wait…' },
    { name: 'merge_conflicts/', icon: 'link', size: '∞', joke: '<<<<<<< HEAD — you were warned. >>>>>>> main' },
    { name: 'Untitled Folder 7/', icon: 'folder', size: '4.0K', joke: 'Contains: Untitled Folder 8.' },
    { name: 'gym_membership.jpg', icon: 'image', size: '2.3M', joke: 'Used twice. Very expensive photo.' },
  ];
  const DATES = ['Mar 14 03:12', 'Jan 01 00:00', 'Oct 31 04:44', 'Aug 24 2001', 'Feb 29 23:59', 'Jul 04 11:11', 'Sep 09 09:09'];

  const iconSVG = name => {
    if (!OS.icon) return '';
    if (OS.icons && !OS.icons[name]) return OS.icon('document');
    return OS.icon(name);
  };
  const perms = it => (it.name.endsWith('/') ? 'drwxr-xr-x' : '-rw-r--r--');

  function open() {
    if (!OS.wm?.open) { console.warn('Trash: window manager unavailable'); return null; }

    let items = ITEMS.slice();
    let emptying = false, sel = -1, popTimers = [], closed = false;
    const fast = () => !!OS.reduceMotion?.();

    const root = el('div', 'trs-root');
    root.innerHTML = `
      <div class="trs-cmd"><span class="trs-ps">prabu@os:~/.trash$</span> ls -la</div>
      <div class="trs-head" aria-hidden="true"><span>MODE</span><span>SIZE</span><span class="trs-h-date">MODIFIED</span><span>NAME</span></div>
      <div class="trs-list" role="listbox" aria-label="Trash contents"></div>
      <div class="trs-log" aria-live="polite"></div>
      <div class="trs-empty">
        <p class="trs-empty-msg">The Trash is empty.</p>
        <p class="trs-cmd"><span class="trs-ps">prabu@os:~/.trash$</span> <span class="trs-cursor" aria-hidden="true">█</span></p>
      </div>`;
    const list = root.querySelector('.trs-list');
    const log = root.querySelector('.trs-log');

    const toolbar = el('div', 'trs-toolbar');
    toolbar.innerHTML = `<span class="trs-count"></span><button type="button" class="btn primary trs-empty-btn" aria-label="Empty Trash"><span aria-hidden="true">$ rm -rf ./trash</span></button>`;
    const btn = toolbar.querySelector('.trs-empty-btn');
    const countEl = toolbar.querySelector('.trs-count');

    function status() {
      const n = items.length;
      const txt = n ? `${n} item${n === 1 ? '' : 's'} · total ∞ regret` : '0 items';
      countEl.textContent = txt;
      win?.setStatus?.(n ? `${n} item${n === 1 ? '' : 's'} · double-click or Enter to cat a file` : 'nothing to see here');
      btn.disabled = !n || emptying;
      root.classList.toggle('trs-is-empty', !n);
      OS.emit('trash:change', { count: n });
    }

    function render() {
      list.innerHTML = items.map((it, i) => `
        <div class="trs-item" role="option" tabindex="0" data-i="${i}" aria-selected="false">
          <span class="trs-perm">${perms(it)}</span>
          <span class="trs-size">${esc(it.size)}</span>
          <span class="trs-date">${DATES[i % DATES.length]}</span>
          <span class="trs-name"><span class="trs-ico" aria-hidden="true">${iconSVG(it.icon)}</span><span class="trs-fn">${esc(it.name)}</span></span>
        </div>`).join('');
      sel = -1;
      status();
    }

    function select(i) {
      sel = i;
      list.querySelectorAll('.trs-item').forEach((n, j) => {
        n.classList.toggle('trs-sel', j === i); n.setAttribute('aria-selected', j === i);
      });
    }

    function clearPops() {
      popTimers.forEach(clearTimeout); popTimers = [];
      list.querySelectorAll('.trs-pop').forEach(b => b.remove());
    }

    // A little terminal popup: `> cat <file>` then the joke types itself out.
    function popup(i) {
      clearPops();
      const node = list.querySelector(`.trs-item[data-i="${i}"]`);
      if (!node) return;
      const it = items[i];
      const b = el('div', 'trs-pop');
      b.setAttribute('role', 'status');
      b.innerHTML = `<div class="trs-pop-bar" aria-hidden="true">┤ ${esc(it.name.replace(/\/$/, ''))} ├</div>
        <div class="trs-pop-cmd">&gt; ${it.name.endsWith('/') ? 'ls' : 'cat'} ${esc(it.name)}</div>
        <div class="trs-pop-out"></div>`;
      node.after(b);
      const out = b.querySelector('.trs-pop-out');
      const txt = it.joke;
      if (fast()) out.textContent = txt;
      else {
        let k = 0;
        const type = () => {
          k = Math.min(txt.length, k + 2);
          out.textContent = txt.slice(0, k);
          if (k < txt.length) popTimers.push(setTimeout(type, 18));
        };
        popTimers.push(setTimeout(type, 140));
      }
      b.scrollIntoView?.({ block: 'nearest' });
      OS.sound?.play?.('click');
      popTimers.push(setTimeout(() => b.classList.add('trs-out'), 4200));
      popTimers.push(setTimeout(() => b.remove(), 4500));
    }

    let lastTap = { i: -1, t: 0 };
    list.addEventListener('click', e => {
      const n = e.target.closest('.trs-item');
      if (!n) { select(-1); return; }
      const i = +n.dataset.i, now = performance.now();
      // A second tap on touch counts as a double-click.
      if (lastTap.i === i && now - lastTap.t < 450 && e.pointerType && e.pointerType !== 'mouse') popup(i);
      lastTap = { i, t: now };
      select(i);
    });
    list.addEventListener('dblclick', e => {
      const n = e.target.closest('.trs-item');
      if (n) popup(+n.dataset.i);
    });
    list.addEventListener('keydown', e => {
      const n = e.target.closest('.trs-item');
      if (!n) return;
      const i = +n.dataset.i;
      if (e.key === 'Enter') { popup(i); e.preventDefault(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const j = Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
        list.querySelector(`.trs-item[data-i="${j}"]`)?.focus();
        select(j);
        e.preventDefault(); e.stopPropagation();
      }
    });
    list.addEventListener('focusin', e => {
      const n = e.target.closest('.trs-item');
      if (n) select(+n.dataset.i);
    });

    function logLine(html, cls) {
      const p = el('div', 'trs-line' + (cls ? ' ' + cls : ''), html);
      log.appendChild(p);
      p.scrollIntoView?.({ block: 'nearest' });
    }

    function emptyTrash() {
      if (!items.length || emptying) return;
      emptying = true;
      btn.disabled = true;
      clearPops();
      OS.sound?.play?.('trash');
      log.innerHTML = '';
      logLine(`<span class="trs-ps">prabu@os:~/.trash$</span> rm -rfv ./trash`);
      const nodes = [...list.querySelectorAll('.trs-item')];
      const step = fast() ? 0 : 110;
      nodes.forEach((n, i) => {
        setTimeout(() => {
          n.classList.add('trs-gone');
          logLine(`removed '<span class="trs-hl">./trash/${esc(items[i]?.name || '')}</span>'`);
        }, step * (i + 1));
      });
      setTimeout(() => {
        if (closed) return;
        logLine(`removed directory './trash'`, 'trs-dim');
        items = [];
        emptying = false;
        render();
      }, step * (nodes.length + 2) + (fast() ? 0 : 200));
    }
    btn.addEventListener('click', emptyTrash);

    const win = OS.wm.open({
      key: 'trash',
      title: 'Trash',
      icon: 'trash-full',
      look: 'terminal',
      width: 560, height: 380, minWidth: 300, minHeight: 240,
      className: 'win-trash',
      content: root,
      toolbar,
      scroll: true,
      status: '',
      onClose: () => { closed = true; clearPops(); },
    });
    if (win && win.body && !win.body.contains(root)) return win;
    render();
    return win;
  }

  OS.registerApp('trash', { open });
})();
