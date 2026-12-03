// Progressive UI enhancements only; no route, catalog, player or storage changes.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const effectsEnabled = () => !reduced.matches && !root.classList.contains('low-data-mode');
const artSelector = '.anime-poster-card img,.poster img,.game-cover-artwork img,.anime-feature-image,.media-detail-banner,.detail-poster img,.media-episode-thumb img';
const artRecords = new WeakMap();
const pendingByParent = new WeakMap();
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 8;
const ctx = canvas.getContext('2d', {willReadFrequently:true});

function clearPending(img, state) {
  if (!state?.pending || !state.parent) return;
  const group = pendingByParent.get(state.parent);
  group?.delete(img);
  if (!group?.size) state.parent.classList.remove('cr-art-pending');
  state.pending = false;
}
function updateGlow(img) {
  const card = img.closest('.anime-poster-card,.media-card,.game-cover-card,.anime-feature,.media-detail-hero');
  if (!card || !ctx || !img.naturalWidth || root.classList.contains('low-data-mode')) return;
  // Only inspect local artwork. Never fetch additional data or read cross-origin pixels.
  try {
    if (new URL(img.currentSrc || img.src, location.href).origin !== location.origin) return;
    ctx.clearRect(0,0,8,8);
    ctx.drawImage(img,0,0,8,8);
    const data = ctx.getImageData(0,0,8,8).data;
    let r=0,g=0,b=0,n=0;
    for (let i=0;i<data.length;i+=4) {
      if (data[i+3] < 100 || Math.max(data[i],data[i+1],data[i+2]) < 35) continue;
      r+=data[i];g+=data[i+1];b+=data[i+2];n++;
    }
    if (n) {
      const rgb = [r,g,b].map(value => Math.round(Math.min(255, value/n*.78+56)));
      card.style.setProperty('--cr-art-rgb',rgb.join(','));
    }
  } catch { /* Neutral silver fallback for unsupported artwork. */ }
}
function settled(img, success) {
  const state = artRecords.get(img);
  if (!state) return;
  const wasPending = state.pending;
  clearPending(img,state);
  if (!success || !img.naturalWidth) return;
  updateGlow(img);
  if (wasPending && effectsEnabled()) {
    img.classList.add('cr-art-arrived');
    const seq = state.seq;
    setTimeout(() => {
      if (artRecords.get(img)?.seq === seq) img.classList.remove('cr-art-arrived');
    },480);
  }
}
function register(img) {
  if (!(img instanceof HTMLImageElement) || !img.matches(artSelector)) return;
  const src = img.getAttribute('src') || img.getAttribute('srcset') || '';
  const prior = artRecords.get(img);
  if (prior?.src === src) return;
  if (prior) clearPending(img,prior);
  img.classList.remove('cr-art-arrived');
  const parent = img.parentElement;
  const state = {src,parent,pending:false,seq:(prior?.seq || 0)+1};
  artRecords.set(img,state);
  if (!src || !parent || root.classList.contains('low-data-mode')) return;
  if (img.complete) {
    if (img.naturalWidth) updateGlow(img);
    return;
  }
  let group = pendingByParent.get(parent);
  if (!group) {group = new Set();pendingByParent.set(parent,group);}
  group.add(img);state.pending = true;parent.classList.add('cr-art-pending');
}
function scan(node) {
  if (!(node instanceof Element)) return;
  if (node.matches(artSelector)) register(node);
  node.querySelectorAll(artSelector).forEach(register);
}
function unregister(node) {
  if (!(node instanceof Element)) return;
  const images = node instanceof HTMLImageElement ? [node] : node.querySelectorAll('img');
  for (const img of images) {
    if (img.isConnected) continue;
    const state = artRecords.get(img);
    if (state) {clearPending(img,state);artRecords.delete(img);}
  }
}
document.addEventListener('load',event => {
  if (!(event.target instanceof HTMLImageElement) || !event.target.matches(artSelector)) return;
  register(event.target);settled(event.target,true);
},true);
document.addEventListener('error',event => {
  if (event.target instanceof HTMLImageElement) settled(event.target,false);
},true);
scan(document.body);
new MutationObserver(records => {
  for (const record of records) {
    if (record.type === 'attributes') register(record.target);
    else {
      for (const node of record.removedNodes) unregister(node);
      for (const node of record.addedNodes) scan(node);
    }
  }
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src','srcset']});

// Magnetic feedback uses a small positional offset, not elastic or spring motion.
const magnetSelector = '.button:not([disabled]),.icon-button:not([disabled]),.home-search button:not([disabled]),.anime-feature-actions button:not([disabled]),.games-filter:not([disabled]),.cr-change-more summary';
let active = null;
let raf = 0;
let point = null;
function reset() {
  if (raf) {cancelAnimationFrame(raf);raf=0;}
  if (!active) return;
  active.classList.remove('cr-magnet-moving');
  active.style.setProperty('--cr-magnet-x','0px');
  active.style.setProperty('--cr-magnet-y','0px');
  active = null;point=null;
}
document.addEventListener('pointermove',event => {
  if (event.pointerType !== 'mouse' || !fine.matches || !effectsEnabled()) {reset();return;}
  const button = event.target instanceof Element ? event.target.closest(magnetSelector) : null;
  if (!button || button.closest('.game-player-dialog,.player-dialog') || button.matches(':disabled')) {reset();return;}
  if (active !== button) {reset();active=button;button.classList.add('cr-magnetic','cr-magnet-moving');}
  point={x:event.clientX,y:event.clientY};
  if (raf) return;
  raf=requestAnimationFrame(() => {
    raf=0;if(!active||!point)return;
    const rect=active.getBoundingClientRect();
    const offsetX=(point.x-rect.left-rect.width/2)*.12;
    const offsetY=(point.y-rect.top-rect.height/2)*.12;
    active.style.setProperty('--cr-magnet-x',Math.max(-6,Math.min(6,offsetX))+'px');
    active.style.setProperty('--cr-magnet-y',Math.max(-4,Math.min(4,offsetY))+'px');
  });
},{passive:true});
document.addEventListener('pointerout',event => {
  if (active && !active.contains(event.relatedTarget)) reset();
},{passive:true});
window.addEventListener('blur',reset);
window.addEventListener('scroll',reset,{passive:true});
fine.addEventListener?.('change',reset);
reduced.addEventListener?.('change',reset);
new MutationObserver(() => {
  if (root.classList.contains('low-data-mode')) {
    reset();
    document.querySelectorAll('.cr-art-pending').forEach(parent => {
      for (const img of pendingByParent.get(parent) || []) {
        const state = artRecords.get(img);
        if (state) state.pending=false;
      }
      pendingByParent.delete(parent);parent.classList.remove('cr-art-pending');
    });
    document.querySelectorAll('.cr-art-arrived').forEach(img => img.classList.remove('cr-art-arrived'));
  }
}).observe(root,{attributes:true,attributeFilter:['class']});


/* Appearance preferences are independent of the existing library and player storage. */
const crThemeInput = document.querySelector('#cr-theme-preset');
const crPosterInput = document.querySelector('#cr-poster-size');
const crPosterLabel = document.querySelector('#cr-poster-size-label');
const crAccentInput = document.querySelector('#accent-input');
const crAppearanceKey = 'cryalune-appearance-v1';
const crPresets = {moonrise:'#abb0ba',midnight:'#91baff',ember:'#eeb68d',amethyst:'#c6a4f2',eclipse:'#dedede'};
const crSizes = ['small','standard','large'];
let crAppearance = {theme:'moonrise',poster:1};
try {
  const saved = JSON.parse(localStorage.getItem(crAppearanceKey));
  if (saved && Object.hasOwn(crPresets,saved.theme)) crAppearance.theme = saved.theme;
  if (saved && Number.isInteger(saved.poster) && saved.poster >= 0 && saved.poster <= 2) crAppearance.poster = saved.poster;
} catch { /* optional storage */ }
function crApplyAppearance() {
  root.dataset.crTheme = crAppearance.theme;
  root.dataset.crPoster = crSizes[crAppearance.poster];
  if (crThemeInput) crThemeInput.value = crAppearance.theme;
  document.querySelectorAll('.cr-theme-preview').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.theme === crAppearance.theme)));
  if (crPosterInput) crPosterInput.value = String(crAppearance.poster);
  if (crPosterLabel) crPosterLabel.textContent = ['Compact','Standard (automatic)','Large'][crAppearance.poster];
}
function crSaveAppearance() {
  try { localStorage.setItem(crAppearanceKey,JSON.stringify(crAppearance)); } catch { /* optional storage */ }
}
crApplyAppearance();
crThemeInput?.addEventListener('change', () => {
  if (!Object.hasOwn(crPresets,crThemeInput.value)) return;
  crAppearance.theme = crThemeInput.value;
  crApplyAppearance(); crSaveAppearance();
  if (crAccentInput) {
    crAccentInput.value = crPresets[crAppearance.theme];
    crAccentInput.dispatchEvent(new Event('input',{bubbles:true}));
  }
});
crPosterInput?.addEventListener('input', () => {
  const value = Number(crPosterInput.value);
  if (!Number.isInteger(value) || value < 0 || value > 2) return;
  crAppearance.poster = value;
  crApplyAppearance(); crSaveAppearance();
});

