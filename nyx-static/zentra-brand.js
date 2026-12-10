/* Keep Zentra's identity and accent consistent on every section. */
(() => {
  'use strict';
  const root = document.documentElement;
  const routes = {
    home: 'home',
    videos: 'anime',
    detail: 'anime',
    games: 'games',
    ai: 'ai'
  };
  function sync() {
    const view = document.querySelector('.main > .view:not([hidden])');
    if (!view) return;
    root.dataset.zentraSection = routes[view.dataset.view] || 'settings';
    root.dataset.crTheme = 'amethyst';
  }
  const observer = new MutationObserver(sync);
  document.querySelectorAll('.main > .view').forEach(view => {
    observer.observe(view, { attributes: true, attributeFilter: ['hidden'] });
  });
  window.addEventListener('hashchange', sync);
  sync();
})();
