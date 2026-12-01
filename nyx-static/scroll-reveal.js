// Progressive scroll reveals: content is visible by default and never depends on this script.
const main = document.querySelector('.main');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const selector = [
  '.home-section-title', '.cr-change-heading', '.cr-change-card',
  '.media-card', '.anime-poster-card', '.game-cover-card', '.anime-feature',
  '.settings-card', '.section-title', '.detail-hero', '.episode-entry',
  '.feature-card', '.games-intro', '.page-intro', '.games-toolbar',
  '.anime-library-heading', '.anime-pagination', '.games-attribution'
].join(',');
if (main && 'IntersectionObserver' in window) {
  const registered = new WeakSet();
  const visible = new WeakSet();
  const enabled = () => !motion.matches && !document.documentElement.classList.contains('low-data-mode');
  const observer = new IntersectionObserver(entries => {
    const entering = entries.filter(entry => entry.isIntersecting && entry.target.getClientRects().length);
    entering.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    entering.forEach((entry, index) => {
      const element = entry.target;
      observer.unobserve(element);
      if (visible.has(element)) return;
      visible.add(element);
      // Never delay or hide focused controls, and never animate playback surfaces.
      if (!enabled() || element.contains(document.activeElement)) return;
      element.style.setProperty('--cr-reveal-delay', Math.min(index % 6, 4) * 45 + 'ms');
      element.classList.add('cr-scroll-reveal');
      element.addEventListener('animationend', () => {
        element.classList.remove('cr-scroll-reveal');
        element.style.removeProperty('--cr-reveal-delay');
      }, {once:true});
    });
  }, {threshold:0, rootMargin:'0px'});
  function register(root) {
    if (!(root instanceof Element)) return;
    const nodes = [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];
    for (const node of nodes) {
      if (registered.has(node) || node.closest('dialog')) continue;
      // Avoid nested animations on children of an already selected card.
      if (node.parentElement?.closest(selector)) continue;
      registered.add(node);
      observer.observe(node);
    }
  }
  register(main);
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) register(node);
  }).observe(main, {childList:true, subtree:true});
  const clear = () => {
    if (enabled()) return;
    main.querySelectorAll('.cr-scroll-reveal').forEach(node => {
      node.classList.remove('cr-scroll-reveal');
      node.style.removeProperty('--cr-reveal-delay');
    });
  };
  motion.addEventListener?.('change', clear);
  new MutationObserver(clear).observe(document.documentElement, {attributes:true, attributeFilter:['class']});
}
