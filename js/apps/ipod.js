/*
 * iPod — the original click-wheel site, running in a window.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;

  function open() {
    if (!OS.wm?.open) { window.open('ipod/', '_blank', 'noopener'); return null; }

    const root = OS.el('div', 'ipd-root');
    const frame = OS.el('iframe', 'ipd-frame');
    frame.src = 'ipod/index.html';
    frame.title = 'iPod';
    frame.setAttribute('allow', 'autoplay');
    frame.setAttribute('loading', 'eager');
    root.innerHTML = '<span class="ipd-cap ipd-cap-t" aria-hidden="true">┤ DEVICE 01 · CLICKWHEEL ├</span><span class="ipd-cap ipd-cap-b" aria-hidden="true">↑ ↓ scroll · enter select · esc menu · space play</span>';
    root.appendChild(frame);
    // Give the iPod keyboard focus once it has loaded so the arrow keys drive the wheel.
    frame.addEventListener('load', () => { try { frame.contentWindow?.focus(); } catch (e) { /* cross-origin */ } });

    return OS.wm.open({
      key: 'ipod',
      title: 'iPod',
      icon: 'ipod',
      look: 'terminal',
      width: 420, height: 700, minWidth: 300, minHeight: 480,
      resizable: !!OS.isPhone?.(),
      className: 'win-ipod',
      content: root,
      scroll: false,
      onFocus: () => { try { frame.contentWindow?.focus(); } catch (e) { /* ignore */ } },
    });
  }

  OS.registerApp('ipod', { open });
})();
