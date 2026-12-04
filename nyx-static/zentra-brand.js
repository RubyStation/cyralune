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
  let last='', spinAnimation=null, stack=null;
  function spinLogo(){
    if(!stack || root.classList.contains('low-data-mode') || root.dataset.zsMotion==='off' || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    // A rapid second navigation continues from the current angle, without snapping backwards.
    const matrix=getComputedStyle(stack).transform;
    const m=matrix.startsWith('matrix(')?matrix.slice(7,-1).split(',').map(Number):null;
    const angle=m?((Math.atan2(m[1],m[0])*180/Math.PI+360)%360):0;
    spinAnimation?.cancel();
    const start=angle<.05||angle>359.95?0:angle;
    const end=start===0?360:720;
    spinAnimation=stack.animate([{transform:'rotate('+start+'deg)'},{transform:'rotate('+end+'deg)'}],{
      duration:start===0?(root.dataset.zsMotion==='reduced'?350:1000):Math.round((root.dataset.zsMotion==='reduced'?350:1000)*(end-start)/360),
      easing:'cubic-bezier(.2,.65,.25,1)'
    });
  }
  function sync(){
    const view=document.querySelector('.main > .view:not([hidden])');
    if(!view)return;
    const route=view.dataset.view;
    const [section,theme]=routes[route]||['settings',savedTheme()];
    if(root.dataset.zentraSection!==section)root.dataset.zentraSection=section;
    if(root.dataset.crTheme!==theme)root.dataset.crTheme=theme;
    const subtab=route==='videos'?view.querySelector('[data-video-tab][aria-selected="true"]')?.dataset.videoTab:'';
    const key=route+':'+(subtab||'');
    if(last && last!==key)spinLogo();
    last=key;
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
    for(const color of ['blue','white']){
      const layer=mark.cloneNode(false);
      layer.dataset.logoColor=color;
      stack.append(layer);
    }
    const asset=new Image();
    asset.onload=()=>{stack.querySelectorAll('img').forEach(layer=>{layer.src=asset.src;layer.classList.remove('zentra-black-fallback');});};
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