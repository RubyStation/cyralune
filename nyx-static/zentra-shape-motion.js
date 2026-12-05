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
  let landing=null;
  function setupLanding(){
   const dest=document.querySelector('.zentra-home:not([hidden]) .zentra-home-wordmark:not([hidden])');
   if(!dest?.complete||!dest.naturalWidth)return;
   const target=dest.getBoundingClientRect(),mark=svg.getBoundingClientRect();
   if(!target.width||!target.height||!mark.width)return;
   const width=Math.min(mark.width*.74/.414,innerWidth-24);
   const height=width*target.height/target.width;
   const left=Math.max(12,Math.min(mark.left+mark.width*.5-width*.25,innerWidth-width-12));
   const top=mark.top+mark.height*.485-height*.5;
   const lock=document.createElement('div');lock.className='zs-ribbon-lockup';
   Object.assign(lock.style,{position:'absolute',left:left+'px',top:top+'px',width:width+'px',height:height+'px',opacity:'0',pointerEvents:'none'});
   function layer(clip){const el=document.createElement('img');el.src=dest.currentSrc||dest.src;el.alt='';Object.assign(el.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',clipPath:clip});lock.append(el);return el;}
   layer('inset(0 50% 0 0)');
   const text=layer('inset(0 0 0 50%)');
   text.style.maskImage='linear-gradient(90deg,#000 0%,#000 42%,transparent 58%,transparent 100%)';text.style.maskSize='300% 100%';text.style.maskPosition='100% 0';
   stage.append(lock);landing={dest,lock,text,left,top,width,height};
  }
  let attempted=false;
  const draw=t=>{
   ribbons.forEach(({trace,p,tip,complete,stops},i)=>{
    const start=.15+i*.86,u=phase(t,start,start+2.5),width=phase(t,start+.25,start+1.85);
    set(trace,'stroke-dashoffset',1-u);set(trace,'stroke-width',lerp(12,520,width));
    opacity(p,phase(t,start,start+.35));opacity(complete,phase(t,start+2.3,start+2.7));
    stops.forEach((stop,j)=>{const q=phase(t,4.85+i*.12,6.55+i*.12);set(stop,'stop-color','rgb('+rgb[i].map((v,k)=>Math.round(lerp(v,orange[j][k],q))).join(',')+')');});
    set(tip,'stroke-dashoffset',-.94*u);opacity(tip,phase(t,start,start+.35)*(1-phase(t,start+1.4,start+2.55))*.9);
   });
   set(pupil,'r',165*phase(t,3.2,4.7));
   const v=phase(t,6.72,7.45);opacity(work,1-v);finalMark(v);
   if(t>=7.65&&!attempted){attempted=true;setupLanding();}
   if(landing){
    const {dest,lock,text,left,top,width,height}=landing;
    const target=dest.getBoundingClientRect(),u=phase(t,9.0,10.55),cross=phase(t,7.65,8.1),reveal=phase(t,8.05,8.95);
    custom.style.opacity=String(1-cross);lock.style.opacity=String(cross);
    text.style.opacity=String(reveal);text.style.maskPosition=(100*(1-reveal))+'% 0';
    if(target.width&&target.height)Object.assign(lock.style,{left:lerp(left,target.left,u)+'px',top:lerp(top,target.top,u)+'px',width:lerp(width,target.width,u)+'px',height:lerp(height,target.height,u)+'px'});
   }else wordmark(phase(t,7.65,8.75),'translateY('+lerp(7,0,phase(t,7.65,8.75))+'px)');
  };

 draw(0);
 return {draw(t){draw(Math.max(0,Math.min(t,duration)));},dispose(){custom.remove();landing?.lock.remove();}};
}
window.ZentraShapeMotion={prepare};
})();