/* Ribbon Relay — final choreography, actual logo contours and measured home landing. */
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
 const official=make('image',{x:0,y:0,width:W,height:W,preserveAspectRatio:'xMidYMid meet',opacity:0},svg);
 const word=document.createElement('div');word.className='zs-composition-word';word.textContent='ZENTRA';custom.append(word);
 stage.append(custom);
 let loaded=false,locked=false;
 // Match the visible artwork to the ribbon silhouette rather than matching
 // the padded image boxes. The swap must never resize or jump the emblem.
 const probe=new Image();
 async function ready(){
  try{
   if(probe.decode)await probe.decode();
   if(locked||!probe.naturalWidth)return;
   const canvas=document.createElement('canvas');
   const scale=Math.min(1,512/Math.max(probe.naturalWidth,probe.naturalHeight));
   canvas.width=Math.max(1,Math.round(probe.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(probe.naturalHeight*scale));
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(probe,0,0,canvas.width,canvas.height);
   const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1;
   for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const i=(y*canvas.width+x)*4;
    // Measure the orange silhouette, not stray glow or transparent padding.
    if(data[i+3]>100&&data[i]>100&&data[i]>data[i+2]*1.22&&data[i]>data[i+1]*1.08){
     minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
    }
   }
   if(maxX>minX&&maxY>minY){
    const k=Math.min(925/(maxX-minX+1),948/(maxY-minY+1));
    set(official,'x',CX-(minX+(maxX-minX+1)/2)*k);
    set(official,'y',CY-(minY+(maxY-minY+1)/2)*k);
    set(official,'width',canvas.width*k);set(official,'height',canvas.height*k);
   }
   set(official,'href',artURL);loaded=true;
  }catch{/* A missing or unreadable asset leaves the complete orange vector visible. */}
 }
 probe.onload=ready;probe.src=artURL;
 if(probe.complete&&probe.naturalWidth)ready();
 let finishWithImage=false;
 function finalMark(t){
  if(t>=6.7&&!locked){locked=true;finishWithImage=loaded;}
  const v=finishWithImage?phase(t,6.7,8.15):0;
  opacity(official,v);opacity(work,1-v);
 }
 if(id!=='ribbon-relay')throw Error('Unknown composition');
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
   const complete=make('rect',{width:W,height:W,fill:'white',opacity:0},m);
   const gradient=make('linearGradient',{id:'zsr-ink-'+i,x1:'0%',y1:'0%',x2:'100%',y2:'100%'},defs);
   const stops=[make('stop',{offset:'0%','stop-color':hues[i]},gradient),make('stop',{offset:'100%','stop-color':hues[i]},gradient)];
   const p=make('path',{d,fill:'url(#zsr-ink-'+i+')',mask:'url(#zsr-mask-'+i+')'},work);
   const tip=make('path',{d:routes[i],fill:'none',stroke:hues[i],'stroke-width':11,'stroke-linecap':'round',pathLength:1,'stroke-dasharray':'.065 1','stroke-dashoffset':.065,opacity:0},work);
   return {trace,p,tip,complete,stops};
  });
  const pupil=make('circle',{cx:CX,cy:CY,r:0,fill:'#090909',stroke:'#777','stroke-width':3},work);
  const rgb=[[255,154,57],[76,174,255],[237,241,245]],orange=[[255,180,42],[255,105,0]];
  let ending=null;
  function prepareEnding(){
   const r=svg.getBoundingClientRect();
   if(!r.width||!r.height)return;
   const viewport=overlay.getBoundingClientRect();
   const width=Math.min(r.width,Math.max(80,(viewport.width-32)/1.65));
   const startX=r.left+r.width/2-viewport.left,startY=r.top+r.height/2-viewport.top;
   // Classic lockup: symbol moves left while the word is wiped in from left to right.
   ending={startX,startY,startWidth:r.width,width};
   Object.assign(word.style,{left:'91%',right:'auto',top:'48.5%',width:'max-content',textAlign:'left',letterSpacing:'.09em',transform:'translateY(-50%)',maskImage:'linear-gradient(90deg,#000 0%,#000 40%,transparent 60%,transparent 100%)',maskSize:'300% 100%',maskPosition:'100% 0'});
  }
  function finishLayout(t){
   if(t<7.9)return;
   if(!ending)prepareEnding();
   if(!ending)return;
   const {startX,startY,startWidth,width}=ending;
   const u=phase(t,7.9,9.0),reveal=phase(t,8.15,9.25),glide=phase(t,9.35,10.6);
   let x=startX-width*.34*u,y=startY,w=lerp(startWidth,width,u);
   // Always reveal the full name, even on a non-home route or when the asset is late.
   // If Home is visible, use its measured responsive position for the last glide.
   const home=document.querySelector('.zentra-home:not([hidden])');
   const dest=home?.querySelector('.zentra-home-wordmark:not([hidden])');
   const fallback=home?.querySelector('.zentra-home-fallback:not([hidden])');
   const viewport=overlay.getBoundingClientRect();
   let target=null;
   if(dest?.complete&&dest.naturalWidth){
    const r=dest.getBoundingClientRect();
    if(r.width&&r.height)target={x:r.left+r.width*.25-viewport.left,y:r.top+r.height*.50-viewport.top,w:r.width*.414/.74};
   }
   if(!target&&fallback){
    const icon=fallback.querySelector('img'),r=icon?.getBoundingClientRect();
    if(r?.width&&r.height)target={x:r.left+r.width/2-viewport.left,y:r.top+r.height/2-viewport.top,w:r.width};
   }
   if(target){x=lerp(x,target.x,glide);y=lerp(y,target.y,glide);w=lerp(w,target.w,glide);}
   Object.assign(custom.style,{left:x+'px',top:y+'px',width:w+'px'});
   word.style.fontSize=Math.max(12,w*.17)+'px';
   word.style.opacity=String(reveal);
   word.style.maskPosition=(100*(1-reveal))+'% 0';
  }
  const draw=t=>{
   ribbons.forEach(({trace,p,tip,complete,stops},i)=>{
    const start=.15+i*.86,u=phase(t,start,start+2.5),width=phase(t,start+.25,start+1.85);
    set(trace,'stroke-dashoffset',1-u);set(trace,'stroke-width',lerp(12,520,width));
    opacity(p,phase(t,start,start+.35));opacity(complete,phase(t,start+2.3,start+2.7));
    stops.forEach((stop,j)=>{const q=phase(t,4.85+i*.12,6.55+i*.12);set(stop,'stop-color','rgb('+rgb[i].map((v,k)=>Math.round(lerp(v,orange[j][k],q))).join(',')+')');});
    set(tip,'stroke-dashoffset',-.94*u);opacity(tip,phase(t,start,start+.35)*(1-phase(t,start+1.4,start+2.55))*.9);
   });
   set(pupil,'r',165*phase(t,3.2,4.7));
   finalMark(t);
   finishLayout(t);
  };

 draw(0);
 return {draw(t){draw(Math.max(0,Math.min(t,duration)));},dispose(){custom.remove();}};
}
window.ZentraShapeMotion={prepare};
})();