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
 // Registered against the actual 596×301 transparent homepage asset, using
 // pixel-mask least squares against the three original crescent paths.
 const registration={x:49.074,y:13.36,k:3.77846247,w:596,h:301};
 const wordURL='./assets/zentra-wordmark-transparent.png';
 const split=registration.x+registration.k*296;
 const symbolClip=make('clipPath',{id:'zsr-final-symbol',clipPathUnits:'userSpaceOnUse'},defs);
 make('rect',{x:-W,y:-W,width:split+W,height:3*W},symbolClip);
 const nameClip=make('clipPath',{id:'zsr-final-name',clipPathUnits:'userSpaceOnUse'},defs);
 make('rect',{x:split,y:-W,width:3*W,height:3*W},nameClip);
 const nameMask=make('mask',{id:'zsr-name-reveal',maskUnits:'userSpaceOnUse',x:split,y:-W,width:3*W,height:3*W},defs);
 const fadeGradient=make('linearGradient',{id:'zsr-name-gradient',gradientUnits:'userSpaceOnUse',x1:0,x2:100,y1:0,y2:0},defs);
 make('stop',{offset:'0%','stop-color':'white'},fadeGradient);
 make('stop',{offset:'100%','stop-color':'black'},fadeGradient);
 const maskSolid=make('rect',{x:split,y:-W,width:0,height:3*W,fill:'white'},nameMask);
 const maskEdge=make('rect',{x:split,y:-W,width:100,height:3*W,fill:'url(#zsr-name-gradient)'},nameMask);
 const box={x:registration.x,y:registration.y,width:registration.w*registration.k,height:registration.h*registration.k,preserveAspectRatio:'none'};
 const official=make('image',{...box,'clip-path':'url(#zsr-final-symbol)',opacity:0},svg);
 const name=make('image',{...box,'clip-path':'url(#zsr-final-name)',mask:'url(#zsr-name-reveal)',opacity:0},svg);
 // Additive crossfade avoids the mid-transition darkening of two alpha layers
 // composited source-over. The SVG creates its own isolated blending surface.
 svg.style.isolation='isolate';
 official.style.mixBlendMode='plus-lighter';
 stage.append(custom);
 let loaded=false,locked=false,finishWithImage=false;
 const probe=new Image();
 async function ready(){
  try{
   if(probe.decode)await probe.decode();
   if(locked||!probe.naturalWidth)return;
   set(official,'href',wordURL);set(name,'href',wordURL);
   loaded=true;
  }catch{/* Keep the original vector visible if decoding fails. */}
 }
 probe.onload=ready;probe.src=wordURL;
 if(probe.complete&&probe.naturalWidth)ready();
 const fallbackWord=document.createElement('div');fallbackWord.className='zs-composition-word';fallbackWord.textContent='ZENTRA';custom.append(fallbackWord);
 function finalMark(t){
  if(t>=6.7&&!locked){locked=true;finishWithImage=loaded;}
  // First reveal the real, precisely registered texture in place. No resizing,
  // movement or logo replacement during this crossfade.
  const v=finishWithImage?phase(t,6.7,8.45):0;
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
   const r=svg.getBoundingClientRect(),vp=overlay.getBoundingClientRect();
   if(!r.width||!r.height||!vp.width)return;
   // Center the whole registered wordmark without changing icon scale unless
   // the viewport is too narrow. Same asset and transform through to Home.
   const maxWidth=(vp.width-32)*W/box.width;
   const w=Math.min(r.width,Math.max(40,maxWidth));
   const px=w/W;
   ending={left:r.left-vp.left,top:r.top-vp.top,w:r.width,
    finalLeft:vp.width/2-(box.x+box.width/2)*px,
    finalTop:r.top-vp.top+(r.width-w)/2,finalWidth:w};
   Object.assign(fallbackWord.style,{left:'91%',right:'auto',top:'48.5%',width:'max-content',textAlign:'left',letterSpacing:'.09em',transform:'translateY(-50%)',maskImage:'linear-gradient(90deg,#000 0%,#000 40%,transparent 60%,transparent 100%)',maskSize:'300% 100%',maskPosition:'100% 0'});
  }
  function finishLayout(t){
   if(t<8.45)return;
   if(!ending)prepareEnding();if(!ending)return;
   const e=ending,vp=overlay.getBoundingClientRect(),u=phase(t,8.45,9.35),reveal=phase(t,8.55,9.55),glide=phase(t,9.55,10.6);
   let left=lerp(e.left,e.finalLeft,u),top=lerp(e.top,e.finalTop,u),w=lerp(e.w,e.finalWidth,u);
   const sweep=(box.x+box.width-split+100)*reveal;
   set(maskSolid,'width',Math.max(0,sweep-100));
   set(maskEdge,'x',split+sweep-100);
   set(fadeGradient,'x1',split+sweep-100);set(fadeGradient,'x2',split+sweep);
   opacity(name,finishWithImage?reveal:0);
   if(!finishWithImage){
    fallbackWord.style.fontSize=Math.max(12,w*.17)+'px';fallbackWord.style.opacity=String(reveal);fallbackWord.style.maskPosition=(100*(1-reveal))+'% 0';
   }
   const dest=document.querySelector('.zentra-home:not([hidden]) .zentra-home-wordmark:not([hidden])');
   if(finishWithImage&&dest?.complete&&dest.naturalWidth){
    const r=dest.getBoundingClientRect();
    if(r.width&&r.height){
     // The overlay draws the SAME image at the SAME measured rectangle,
     // not a separately sized symbol or a recreated text layer.
     const scale=Math.min(r.width/box.width,r.height/box.height),tw=W*scale;
     const tl=r.left-vp.left+(r.width-box.width*scale)/2-box.x*scale;
     const tt=r.top-vp.top+(r.height-box.height*scale)/2-box.y*scale;
     left=lerp(left,tl,glide);top=lerp(top,tt,glide);w=lerp(w,tw,glide);
    }
   }
   Object.assign(custom.style,{left:(left+w/2)+'px',top:(top+w/2)+'px',width:w+'px'});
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