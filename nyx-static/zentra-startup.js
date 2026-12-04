/* Startup Studio II — Blueprint is the default, with Classic and eight geometric experiments. */
(() => {
  'use strict';
  const logoURL = './assets/zentra-logo.webp';
  const shell = document.querySelector('.app-shell');
  if (!shell) return;
  const variants=[
    {id:'blueprint',name:'Blueprint',duration:13,description:'The current traced logo, snap, three colors and orange reveal.'},
    {id:'classic',name:'Classic',duration:6.3,description:'The original Zentra entrance.'},
    {id:'fusion',name:'Fusion',duration:13,description:'Three circles merge and reshape into the emblem.'},
    {id:'echo',name:'Echo',duration:13,description:'Expanding rings bend into the three crescents.'},
    {id:'origami',name:'Origami',duration:13,description:'Angular sheets fold, then unfold into smooth curves.'},
    {id:'metamorphosis',name:'Metamorphosis',duration:13,description:'Elongated shapes stretch and curl into the emblem.'},
    {id:'replication',name:'Replication',duration:13,description:'One crescent duplicates, separates and reshapes.'},
    {id:'mosaic',name:'Mosaic',duration:13,description:'Twelve tiles gather into three continuous shapes.'},
    {id:'negative-space',name:'Negative Space',duration:13,description:'Moving cutouts carve the logo from a solid orange disk.'},
    {id:'aperture',name:'Aperture',duration:13,description:'Three curved blades open to reveal the pupil.'}
  ];
  const key='zentra-startup-studio-v2';
  function selected(){try{return variants.find(v=>v.id===localStorage.getItem(key))||variants[0];}catch{return variants[0];}}
  function blocked(){return matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('low-data-mode')||['reduced','off'].includes(document.documentElement.dataset.zsMotion);}
  const css = document.createElement('style');
  css.textContent = [
    '.zentra-official-logo{object-fit:contain;border-radius:12%;filter:none!important}',
    '#zentra-startup{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;overflow:hidden;isolation:isolate;--zs-size:clamp(150px,38vw,330px);--zs-duration:6.3s}',
    '#zentra-startup .zs-stage{position:absolute;inset:0;pointer-events:none}',
    '#zentra-startup .zs-mark{position:absolute;left:50%;top:50%;width:var(--zs-size);height:var(--zs-size);margin:calc(var(--zs-size)/-2) 0 0 calc(var(--zs-size)/-2);animation:zs-shift 6.3s both;will-change:transform}',
    '#zentra-startup .zs-art{position:absolute;inset:0;width:100%;height:100%;overflow:visible;animation:zs-pop 6.3s both;will-change:transform}',
    '#zentra-startup .zs-arc{transform-box:view-box;transform-origin:50% 50%;opacity:0;animation:zs-assemble 2.1s cubic-bezier(.18,.72,.22,1) both;animation-delay:var(--delay);will-change:transform,opacity}',
    '#zentra-startup .zs-pupil{transform-box:view-box;transform-origin:49.76% 48.5%;animation:zs-pupil 6.3s both}',
    '#zentra-startup .zs-vector{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '#zentra-startup.zs-ready .zs-vector{animation:zs-vector-out 6.3s both}',
    '#zentra-startup .zs-final{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0}',
    '#zentra-startup.zs-ready .zs-final{animation:zs-final-in 6.3s both}',
    '#zentra-startup .zs-word{position:absolute;left:calc(50% + 6px);top:50%;transform:translateY(-50%);font:700 clamp(21px,6vw,65px)/1.1 system-ui,sans-serif;letter-spacing:.09em;white-space:nowrap;opacity:0;mask-image:linear-gradient(90deg,#000 0%,#000 40%,transparent 60%,transparent 100%);mask-size:300% 100%;mask-position:100% 0;animation:zs-word 6.3s ease both}',
    '#zentra-startup .zs-skip{position:absolute;right:24px;bottom:24px;padding:10px 16px;border:1px solid #ffffff35;border-radius:999px;background:#171717;color:#eee;font:500 13px system-ui;cursor:pointer}',
    '#zentra-startup .zs-skip:focus-visible{outline:2px solid #ff9a39;outline-offset:4px}',
    '#zentra-startup{animation:zs-exit 6.3s linear both}',
    '#zentra-startup.zs-waiting{animation:none}',
    '#zentra-startup.zs-waiting .zs-stage{display:none}',
    '#zentra-startup .zs-entry{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 42%,#24170d 0%,#101013 34%,#050506 68%);text-align:center;font-family:system-ui,sans-serif}',
    '#zentra-startup .zs-entry[hidden]{display:none!important}',
    '#zentra-startup .zs-entry img{width:clamp(100px,23vw,180px);height:clamp(100px,23vw,180px);object-fit:contain;filter:drop-shadow(0 0 22px #ff921f22)}',
    '#zentra-startup .zs-entry strong{font-size:clamp(22px,4vw,32px);letter-spacing:.22em;font-weight:650}',
    '#zentra-startup .zs-entry small{color:#aaaab4;font-size:12px;letter-spacing:.06em}',
    '#zentra-startup .zs-enter{display:flex;align-items:center;justify-content:space-between;gap:44px;min-width:min(240px,75vw);padding:15px 20px;border:1px solid #ffb15b66;border-radius:14px;background:linear-gradient(135deg,#ffb65c,#ff8625);color:#17100b;font:650 14px system-ui;cursor:pointer;box-shadow:0 6px 30px #ff921f25;transition:transform .18s,box-shadow .18s}',
    '#zentra-startup .zs-enter:hover{transform:translateY(-2px);box-shadow:0 8px 34px #ff921f50}',
    '#zentra-startup .zs-enter:active{transform:scale(.98)}',
    '#zentra-startup .zs-enter:focus-visible{outline:2px solid #fff;outline-offset:5px}',
    '#zentra-startup .zs-enter svg{width:20px;height:20px;flex:none}',
    '#zentra-startup.zs-waiting .zs-skip{background:#ffffff09;color:#a9a9b0}',
    '@keyframes zs-assemble{0%{opacity:0;transform:translate(var(--dx),-110vh) rotate(var(--twist)) scale(.065)}12%{opacity:1}45%{transform:translate(var(--dx),-18%) rotate(var(--twist)) scale(.15)}80%{transform:translate(0,0) rotate(-12deg) scale(.95)}100%{opacity:1;transform:translate(0,0) rotate(0) scale(1)}}',
    '@keyframes zs-pupil{0%,32%{opacity:0;transform:scale(.15)}43%{opacity:1;transform:scale(1.08)}48%,100%{opacity:1;transform:scale(1)}}',
    '@keyframes zs-pop{0%,55%{transform:scale(1)}61%{transform:scale(1.075)}68%,100%{transform:scale(1)}}',
    '@keyframes zs-shift{0%,65%{transform:translateX(0)}77%,100%{transform:translateX(calc(var(--zs-size)*-.45))}}',
    '@keyframes zs-vector-out{0%,57%{opacity:1}65%,100%{opacity:0}}',
    '@keyframes zs-final-in{0%,57%{opacity:0}65%,100%{opacity:1}}',
    '@keyframes zs-word{0%,70%{opacity:0;mask-position:100% 0}73%{opacity:1}87%,100%{opacity:1;mask-position:0% 0}}',
    '@keyframes zs-exit{0%,88%{opacity:1}100%{opacity:0;visibility:hidden}}',
    '@media(max-width:450px){#zentra-startup{--zs-size:40vw}#zentra-startup .zs-word{letter-spacing:.06em}}'
  ].join('\n');
  document.head.append(css);

  function launch(variant=selected(),preview=false){
  if(document.getElementById('zentra-startup'))return 'An intro is already running.';
  if(blocked())return 'Full motion is required for the intro. Check Appearance and Low-Data Mode.';
  const duration=variant.duration,classic=variant.id==='classic',blueprint=variant.id==='blueprint',morph=!classic&&!blueprint;
  let overlay;
  const image = new Image();
  image.onload = () => {
    overlay?.classList.add('zs-ready');
  };
  image.src = logoURL;

  overlay = document.createElement('div');
  overlay.id = 'zentra-startup';
  overlay.dataset.variant=variant.id;
  overlay.style.setProperty('--zs-duration',duration+'s');
  if(!classic)overlay.classList.add('zs-variant');
  if(morph)overlay.classList.add('zs-morph');
  overlay.classList.add('zs-waiting');
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','Zentra startup');
  overlay.innerHTML = '<div class="zs-stage" aria-hidden="true"><div class="zs-mark"><div class="zs-art">' +
    '<svg class="zs-vector" viewBox="0 0 1254 1254" xmlns="http://www.w3.org/2000/svg">' +
    '<defs>' +
    '<filter id="zs-glow" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="19" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<linearGradient id="zs-color0" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffb42a"/><stop offset="100%" stop-color="#ff6900"/></linearGradient>' +
    '<linearGradient id="zs-color1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6bd7ff"/><stop offset="100%" stop-color="#087bea"/></linearGradient>' +
    '<linearGradient id="zs-color2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#dbe4f1"/></linearGradient>' +
    '<linearGradient id="zs-sweep" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffb42a"/><stop offset="100%" stop-color="#ff6900"/></linearGradient>' +
    '<radialGradient id="zs-orb"><stop offset="70%" stop-color="#010101"/><stop offset="94%" stop-color="#060606"/><stop offset="100%" stop-color="#606068"/></radialGradient>' +
    '</defs>' +
    '<g class="zs-arc" style="--dx:-32%;--twist:-45deg;--delay:0s"><path fill="url(#zs-color0)" filter="url(#zs-glow)" d="M1000 354C920 194 794 116 630 123 368 120 154 325 152 570 151 629 165 689 190 737 164 612 240 486 361 387 551 228 835 192 1000 354Z"/></g>' +
    '<g class="zs-arc" style="--dx:32%;--twist:45deg;--delay:.06s"><path fill="url(#zs-color1)" filter="url(#zs-glow)" d="M502 378C690 252 887 308 995 449 1142 639 1067 841 917 962 793 1062 618 1083 475 1025 663 1065 853 916 890 743 943 507 746 293 502 378Z"/></g>' +
    '<g class="zs-arc" style="--dx:0%;--twist:15deg;--delay:.12s"><path fill="url(#zs-color2)" filter="url(#zs-glow)" d="M400 443C267 625 414 845 597 874 684 888 761 855 820 819 720 958 574 1015 441 966 238 899 200 690 400 443Z"/></g>' +
    '<g class="zs-pupil"><circle cx="624" cy="608" r="165" fill="url(#zs-orb)" stroke="#8c8b91" stroke-width="3"/><path d="M663 490Q711 508 739 557" fill="none" stroke="white" stroke-width="27" stroke-linecap="round"/><circle cx="752" cy="596" r="12" fill="white"/></g></svg>' +
    '<img class="zs-final" src="'+logoURL+'" alt="" decoding="async"></div></div><div class="zs-word">ZENTRA</div></div>' +
    '<div class="zs-entry"><img src="./assets/zentra-mark-transparent.png" alt="" width="180" height="180"><strong>ZENTRA</strong><small>Everything. In one rotation.</small><button type="button" class="zs-enter" aria-label="Enter Zentra and start introduction"><span>Enter Zentra</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button></div>' +
    '<button type="button" class="zs-skip">Skip intro</button>';
  const art=overlay.querySelector('.zs-art');
  if(blueprint)[...art.querySelectorAll('.zs-arc')].forEach((arc,i)=>{
    arc.style.setProperty('--i',i);
    const path=arc.querySelector('path');
    path.classList.add('zs-drawn-fill');
    const outline=path.cloneNode(false);
    outline.classList.remove('zs-drawn-fill');outline.classList.add('zs-outline');
    outline.removeAttribute('filter');outline.setAttribute('fill','none');outline.setAttribute('pathLength','1');
    arc.append(outline);
  });
  const prevFocus = document.activeElement;
  const previousInert = shell.inert;
  shell.inert = true;
  document.body.append(overlay);
  if (image.complete && image.naturalWidth) overlay.classList.add('zs-ready');
  let motion=null;
  if(morph){
    // SVG geometry APIs may require a rendered element. Measure invisibly.
    const stage=overlay.querySelector('.zs-stage');
    stage.style.display='block';stage.style.visibility='hidden';
    const paths=[...stage.querySelectorAll('.zs-arc > path')],originals=paths.map(p=>p.getAttribute('d'));
    try{motion=window.ZentraShapeMotion?.prepare(overlay,variant.id)||null;}
    catch(error){
      paths.forEach((p,i)=>{p.setAttribute('d',originals[i]);p.removeAttribute('opacity');});
      stage.querySelector('.zs-motion-extras')?.remove();
      console.warn('Zentra shape preview unavailable; using assembly fallback.',error);
    }finally{stage.style.removeProperty('display');stage.style.removeProperty('visibility');}
    if(!motion)overlay.classList.add('zs-morph-fallback');
  }
  const skip = overlay.querySelector('.zs-skip');
  if(preview)skip.textContent='Close preview';
  const enter=overlay.querySelector('.zs-enter');
  const entry=overlay.querySelector('.zs-entry');
  const enterImage=entry.querySelector('img');
  enterImage.addEventListener('error',()=>{if(!enterImage.src.endsWith('/zentra-logo.webp'))enterImage.src=logoURL;});
  if(enterImage.complete&&!enterImage.naturalWidth)enterImage.src=logoURL;
  let frame = 0, timer = 0, handoffTimer = 0, ended = false, begun = false, start = 0;
  const gradients = [1,2].map(i => overlay.querySelector('#zs-color'+i).querySelectorAll('stop'));
  const initial = [[[107,215,255],[8,123,234]],[[255,255,255],[219,228,241]]];
  const target = [[255,180,42],[255,105,0]];
  const ease = t => t*t*(3-2*t);
  function recolor(now) {
    const t=(now-start)/1000;
    const colorStart=classic?2.65:6.15;
    const colorSpan=classic?.72:2.0;
    if(motion)try{motion.draw(t);}catch(error){motion=null;overlay.classList.add('zs-morph-fallback');console.warn('Shape animation stopped.',error);}
    // A staggered moving orange wash, not an instant color switch.
    gradients.forEach((stops,i) => stops.forEach((stop,j) => {
      const k=ease(Math.max(0,Math.min(1,(t-colorStart-i*.18-j*.20)/colorSpan)));
      const c=initial[i][j].map((v,ch)=>Math.round(v+(target[j][ch]-v)*k));
      stop.setAttribute('stop-color','rgb('+c.join(',')+')');
    }));
    if(t<(classic?4.1:8.65) && !ended) frame=requestAnimationFrame(recolor);
  }
  // Use the very same transparent image the home page displays, at its actual
  // responsive screen coordinates. No separate font or approximate landing point.
  function alignHomeWordmark(){
    if(ended)return;
    const home=document.querySelector('.zentra-home:not([hidden])');
    const destination=home?.querySelector('.zentra-home-wordmark:not([hidden])');
    if(preview||!destination?.complete||!destination.naturalWidth)return;
    const rect=destination.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    const stage=overlay.querySelector('.zs-stage');
    const mark=stage.querySelector('.zs-mark');
    const art=stage.querySelector('.zs-art');
    const current=art.getBoundingClientRect();

    // The approved wordmark has its symbol in the left half. Match its visible
    // diameter and center to the assembled startup artwork before the glide.
    const initialWidth=Math.min(current.width*.74/.414,Math.max(1,innerWidth-24));
    const initialHeight=initialWidth*rect.height/rect.width;
    const initialLeft=Math.max(12,Math.min(current.left+current.width*.50-initialWidth*.25,innerWidth-initialWidth-12));
    const initialTop=current.top+current.height*.475-initialHeight*.50;
    const scale=initialWidth/rect.width;
    const origin='translate('+(initialLeft-rect.left)+'px,'+(initialTop-rect.top)+'px) scale('+scale+')';
    const lockup=document.createElement('div');
    lockup.setAttribute('aria-hidden','true');
    Object.assign(lockup.style,{
      position:'absolute',left:rect.left+'px',top:rect.top+'px',
      width:rect.width+'px',height:rect.height+'px',pointerEvents:'none',
      transformOrigin:'0 0',zIndex:'1',opacity:'1',transform:origin
    });
    function layer(clip){
      const img=document.createElement('img');
      img.src=destination.currentSrc||destination.src;
      img.alt='';
      Object.assign(img.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',clipPath:clip});
      lockup.append(img);
      return img;
    }
    const symbol=layer('inset(0 50% 0 0)');
    const text=layer('inset(0 0 0 50%)');
    text.style.maskImage='linear-gradient(90deg,#000 0%,#000 42%,transparent 58%,transparent 100%)';
    text.style.maskSize='300% 100%';text.style.maskPosition='100% 0';
    overlay.append(lockup);
    // Freeze the assembled symbol at the handoff point and replace it gently.
    const transform=getComputedStyle(mark).transform;
    mark.style.animation='none';
    mark.style.transform=transform;
    const artTransform=getComputedStyle(art).transform;
    art.style.animation='none';
    art.style.transform=artTransform;
    stage.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards',easing:'ease-out'});
    symbol.animate([{opacity:0},{opacity:1}],{duration:260,fill:'both',easing:'ease-out'});
    text.animate([
      {maskPosition:'100% 0',opacity:0},
      {maskPosition:'0% 0',opacity:1}
    ],{delay:120,duration:1250,fill:'both',easing:'ease-in-out'});
    lockup.animate([
      {transform:origin},
      {transform:'translate(0px,0px) scale(1)'}
    ],{delay:1500,duration:1500,fill:'both',easing:'cubic-bezier(.22,.7,.24,1)'});
    // Re-measure on resize, including a resized Chromebook window. The final
    // overlay and homepage share an identical image box during the fade.
    const realign=()=>{
      const next=destination.getBoundingClientRect();
      if(!next.width||!next.height)return;
      Object.assign(lockup.style,{left:next.left+'px',top:next.top+'px',width:next.width+'px',height:next.height+'px'});
    };
    window.addEventListener('resize',realign,{signal:handoffEvents.signal});
    setTimeout(()=>{if(!ended)realign();},3050);
  }
  function classicHandoff(){
    if(ended)return;
    const home=document.querySelector('.zentra-home:not([hidden])');
    const destination=home?.querySelector('.zentra-home-wordmark:not([hidden])');
    if(!destination?.complete || !destination.naturalWidth)return;
    const rect=destination.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    const stage=overlay.querySelector('.zs-stage');
    const mark=stage.querySelector('.zs-mark');
    const art=stage.querySelector('.zs-art');
    const current=art.getBoundingClientRect();

    // The approved wordmark has its symbol in the left half. Match its visible
    // diameter and center to the assembled startup artwork before the glide.
    const initialWidth=current.width*.74/.414;
    const initialHeight=initialWidth*rect.height/rect.width;
    const initialLeft=current.left+current.width*.50-initialWidth*.25;
    const initialTop=current.top+current.height*.475-initialHeight*.50;
    const scale=initialWidth/rect.width;
    const lockup=document.createElement('div');
    lockup.setAttribute('aria-hidden','true');
    Object.assign(lockup.style,{
      position:'absolute',left:rect.left+'px',top:rect.top+'px',
      width:rect.width+'px',height:rect.height+'px',pointerEvents:'none',
      transformOrigin:'0 0',zIndex:'1',opacity:'1'
    });
    function layer(clip){
      const img=document.createElement('img');
      img.src=destination.currentSrc||destination.src;
      img.alt='';
      Object.assign(img.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',clipPath:clip});
      lockup.append(img);
      return img;
    }
    const symbol=layer('inset(0 50% 0 0)');
    const text=layer('inset(0 0 0 50%)');
    overlay.append(lockup);
    // Freeze the assembled symbol at the handoff point and replace it gently.
    const transform=getComputedStyle(mark).transform;
    mark.style.animation='none';
    mark.style.transform=transform;
    const artTransform=getComputedStyle(art).transform;
    art.style.animation='none';
    art.style.transform=artTransform;
    stage.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards',easing:'ease-out'});
    symbol.animate([{opacity:0},{opacity:1}],{duration:260,fill:'both',easing:'ease-out'});
    lockup.animate([
      {transform:'translate('+(initialLeft-rect.left)+'px,'+(initialTop-rect.top)+'px) scale('+scale+')'},
      {transform:'translate(0px,0px) scale(1)'}
    ],{duration:1250,fill:'both',easing:'cubic-bezier(.22,.7,.24,1)'});
    text.animate([
      {clipPath:'inset(0 50% 0 50%)',opacity:0},
      {clipPath:'inset(0 0% 0 50%)',opacity:1}
    ],{delay:260,duration:970,fill:'both',easing:'ease-out'});
    // Re-measure on resize, including a resized Chromebook window. The final
    // overlay and homepage share an identical image box during the fade.
    const realign=()=>{
      const next=destination.getBoundingClientRect();
      if(!next.width||!next.height)return;
      Object.assign(lockup.style,{left:next.left+'px',top:next.top+'px',width:next.width+'px',height:next.height+'px'});
    };
    window.addEventListener('resize',realign,{signal:handoffEvents.signal});
    setTimeout(()=>{if(!ended)realign();},1280);
  }
  const handoffEvents=new AbortController();

  function finish() {
    if(ended)return;
    ended=true;clearTimeout(timer);clearTimeout(handoffTimer);cancelAnimationFrame(frame);handoffEvents.abort();
    document.removeEventListener('keydown',escape);
    document.dispatchEvent(new CustomEvent('zentra:intro-end'));
    overlay.remove();shell.inert=previousInert;
    if(prevFocus && prevFocus!==document.body && prevFocus.isConnected) prevFocus.focus({preventScroll:true});
  }
  function escape(e){if(e.key==='Escape'){e.preventDefault();finish();}}
  document.addEventListener('keydown',escape);
  skip.addEventListener('click',finish);
  overlay.addEventListener('animationend',e=>{if(e.target===overlay&&['zs-exit','zsb-exit'].includes(e.animationName))finish();});
  function begin(){
    if(begun||ended)return;
    begun=true;
    entry.hidden=true;
    overlay.classList.remove('zs-waiting');
    start=performance.now();
    // Start audio synchronously within the trusted click, not a timer or promise.
    document.dispatchEvent(new CustomEvent('zentra:intro-start',{detail:{start}}));
    frame=requestAnimationFrame(recolor);
    if(!preview&&!classic)handoffTimer=setTimeout(alignHomeWordmark,9000);
    if(!preview&&classic)handoffTimer=setTimeout(classicHandoff,4130);
    timer=setTimeout(finish,Math.round(duration*1000+600));
    skip.focus({preventScroll:true});
  }
  enter.addEventListener('click',begin,{once:true});
  document.dispatchEvent(new CustomEvent('zentra:intro-ready'));
  if(preview)begin();else enter.focus({preventScroll:true});
  return '';
  }
  const list=document.querySelector('#zs-intro-list'),notice=document.querySelector('#zs-intro-status');
  function draw(){
    if(!list)return;
    list.replaceChildren();
    const chosen=selected();
    for(const v of variants){
      const card=document.createElement('article');card.className='glass settings-card zs-intro-card';card.dataset.selected=String(chosen.id===v.id);
      const title=document.createElement('h3');title.textContent=v.name;
      const meta=document.createElement('p');meta.className='zs-intro-meta';meta.textContent=v.duration+' seconds'+(chosen.id===v.id?' · Selected':'');
      const desc=document.createElement('p');desc.className='muted';desc.textContent=v.description;
      const actions=document.createElement('div');actions.className='button-row';
      const play=document.createElement('button');play.className='button';play.type='button';play.textContent='Preview';play.onclick=()=>{const error=launch(v,true);if(notice)notice.textContent=error||'Previewing '+v.name+'. Selection unchanged.';};
      const use=document.createElement('button');use.className='button zs-primary';use.type='button';use.textContent=chosen.id===v.id?'Selected':'Use this intro';use.disabled=chosen.id===v.id;
      use.onclick=()=>{try{localStorage.setItem(key,v.id);draw();if(notice)notice.textContent=v.name+' will play on your next visit.';list.querySelector('[data-selected="true"] button')?.focus();}catch{if(notice)notice.textContent='Could not save your selection.';}};
      actions.append(play,use);card.append(title,meta,desc,actions);list.append(card);
    }
  }
  document.querySelector('#zs-intro-reset')?.addEventListener('click',()=>{try{localStorage.removeItem(key);draw();if(notice)notice.textContent='Blueprint restored.';}catch{if(notice)notice.textContent='Could not save your selection.';}});
  draw();launch();
})();