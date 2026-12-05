/* Ribbon Relay — permanent startup. Earlier intros archived. */
(() => {
  'use strict';
  const logoURL = './assets/zentra-logo.webp';
  const shell = document.querySelector('.app-shell');
  if (!shell) return;
  const variant={id:'ribbon-relay',duration:11.5};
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

  function launch(){
  if(document.getElementById('zentra-startup'))return 'An intro is already running.';
  if(blocked())return 'Full motion is required for the intro. Check Appearance and Low-Data Mode.';
  const duration=variant.duration,classic=false,blueprint=false,morph=true;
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
    try{motion=window.ZentraShapeMotion?.prepare(overlay,variant.id,duration)||null;}
    catch(error){
      paths.forEach((p,i)=>{p.setAttribute('d',originals[i]);p.removeAttribute('opacity');});
      stage.querySelector('.zs-motion-extras')?.remove();stage.querySelector('.zs-composition')?.remove();
      console.warn('Zentra shape preview unavailable; using assembly fallback.',error);
    }finally{stage.style.removeProperty('display');stage.style.removeProperty('visibility');}
    if(motion)overlay.classList.add('zs-original-motion');else overlay.classList.add('zs-morph-fallback');
  }
  const skip = overlay.querySelector('.zs-skip');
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
    if(motion){
      try{motion.draw(t);}catch(error){motion.dispose?.();motion=null;overlay.classList.remove('zs-original-motion');overlay.classList.add('zs-morph-fallback');console.warn('Shape animation stopped.',error);}
      if(motion){if(t<duration&&!ended)frame=requestAnimationFrame(recolor);return;}
    }
    // A staggered moving orange wash, not an instant color switch.
    gradients.forEach((stops,i) => stops.forEach((stop,j) => {
      const k=ease(Math.max(0,Math.min(1,(t-colorStart-i*.18-j*.20)/colorSpan)));
      const c=initial[i][j].map((v,ch)=>Math.round(v+(target[j][ch]-v)*k));
      stop.setAttribute('stop-color','rgb('+c.join(',')+')');
    }));
    if(t<(classic?4.1:8.65) && !ended) frame=requestAnimationFrame(recolor);
  }
  const handoffEvents=new AbortController();

  function finish() {
    if(ended)return;
    ended=true;motion?.dispose?.();clearTimeout(timer);clearTimeout(handoffTimer);cancelAnimationFrame(frame);handoffEvents.abort();
    document.removeEventListener('keydown',escape);
    document.dispatchEvent(new CustomEvent('zentra:intro-end'));
    overlay.remove();shell.inert=previousInert;
    if(prevFocus && prevFocus!==document.body && prevFocus.isConnected) prevFocus.focus({preventScroll:true});
  }
  function escape(e){if(e.key==='Escape'){e.preventDefault();finish();}}
  document.addEventListener('keydown',escape);
  skip.addEventListener('click',finish);
  overlay.addEventListener('animationend',e=>{if(e.target===overlay&&['zs-exit','zsb-exit','zsc-exit'].includes(e.animationName))finish();});
  function begin(){
    if(begun||ended)return;
    begun=true;
    entry.hidden=true;
    overlay.classList.remove('zs-waiting');
    start=performance.now();
    document.dispatchEvent(new CustomEvent('zentra:intro-start',{detail:{start}}));
    frame=requestAnimationFrame(recolor);
    timer=setTimeout(finish,Math.round(duration*1000+600));
    skip.focus({preventScroll:true});
  }
  enter.addEventListener('click',begin,{once:true});
  enter.focus({preventScroll:true});
  return '';
  }
  launch();
})();