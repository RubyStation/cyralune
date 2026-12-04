/* Section palette follows the actual visible route; preferences remain stored independently. */
(() => {
  'use strict';
  const root=document.documentElement;
  const mark=document.querySelector('.rail .mark img');
  const wordmark=document.querySelector('.zentra-home-wordmark');
  const fallback=document.querySelector('.zentra-home-fallback');
  const routes={home:['home','ember'],videos:['anime','ember'],detail:['anime','ember'],games:['games','midnight'],ai:['ai','eclipse'],browser:['browser','eclipse']};
  const valid=new Set(['moonrise','midnight','ember','amethyst','eclipse']);
  function savedTheme(){try{const v=JSON.parse(localStorage.getItem('cryalune-appearance-v1')||'{}').theme;return valid.has(v)?v:'moonrise';}catch{return 'moonrise';}}
  let last='', timer=0;
  function sync(){
    const view=document.querySelector('.main > .view:not([hidden])');
    if(!view)return;
    const route=view.dataset.view;
    const [section,theme]=routes[route]||['settings',savedTheme()];
    if(root.dataset.zentraSection!==section)root.dataset.zentraSection=section;
    if(root.dataset.crTheme!==theme)root.dataset.crTheme=theme;
    if(last && last!==section && mark && !root.classList.contains('low-data-mode') && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      clearTimeout(timer);mark.classList.add('zentra-switching');
      timer=setTimeout(()=>mark.classList.remove('zentra-switching'),130);
    }
    last=section;
  }
  // The old opaque logo is a fallback only until the uploaded transparent assets are present.
  if(mark){
    mark.classList.add('zentra-rail-logo','zentra-black-fallback');
    const asset=new Image();
    asset.onload=()=>{mark.src=asset.src;mark.classList.remove('zentra-black-fallback');};
    asset.src='./assets/zentra-mark-transparent.png';
  }
  if(wordmark){
    const show=()=>{wordmark.hidden=false;if(fallback)fallback.hidden=true;};
    wordmark.addEventListener('load',show,{once:true});
    if(wordmark.complete && wordmark.naturalWidth)show();
  }
  const observer=new MutationObserver(sync);
  document.querySelectorAll('.main > .view').forEach(view=>observer.observe(view,{attributes:true,attributeFilter:['hidden']}));
  observer.observe(root,{attributes:true,attributeFilter:['data-cr-theme']});
  window.addEventListener('hashchange',()=>queueMicrotask(sync));
  window.addEventListener('DOMContentLoaded',sync,{once:true});
  sync();
})();