// Preview buttons use the existing preference event, so persistence and accent handling stay unified.
document.querySelectorAll('.cr-theme-preview').forEach(button => {
  button.addEventListener('click', () => {
    if (!crThemeInput || !Object.hasOwn(crPresets, button.dataset.theme)) return;
    crThemeInput.value = button.dataset.theme;
    crThemeInput.dispatchEvent(new Event('change', {bubbles:true}));
  });
});
const crRow = document.querySelector('#home-progress');
const crPrev = document.querySelector('#cr-home-prev');
const crNext = document.querySelector('#cr-home-next');
if (crRow && crPrev && crNext) {
  const syncArrows = () => {
    crPrev.disabled = crRow.scrollLeft <= 2;
    crNext.disabled = crRow.scrollLeft + crRow.clientWidth >= crRow.scrollWidth - 2;
  };
  const move = direction => crRow.scrollBy({
    left: direction * Math.max(100,crRow.clientWidth * .8),
    behavior: effectsEnabled() ? 'smooth' : 'instant'
  });
  crPrev.addEventListener('click', () => move(-1));
  crNext.addEventListener('click', () => move(1));
  crRow.addEventListener('scroll',syncArrows,{passive:true});
  new MutationObserver(syncArrows).observe(crRow,{childList:true});
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncArrows).observe(crRow);
  else window.addEventListener('resize',syncArrows,{passive:true});
  syncArrows();
}
