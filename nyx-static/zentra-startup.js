/* Short, stationary purple logo reveal for the Zentra welcome screen. */
(() => {
  'use strict';
  const shell = document.querySelector('.app-shell');
  if (!shell) return;
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches ||
      root.classList.contains('low-data-mode') || ['reduced', 'off'].includes(root.dataset.zsMotion)) return;

  const overlay = document.createElement('div');
  overlay.id = 'zentra-startup';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Zentra startup');
  overlay.innerHTML = '<div class="zs-entry"><div class="zs-lockup"><img src="./assets/zentra-symbol.svg" alt=""><strong>ZENTRA</strong></div><small>Everything. In one rotation.</small><button type="button" class="zs-enter"><span>Enter Zentra</span><span aria-hidden="true">→</span></button><button type="button" class="zs-skip">Skip intro</button></div>';
  const previousInert = shell.inert;
  const previousFocus = document.activeElement;
  shell.inert = true;
  document.body.append(overlay);
  const enter = overlay.querySelector('.zs-enter');
  const skip = overlay.querySelector('.zs-skip');
  let finished = false;
  let timer;
  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    shell.inert = previousInert;
    document.dispatchEvent(new CustomEvent('zentra:intro-end'));
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }
  function onKey(event) {
    if (event.key === 'Escape') finish();
  }
  function begin() {
    if (finished) return;
    enter.disabled = true;
    overlay.classList.add('zs-playing');
    document.dispatchEvent(new CustomEvent('zentra:intro-start', { detail: { start: performance.now() } }));
    timer = setTimeout(finish, 2800);
  }
  enter.addEventListener('click', begin, { once: true });
  skip.addEventListener('click', finish);
  document.addEventListener('keydown', onKey);
  document.dispatchEvent(new CustomEvent('zentra:intro-ready'));
  enter.focus({ preventScroll: true });
})();
