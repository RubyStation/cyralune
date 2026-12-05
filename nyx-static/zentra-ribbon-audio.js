/* Three original synthesized sound designs for the 11.5-second Ribbon Relay.
   No downloaded music or network audio. Each voice is [start,duration,Hz,endHz,level,brightness]. */
(()=>{
'use strict';
const scores={
 current:[
 [0.14,2.7,130.81,196,.12,.10],[1.00,2.6,196,261.63,.11,.18],[1.86,2.7,261.63,392,.105,.24],
 [3.5,3.5,65.41,65.41,.11,.12],[4.72,3.5,130.81,130.81,.10,.12],
 [5.35,3.0,196,196,.07,.18],[6.35,3.7,261.63,261.63,.09,.28],[7.5,3.15,392,392,.07,.16],[8.8,2.6,523.25,523.25,.05,.10]
 ],
 glass:[
 [.17,1.55,329.63,329.63,.10,.40],[1.03,1.75,440,440,.10,.38],[1.89,1.9,587.33,587.33,.09,.34],
 [3.15,3.4,82.41,82.41,.095,.08],[4.7,3.5,164.81,164.81,.07,.15],
 [5.25,2.4,293.66,293.66,.06,.24],[6.2,3.5,440,440,.075,.38],[7.35,3.25,659.25,659.25,.065,.32],[8.45,2.8,880,880,.035,.20]
 ],
 horizon:[
 [.12,3.0,55,82.41,.14,.12],[1.0,3.4,110,146.83,.095,.11],[1.86,3.6,164.81,220,.08,.15],
 [3.75,3.2,73.42,73.42,.115,.16],[4.85,3.6,146.83,146.83,.08,.10],
 [5.8,4.6,220,220,.08,.10],[6.6,4.2,293.66,293.66,.075,.15],[7.8,3.6,440,440,.055,.13]
 ]
};
const key='zentra-ribbon-sound-v1',duration=11.5,rate=24000;
let context=null,active=null,serial=0;const cache=new Map();
const $=s=>document.querySelector(s);
function selected(){try{const id=localStorage.getItem(key);return id==='silent'||Object.hasOwn(scores,id)?id:'current';}catch{return 'current';}}
function preferences(){try{return JSON.parse(localStorage.getItem('zentra-personal-v1')||'{}')||{};}catch{return {};}}
function render(id){
 if(cache.has(id))return cache.get(id);
 const data=new Float32Array(Math.ceil(rate*duration));
 for(const [start,len,f0,f1,level,bright] of scores[id]){
  const first=Math.round(start*rate),count=Math.min(data.length-first,Math.round(len*rate));
  for(let i=0;i<count;i++){
   const t=i/rate,u=t/len,attack=Math.min(1,t/.20),release=Math.max(0,1-u);
   const env=Math.sin(attack*Math.PI/2)*release*release;
   const ph=2*Math.PI*(f0*t+(f1-f0)*t*t/(2*len));
   data[first+i]+=level*env*(Math.sin(ph)+bright*.38*Math.sin(2*ph)+bright*.16*Math.sin(3*ph));
  }
 }
 const buffer=context.createBuffer(1,data.length,rate);buffer.copyToChannel(data,0);cache.set(id,buffer);return buffer;
}
function stop(){serial++;if(active){try{active.stop();}catch{}active.disconnect();active=null;}}
function say(t){const el=$('#zs-ribbon-status');if(el)el.textContent=t;}
function play(id=selected(),preview=false){
 stop();if(id==='silent'||!Object.hasOwn(scores,id)){if(preview)say('Silent selected.');return;}
 const prefs=preferences(),volume=Number.isFinite(prefs.volume)?Math.max(0,Math.min(100,prefs.volume))/100:1;
 if(prefs.sound===false||volume===0){if(preview)say('Enable interface sounds and raise volume to listen.');return;}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC){say('Browser audio is unavailable.');return;}
 try{
  context ||= new AC();const token=serial;
  // Called directly during the user's click to satisfy autoplay restrictions.
  const ready=context.resume();const buffer=render(id);
  Promise.resolve(ready).then(()=>{
   if(token!==serial)return;
   const src=context.createBufferSource(),gain=context.createGain();src.buffer=buffer;gain.gain.value=volume;
   src.connect(gain);gain.connect(context.destination);active=src;
   src.onended=()=>{src.disconnect();gain.disconnect();if(active===src){active=null;if(preview)say('Preview finished.');}};
   src.start();if(preview)say('Playing the selected startup sound.');
  }).catch(()=>say('Browser blocked sound. Try Preview again.'));
 }catch{say('Startup sound could not play.');}
}
const field=$('#zs-ribbon-sound');if(field){field.value=selected();field.addEventListener('change',()=>{stop();try{localStorage.setItem(key,field.value);say('Startup sound saved.');}catch{say('Could not save sound preference.');}});}
$('#zs-ribbon-preview')?.addEventListener('click',()=>play(field?.value||selected(),true));
$('#zs-ribbon-stop')?.addEventListener('click',()=>{stop();say('Preview stopped.');});
$('#zn-reset-audio')?.addEventListener('click',()=>{stop();try{localStorage.removeItem(key);}catch{}if(field)field.value=selected();say('Ribbon Current restored.');});
$('#zs-sound')?.addEventListener('change',()=>{if(!$('#zs-sound').checked)stop();});
document.addEventListener('zentra:intro-start',()=>play());
document.addEventListener('zentra:intro-end',stop);
})();