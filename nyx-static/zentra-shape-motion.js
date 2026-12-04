/* Original lightweight SVG geometry choreography for Startup Studio II.
   All paths finish at the exact existing Zentra contours. No network assets. */
(() => {
'use strict';
const NS='http://www.w3.org/2000/svg', N=120, CX=624, CY=608;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const span=(t,a,b)=>ease((t-a)/(b-a));
const lerp=(a,b,t)=>a+(b-a)*t;
const point=(x,y)=>[x,y];
const polar=(r,a)=>[CX+r*Math.cos(a),CY+r*Math.sin(a)];
const mix=(a,b,u)=>a.map((p,i)=>[lerp(p[0],b[i][0],u),lerp(p[1],b[i][1],u)]);
const transform=(points,x,y,sx=1,sy=sx,angle=0)=>{
 const c=Math.cos(angle),s=Math.sin(angle);
 return points.map(([px,py])=>{const dx=(px-CX)*sx,dy=(py-CY)*sy;return [x+dx*c-dy*s,y+dx*s+dy*c];});
};
function node(tag,attrs={}){
 const el=document.createElementNS(NS,tag);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
 return el;
}
function sample(el){
 const len=el.getTotalLength();
 if(!Number.isFinite(len)||len<=0)throw Error('Invalid contour');
 return Array.from({length:N},(_,i)=>{const p=el.getPointAtLength(len*i/N);return [p.x,p.y];});
}
function aligned(from,to){
 let best=Infinity,result=from;
 for(const seq of [from,[...from].reverse()]){
  for(let offset=0;offset<N;offset++){
   let score=0;
   for(let j=0;j<N;j+=3){const a=seq[(j+offset)%N],b=to[j];score+=(a[0]-b[0])**2+(a[1]-b[1])**2;}
   if(score<best){best=score;result=Array.from({length:N},(_,j)=>seq[(j+offset)%N]);}
  }
 }
 return result;
}
const contour=points=>'M'+points.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L')+'Z';
function circle(x,y,r,ry=r,angle=0){
 return transform(Array.from({length:N},(_,i)=>polar(r,i*2*Math.PI/N)),x,y,1,ry/r,angle);
}
function polygon(vertices){
 const edges=vertices.map((p,i)=>Math.hypot(vertices[(i+1)%vertices.length][0]-p[0],vertices[(i+1)%vertices.length][1]-p[1]));
 const total=edges.reduce((a,b)=>a+b,0);
 return Array.from({length:N},(_,i)=>{
  let d=i*total/N,j=0;while(j<edges.length-1&&d>edges[j]){d-=edges[j];j++;}
  const a=vertices[j],b=vertices[(j+1)%vertices.length],u=d/(edges[j]||1);
  return [lerp(a[0],b[0],u),lerp(a[1],b[1],u)];
 });
}
function band(a,r=330,thickness=24,sweep=2.25){
 const verts=[];
 for(let i=0;i<=40;i++)verts.push(polar(r,a+sweep*i/40));
 for(let i=40;i>=0;i--)verts.push(polar(r-thickness,a+sweep*i/40));
 return polygon(verts);
}
function prepare(overlay,id){
 const svg=overlay.querySelector('.zs-vector'),arcs=[...svg.querySelectorAll('.zs-arc')],paths=arcs.map(g=>g.querySelector('path'));
 const original=paths.map(p=>p.getAttribute('d')),target=paths.map(sample);
 const defs=svg.querySelector('defs'),pupil=svg.querySelector('.zs-pupil');
 const group=node('g',{'class':'zs-motion-extras','pointer-events':'none'});
 svg.insertBefore(group,pupil);
 const colors=['#ff9a39','#42aaff','#eeeeee'];
 const angles=[-2.55,-.45,1.64];
 const centers=angles.map(a=>polar(245,a));
 const opacity=(el,o)=>el.setAttribute('opacity',String(clamp(o)));
 const shape=(i,pts,alpha=1)=>{paths[i].setAttribute('d',contour(pts));opacity(paths[i],alpha);};
 const sources=[],intermediate=[];
 const rings=[],tiles=[],creases=[],holes=[];
 let disk=null;
 for(let i=0;i<3;i++){
  const a=angles[i],c=centers[i],outer=polar(435,a);
  let from,mid;
  if(id==='fusion'){
   from=circle(outer[0],outer[1],142);
   mid=circle(c[0],c[1],285);
  }else if(id==='echo'){
   from=band(a,355,15,2.2);mid=band(a,410,125,2.2);
   rings.push(node('circle',{cx:CX,cy:CY,r:30,fill:'none',stroke:colors[i],'stroke-width':6,opacity:0}));
   group.append(rings[i]);
  }else if(id==='origami'){
   const v=[polar(95,a),polar(495,a-.5),polar(485,a+.57),polar(255,a+1.05)];
   from=polygon(v);mid=polygon([polar(200,a-.7),polar(485,a-.5),polar(485,a+.76),polar(215,a+1.5)]);
   const crease=node('path',{d:'M'+v[0].join(' ')+'L'+v[2].join(' '),stroke:'#fff','stroke-opacity':.4,'stroke-width':5,fill:'none'});group.append(crease);creases.push(crease);
  }else if(id==='metamorphosis'){
   from=circle(c[0],c[1],255,62,a+Math.PI/2);
   mid=band(a,365,155,1.85);
  }else if(id==='replication'){
   from=transform(target[0],CX,CY,.64,.64,0);
   mid=transform(target[0],CX,CY,1,1,i*2*Math.PI/3);
  }else if(id==='mosaic'){
   from=band(a,350,65,2.0);mid=band(a,405,152,2.2);
   for(let j=0;j<4;j++){
    const block=node('rect',{width:91,height:91,rx:14,fill:colors[i]});
    group.append(block);tiles.push({el:block,i,j});
   }
  }else if(id==='negative-space'){
   from=band(a,470,240,2.1);mid=band(a,460,180,2.2);
  }else{
   from=polygon([polar(110,a),polar(470,a-.65),polar(470,a+.35),polar(235,a+1.4)]);
   mid=band(a,420,190,2.05);
  }
  intermediate[i]=aligned(mid,target[i]);sources[i]=aligned(from,intermediate[i]);
 }
 if(id==='negative-space'){
  const mask=node('mask',{id:'zs-cutout-mask',maskUnits:'userSpaceOnUse',x:0,y:0,width:1254,height:1254});
  mask.append(node('rect',{width:1254,height:1254,fill:'white'}));
  for(let i=0;i<3;i++){const h=node('circle',{r:0,fill:'black'});mask.append(h);holes.push(h);}
  defs.append(mask);
  disk=node('circle',{cx:CX,cy:CY,r:0,fill:'#ff9a39',mask:'url(#zs-cutout-mask)'});
  group.append(disk);
 }
 let complete=false;
 function draw(t){
  if(complete)return;
  // By 5s the vector is byte-for-byte the original geometry; the existing
  // assembly snap, color fade and wordmark handoff take over after that.
  if(t>=5){
   paths.forEach((p,i)=>{p.setAttribute('d',original[i]);opacity(p,1);});
   group.remove();complete=true;return;
  }
  const fade=span(t,.12,.75),final=span(t,2.8,4.95);
  for(let i=0;i<3;i++){
   let pts=mix(sources[i],intermediate[i],span(t,.65,2.8)),alpha=fade;
   if(id==='fusion'){
    const a=angles[i],c=polar(lerp(435,245,span(t,.6,2.8)),a);
    const moving=circle(c[0],c[1],lerp(142,285,span(t,.6,2.8)));
    pts=aligned(moving,intermediate[i]); // stable contour correspondence as circles merge
   }else if(id==='echo'){
    alpha=span(t,1.25+i*.18,2.5+i*.18);
    const u=span(t,i*.23,2.35+i*.23);
    rings[i].setAttribute('r',String(lerp(18,430,u)));
    opacity(rings[i],span(t,i*.23,.65+i*.23)*(1-span(t,1.45,2.8))*.85);
   }else if(id==='origami'){
    const fold=span(t,.45+i*.09,1.45+i*.09),open=span(t,1.45,2.8);
    pts=transform(pts,CX,CY,1,lerp(1,.10,fold)+.90*open,(-.20+i*.2)*Math.sin(fold*Math.PI));
    opacity(creases[i],fade*(1-span(t,1.6,2.9)));
   }else if(id==='metamorphosis'){
    const wave=Math.sin(span(t,.5,2.8)*Math.PI);
    pts=transform(pts,CX,CY,1+.22*wave,1-.25*wave,.22*wave*(i%2?1:-1));
   }else if(id==='replication'){
    const u=span(t,.8+i*.32,2.8);
    pts=transform(sources[i],CX,CY,lerp(.85,1.5,u),lerp(.85,1.5,u),i*2*Math.PI/3*u);
    alpha=i===0?fade:span(t,.7+i*.32,1.15+i*.32);
   }else if(id==='mosaic'){
    alpha=span(t,2.0,3.15);
   }else if(id==='negative-space'){
    alpha=span(t,2.3,3.6);
   }else if(id==='aperture'){
    const a=angles[i],r=lerp(0,100,Math.sin(span(t,.45,2.8)*Math.PI));
    pts=transform(pts,CX+Math.cos(a)*r,CY+Math.sin(a)*r,1,1,.45*Math.sin(span(t,.4,2.8)*Math.PI));
   }
   shape(i,mix(pts,target[i],final),lerp(alpha,1,final));
  }
  if(id==='mosaic'){
   for(const {el,i,j} of tiles){
    const a=angles[i]+(j-1.5)*.44,u=span(t,.45+j*.1,2.7),r=lerp(540,340,u);
    const [x,y]=polar(r,a),size=lerp(78,122,u);
    el.setAttribute('x',x-size/2);el.setAttribute('y',y-size/2);el.setAttribute('width',size);el.setAttribute('height',size);
    el.setAttribute('transform','rotate('+((a+Math.PI/2)*180/Math.PI)+' '+x+' '+y+')');
    opacity(el,span(t,.2+j*.08,.8+j*.08)*(1-span(t,2.1,3.35)));
   }
  }
  if(disk){
   disk.setAttribute('r',String(470*span(t,.1,.85)));
   opacity(disk,1-span(t,2.55,3.8));
   holes.forEach((h,i)=>{const c=polar(lerp(570,255,span(t,.8,2.8)),angles[i]+.45);h.setAttribute('cx',c[0]);h.setAttribute('cy',c[1]);h.setAttribute('r',String(330*span(t,.65+i*.12,2.75)));});
  }
 }
 draw(0);
 return {draw};
}
window.ZentraShapeMotion={prepare};
})();