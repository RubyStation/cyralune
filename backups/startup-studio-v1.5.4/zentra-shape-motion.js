/* Startup Studio III — four independent compositions using actual Zentra artwork.
   Each runs once. No inherited assembly, snap, or looping finale. */
(() => {
'use strict';
const NS='http://www.w3.org/2000/svg', W=1254, CX=624,CY=608;
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const phase=(t,a,b)=>ease((t-a)/(b-a));
const lerp=(a,b,u)=>a+(b-a)*u;
const make=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(parent)parent.append(n);return n;};
const set=(n,k,v)=>n.setAttribute(k,String(v));
const opacity=(n,v)=>set(n,'opacity',clamp(v));
const artURL='./assets/zentra-mark-transparent.png';
const hues=['#ff9a39','#4caeff','#edf1f5'];
function prepare(overlay,id,duration){
 const base=overlay.querySelector('.zs-vector');
 const shapes=[...base.querySelectorAll('.zs-arc > path')].map(p=>p.getAttribute('d'));
 if(shapes.length!==3)throw Error('Missing Zentra contours');
 const stage=overlay.querySelector('.zs-stage');
 const custom=document.createElement('div');custom.className='zs-composition';
 const svg=make('svg',{viewBox:'0 0 1254 1254','aria-hidden':'true',overflow:'visible'},custom);
 const defs=make('defs',{},svg);
 const work=make('g',{},svg);
 const official=make('image',{href:artURL,x:0,y:0,width:W,height:W,preserveAspectRatio:'xMidYMid meet',opacity:0},svg);
 const word=document.createElement('div');word.className='zs-composition-word';word.textContent='ZENTRA';custom.append(word);
 stage.append(custom);
 let loaded=false,failed=false;
 const probe=new Image();probe.onload=()=>{loaded=true;};probe.onerror=()=>{failed=true;};probe.src=artURL;
 if(probe.complete&&probe.naturalWidth)loaded=true;
 const fallback=make('g',{opacity:0},svg);
 shapes.forEach((d,i)=>make('path',{d,fill:i===0?'#ff9c39':'#ff8422'},fallback));
 make('circle',{cx:CX,cy:CY,r:165,fill:'#090909',stroke:'#666','stroke-width':3},fallback);
 make('path',{d:'M663 490Q711 508 739 557',stroke:'white','stroke-width':23,'stroke-linecap':'round',fill:'none'},fallback);
 function finalMark(v){opacity(official,loaded&&!failed?v:0);opacity(fallback,loaded&&!failed?0:v);}
 function wordmark(v,transform='none'){word.style.opacity=String(clamp(v));word.style.transform=transform;}
 const art=(parent,colors=hues)=>{const g=make('g',{},parent);shapes.forEach((d,i)=>make('path',{d,fill:colors[i]},g));make('circle',{cx:CX,cy:CY,r:165,fill:'#080808',stroke:'#666','stroke-width':3},g);make('path',{d:'M663 490Q711 508 739 557',fill:'none',stroke:'white','stroke-width':23,'stroke-linecap':'round'},g);return g;};
 let draw;
 if(id==='ribbon-relay'){
  // A travelling band grows directly INSIDE the real crescent silhouettes.
  // Wide stroke masks reveal filled material, not traced outlines.
  const routes=[
   'M190 710 C135 460 330 170 625 173 C770 157 914 233 997 354',
   'M502 378 C786 255 1010 431 1025 650 C1050 870 807 1092 475 1025',
   'M400 443 C220 667 350 923 522 935 C640 955 758 887 820 819'
  ];
  const ribbons=shapes.map((d,i)=>{
   const m=make('mask',{id:'zsr-mask-'+i,maskUnits:'userSpaceOnUse',x:0,y:0,width:W,height:W},defs);
   const trace=make('path',{d:routes[i],fill:'none',stroke:'white','stroke-linecap':'round','stroke-linejoin':'round','pathLength':1,'stroke-dasharray':'1 1','stroke-dashoffset':1,'stroke-width':14},m);
   const p=make('path',{d,fill:hues[i],mask:'url(#zsr-mask-'+i+')'},work);
   const tip=make('path',{d:routes[i],fill:'none',stroke:hues[i],'stroke-width':11,'stroke-linecap':'round',pathLength:1,'stroke-dasharray':'.065 1','stroke-dashoffset':.065,opacity:0},work);
   return {trace,p,tip};
  });
  const pupil=make('circle',{cx:CX,cy:CY,r:0,fill:'#090909',stroke:'#777','stroke-width':3},work);
  draw=t=>{
   ribbons.forEach(({trace,p,tip},i)=>{
    const start=.15+i*.86,u=phase(t,start,start+2.5),width=phase(t,start+.25,start+1.85);
    set(trace,'stroke-dashoffset',1-u);set(trace,'stroke-width',lerp(12,520,width));
    opacity(p,phase(t,start,start+.35));
    set(tip,'stroke-dashoffset',-.94*u);opacity(tip,phase(t,start,start+.35)*(1-phase(t,start+1.4,start+2.55))*.9);
   });
   set(pupil,'r',165*phase(t,3.2,4.7));
   const v=phase(t,5.1,6.65);opacity(work,1-v);finalMark(v);
   wordmark(phase(t,6.55,7.7),'translateY('+lerp(9,0,phase(t,6.55,7.7))+'px)');
  };
 }else if(id==='foldfield'){
  // Nine connected horizontal fields unfold like an accordion; the artwork
  // is present from frame one and every field contains its actual portion.
  const full=art(defs);set(full,'id','zsf-art');
  const slices=Array.from({length:9},(_,i)=>{
   const y=i*W/9,h=W/9+.8,clip=make('clipPath',{id:'zsf-clip-'+i,clipPathUnits:'userSpaceOnUse'},defs);
   make('rect',{x:0,y,width:W,height:h},clip);
   const row=make('g',{},work),inner=make('g',{'clip-path':'url(#zsf-clip-'+i+')'},row);
   make('use',{href:'#zsf-art'},inner);
   return {row,y,h};
  });
  draw=t=>{
   slices.forEach(({row,y,h},i)=>{
    const order=Math.abs(i-4),a=.25+order*.31,u=phase(t,a,a+2.9);
    const sy=lerp(.055,1,u),shift=(i%2?1:-1)*lerp(340,0,u);
    const center=y+h/2,cy=CY+(center-CY)*lerp(.13,1,u);
    set(row,'transform','translate('+shift+' '+cy+') scale('+lerp(.82,1,u)+' '+sy+') translate(0 '+(-center)+')');
    opacity(row,phase(t,a,a+.38));
   });
   const v=phase(t,4.8,6.1);opacity(work,1-v);finalMark(v);
   wordmark(phase(t,5.55,6.85),'scaleX('+lerp(.82,1,phase(t,5.55,6.85))+')');
  };
 }else if(id==='counterform'){
  // The logo is revealed by material removal: an actual negative silhouette
  // is subtracted from a solid disk. No fake crescents morph in afterwards.
  const mask=make('mask',{id:'zsc-negative',maskUnits:'userSpaceOnUse',x:0,y:0,width:W,height:W},defs);
  make('rect',{width:W,height:W,fill:'white'},mask);
  const clip=make('clipPath',{id:'zsc-sweep',clipPathUnits:'userSpaceOnUse'},defs);
  const sweep=make('rect',{x:-500,y:-900,width:0,height:3054,transform:'rotate(-25 624 608)'},clip);
  const cut=make('g',{'clip-path':'url(#zsc-sweep)'},mask);
  make('rect',{width:W,height:W,fill:'black'},cut);
  shapes.forEach(d=>make('path',{d,fill:'white'},cut));
  const under=art(work,['#ff9c39','#ff9c39','#ff9c39']);opacity(under,0);
  const disk=make('circle',{cx:CX,cy:CY,r:0,fill:'#ff9c39',mask:'url(#zsc-negative)'},work);
  const eye=make('circle',{cx:CX,cy:CY,r:0,fill:'#000'},work);
  draw=t=>{
   set(disk,'r',lerp(0,535,phase(t,.1,1.05)));
   // Sweep subtracts all negative space from the disk; full logo fills
   // underneath only after the carved contours are already visible.
   set(sweep,'width',2500*phase(t,1.25,4.65));
   opacity(under,phase(t,4.3,5.15));
   set(eye,'r',165*phase(t,3.5,4.65));opacity(eye,1-phase(t,4.6,5.2));
   const v=phase(t,5.25,6.45);opacity(work,1-v);finalMark(v);
   wordmark(phase(t,6.4,7.35));
  };
 }else if(id==='registration'){
  // Each colored plate starts as a FULL image. A moving stencil registers
  // it to a specific real crescent, like layers of a three-color print.
  const plates=shapes.map((d,i)=>{
   const mask=make('mask',{id:'zsg-mask-'+i,maskUnits:'userSpaceOnUse',x:0,y:0,width:W,height:W},defs);
   const cover=make('rect',{x:0,y:0,width:W,height:W,fill:'white',opacity:1},mask);
   make('path',{d,fill:'white'},mask);
   // Remove the unregistered portions with an expanding inverse stencil.
   const negative=make('path',{d:'M0 0H1254V1254H0Z '+d,fill:'black','fill-rule':'evenodd',opacity:0},mask);
   const plate=make('g',{'mask':'url(#zsg-mask-'+i+')'},work);
   const copy=art(plate,[hues[i],hues[i],hues[i]]);
   return {plate,copy,negative,cover};
  });
  const eye=make('circle',{cx:CX,cy:CY,r:165,fill:'#060606',stroke:'#666','stroke-width':3,opacity:0},work);
  draw=t=>{
   plates.forEach(({plate,copy,negative},i)=>{
    const a=i*.55,u=phase(t,a+.2,a+3.7),ink=phase(t,a+.1,a+.5);
    const offset=(i-1)*lerp(290,0,u),y=(i===1?-1:1)*lerp(155,0,u);
    set(copy,'transform','translate('+offset+' '+y+') rotate('+((i-1)*lerp(19,0,u))+' 624 608)');
    opacity(plate,ink*(.48+.52*u));opacity(negative,phase(t,1.2+i*.36,4.4+i*.23));
   });
   opacity(eye,phase(t,4.35,5.0));
   const v=phase(t,5.65,7.1);opacity(work,1-v);finalMark(v);
   wordmark(phase(t,6.85,8.05),'translateX('+lerp(-14,0,phase(t,6.85,8.05))+'px)');
  };
 }else throw Error('Unknown composition');
 draw(0);
 return {draw(t){draw(Math.max(0,Math.min(t,duration)));},dispose(){custom.remove();}};
}
window.ZentraShapeMotion={prepare};
})();