/* Section palette follows the actual visible route; preferences remain stored independently. */
(() => {
  'use strict';
  const root=document.documentElement;
  const mark=document.querySelector('.rail .mark img');
  const wordmark=document.querySelector('.zentra-home-wordmark');
  const fallback=document.querySelector('.zentra-home-fallback');
  const routes={home:['home','ember'],videos:['anime','ember'],detail:['anime','ember'],games:['games','midnight'],ai:['ai','eclipse']};
  const valid=new Set(['moonrise','midnight','ember','amethyst','eclipse']);
  function savedTheme(){try{const v=JSON.parse(localStorage.getItem('cryalune-appearance-v1')||'{}').theme;return valid.has(v)?v:'moonrise';}catch{return 'moonrise';}}
  let stack=null;
  function sync(){
    const view=document.querySelector('.main > .view:not([hidden])');
    if(!view)return;
    const route=view.dataset.view;
    const [section,theme]=routes[route]||['settings',savedTheme()];
    if(root.dataset.zentraSection!==section)root.dataset.zentraSection=section;
    if(root.dataset.crTheme!==theme)root.dataset.crTheme=theme;
    const subtab=route==='videos'?view.querySelector('[data-video-tab][aria-selected="true"]')?.dataset.videoTab:'';
  }
  // The old opaque logo is a fallback only until the uploaded transparent assets are present.
  if(mark){
    stack=document.createElement('span');
    stack.className='zentra-logo-stack';
    stack.setAttribute('aria-hidden','true');
    mark.before(stack);
    mark.classList.add('zentra-rail-logo','zentra-black-fallback');
    mark.dataset.logoColor='orange';
    stack.append(mark);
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
  document.querySelectorAll('[data-video-tab]').forEach(tab=>observer.observe(tab,{attributes:true,attributeFilter:['aria-selected']}));
  observer.observe(root,{attributes:true,attributeFilter:['data-cr-theme']});
  window.addEventListener('hashchange',()=>queueMicrotask(sync));
  window.addEventListener('DOMContentLoaded',sync,{once:true});
  sync();
})();
