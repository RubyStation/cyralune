/* Animate the existing transparent artwork without replacing it or its wordmark. */
(() => {
  'use strict';
  const root=document.documentElement;
  const home=document.querySelector('.zentra-home');
  const identity=home?.querySelector('.zentra-home-identity');
  const image=identity?.querySelector('.zentra-home-wordmark');
  if(!home||!identity||!image)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(any-pointer: fine)');
  const flow=document.createElement('div');
  flow.className='zentra-flow';
  flow.setAttribute('aria-hidden','true');
  flow.innerHTML='<div class="zentra-flow-field"><i class="zentra-flow-ribbon zentra-flow-orange"></i><i class="zentra-flow-ribbon zentra-flow-blue"></i><i class="zentra-flow-ribbon zentra-flow-white"></i></div>';
  home.prepend(flow);
  const field=flow.firstElementChild;
  const canvas=document.createElement('canvas');
  canvas.className='zentra-living-canvas';
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden=true;
  identity.append(canvas);
  const ctx=canvas.getContext('2d');
  let ring=null,center=null,eye=null,eyeBase=null;
  let ready=false,frame=0,lastTime=0,point=null;
  let fx=0,fy=0,px=0,py=0,angle=0,velocity=0;
  const W=596,H=301,CX=152,CY=158,SPLIT=298;
  const TAU=Math.PI*2;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function allowed(){
    return !home.hidden&&!document.hidden&&!reduced.matches&&!root.classList.contains('low-data-mode')&&!document.getElementById('zentra-startup');
  }
  function buffer(){
    const c=document.createElement('canvas');c.width=W;c.height=H;return c;
  }
  function radialMask(c,inner,outer,keep){
    const g=c.createRadialGradient(CX,CY,inner,CX,CY,outer);
    g.addColorStop(0,'#000');g.addColorStop(1,'transparent');
    c.globalCompositeOperation=keep?'destination-in':'destination-out';
    c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';
  }
  function prepare(){
    if(!ctx||image.naturalWidth!==W||image.naturalHeight!==H)return;
    // The approved 596x301 wordmark has an original pupil centered at (152,158).
    // Keep all artwork pixels intact; only the visible symbol is split into layers.
    canvas.width=W;canvas.height=H;
    ring=buffer();const r=ring.getContext('2d');
    r.drawImage(image,0,0,SPLIT,H,0,0,SPLIT,H);
    radialMask(r,57,67,false);
    center=buffer();const c=center.getContext('2d');c.drawImage(image,0,0);
    radialMask(c,57,67,true);
    eye=buffer();const e=eye.getContext('2d');e.drawImage(image,0,0);
    radialMask(e,41,47,true);
    // Dark iris backing covers the old specular highlight while the original
    // pupil moves a few pixels, preserving its own shape and reflections.
    eyeBase=buffer();const b=eyeBase.getContext('2d');
    const g=b.createRadialGradient(CX,CY,0,CX,CY,49);
    g.addColorStop(0,'#050506');g.addColorStop(.77,'#080809');
    g.addColorStop(.89,'#181316');g.addColorStop(1,'rgba(22,16,15,0)');
    b.fillStyle=g;b.fillRect(CX-49,CY-49,98,98);
    ready=true;
  }
  function restore(){
    canvas.hidden=true;image.classList.remove('zentra-live-active');
  }
  function layout(){
    const r=image.getBoundingClientRect(),parent=identity.getBoundingClientRect();
    if(!r.width||!r.height)return null;
    Object.assign(canvas.style,{left:(r.left-parent.left)+'px',top:(r.top-parent.top)+'px',width:r.width+'px',height:r.height+'px'});
    return r;
  }
  function paint(r){
    if(!ready||!r)return;
    if(Math.abs(px)+Math.abs(py)<.04 && Math.abs(angle)<.001){restore();return;}
    ctx.clearRect(0,0,W,H);
    // Draw text exactly as supplied, with no transform.
    ctx.drawImage(image,SPLIT,0,W-SPLIT,H,SPLIT,0,W-SPLIT,H);
    ctx.save();ctx.beginPath();ctx.rect(0,0,SPLIT,H);ctx.clip();
    ctx.translate(CX,CY);ctx.rotate(angle);ctx.translate(-CX,-CY);
    ctx.drawImage(ring,0,0);ctx.restore();
    ctx.drawImage(center,0,0);
    if(Math.abs(px)+Math.abs(py)>.04){
      ctx.drawImage(eyeBase,0,0);
      ctx.drawImage(eye,px,py);
    }
    canvas.hidden=false;image.classList.add('zentra-live-active');
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;lastTime=0;point=null;
    fx=fy=px=py=angle=velocity=0;
    field.style.setProperty('--zf-x','0px');field.style.setProperty('--zf-y','0px');
    restore();
  }
  function tick(now){
    frame=0;
    if(!allowed()){stop();return;}
    const dt=lastTime?Math.min(40,now-lastTime):16.67;
    lastTime=now;
    const k=1-Math.exp(-dt/110);
    const hr=home.getBoundingClientRect();
    const r=ready?layout():null;
    let tx=0,ty=0,ex=0,ey=0,hover=false;
    if(point){
      tx=clamp((point.x-hr.left-hr.width/2)/Math.max(1,hr.width/2),-1,1)*36;
      ty=clamp((point.y-hr.top-hr.height/2)/Math.max(1,hr.height/2),-1,1)*24;
      if(r){
        const x=(point.x-r.left)*W/r.width,y=(point.y-r.top)*H/r.height;
        const dx=x-CX,dy=y-CY,dist=Math.hypot(dx,dy);
        ex=dx/Math.max(90,dist)*4.3;ey=dy/Math.max(90,dist)*4.3;
        hover=dist<130;
      }
    }
    fx+=(tx-fx)*k;fy+=(ty-fy)*k;px+=(ex-px)*k;py+=(ey-py)*k;
    field.style.setProperty('--zf-x',fx.toFixed(2)+'px');
    field.style.setProperty('--zf-y',fy.toFixed(2)+'px');
    // Slow continuous turn on hover; glide forward to the original orientation on exit.
    if(hover){
      velocity+=(TAU/7000-velocity)*k;
      angle=(angle+velocity*dt)%TAU;
    }else{
      velocity+=(0-velocity)*k;
      if(angle>.001){
        angle+=(TAU-angle)*(1-Math.exp(-dt/290));
        if(TAU-angle<.005)angle=0;
      }
    }
    paint(r);
    if(hover||Math.abs(tx-fx)+Math.abs(ty-fy)+Math.abs(ex-px)+Math.abs(ey-py)>.035||angle>.001){
      frame=requestAnimationFrame(tick);
    }else{
      lastTime=0;
      if(!point){px=py=0;restore();}
    }
  }
  function wake(){if(!frame&&allowed())frame=requestAnimationFrame(tick);}
  home.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||!fine.matches||!allowed())return;
    point={x:event.clientX,y:event.clientY};wake();
  },{passive:true});
  home.addEventListener('pointerleave',()=>{point=null;wake();},{passive:true});
  image.addEventListener('load',prepare);
  if(image.complete&&image.naturalWidth)prepare();
  new MutationObserver(()=>{if(!allowed())stop();}).observe(home,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(()=>{if(!allowed())stop();}).observe(root,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  reduced.addEventListener?.('change',stop);
  fine.addEventListener?.('change',stop);
  window.addEventListener('blur',stop);
  window.addEventListener('resize',()=>{if(!canvas.hidden)layout();},{passive:true});
})();