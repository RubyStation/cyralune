(() => {
  'use strict';
  const root=document.documentElement;
  const key='zentra-personal-v1';
  const defaults={name:'',avatar:'diamond',division:'none',motion:'full',customAccent:false,layout:'standard',showSearch:true,showSlogan:true,showGreeting:false,sound:true,startupSound:true,navSound:true,portalSound:true,volume:100,soundPreset:'03-glass-signature'};
  const $=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const choices={avatar:['diamond','star','orbit','bolt','initial'],division:['none','anime','games','ai'],motion:['full','reduced','off'],layout:['standard','compact','minimal'],soundPreset:['01-orbital-rise','02-system-awakening','03-glass-signature','04-eclipse']};
  let p={...defaults}, identity={signedIn:false,name:'Guest'};
  try{
    const raw=JSON.parse(localStorage.getItem(key)||'{}');
    if(raw&&typeof raw==='object'){
      for(const [name,allowed] of Object.entries(choices))if(allowed.includes(raw[name]))p[name]=raw[name];
      for(const name of Object.keys(defaults))if(typeof defaults[name]==='boolean'&&typeof raw[name]==='boolean')p[name]=raw[name];
      // Legacy local nicknames are intentionally not used as account identity.
      if(Number.isFinite(raw.volume))p.volume=Math.max(0,Math.min(100,raw.volume));
    }
  }catch{}
  function save(){try{localStorage.setItem(key,JSON.stringify(p));}catch{}}
  function accent(){
    const color=$('#accent-input')?.value;
    if(!/^#[0-9a-f]{6}$/i.test(color||''))return;
    const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
    root.style.setProperty('--zs-accent-color',color);
    root.style.setProperty('--zs-accent-rgb',rgb.join(','));
    root.style.setProperty('--zs-accent-ink',.299*rgb[0]+.587*rgb[1]+.114*rgb[2]>150?'#101010':'#fff');
  }
  function render(){
    root.dataset.zsMotion=p.motion;root.dataset.zsLayout=p.layout;
    root.dataset.zsSearch=p.showSearch?'on':'off';root.dataset.zsSlogan=p.showSlogan?'on':'off';
    root.dataset.zsAccent=p.customAccent?'custom':'division';
    accent();
    const name=identity.signedIn?(identity.name||'Member'):'Guest';
    const symbols={diamond:'◈',star:'✦',orbit:'◎',bolt:'ϟ',initial:Array.from(name)[0]?.toUpperCase()||'G'};
    all('[data-zs-avatar]').forEach(el=>el.textContent=identity.signedIn?symbols[p.avatar]:'G');
    all('[data-zs-name]').forEach(el=>el.textContent=name);
    all('[data-zs-division]').forEach(el=>el.textContent=!identity.signedIn?'Guest profile · This device':p.division==='none'?'Member account · Local preferences':'Favorite division: '+({anime:'Anime',games:'Games',ai:'AI'}[p.division]));
    for(const id of ['zs-name','zs-avatar','zs-division','zs-reset-profile','zs-show-greeting']){const el=$('#'+id);if(el)el.disabled=!identity.signedIn;}
    const greeting=$('#zs-greeting');if(greeting){greeting.hidden=!identity.signedIn||!p.showGreeting;greeting.textContent='Welcome, '+name+'.';}
    const volume=$('#zs-volume-label');if(volume)volume.textContent=p.volume+'%';
  }
  const fields={avatar:'zs-avatar',division:'zs-division',motion:'zs-motion',customAccent:'zs-custom-accent',layout:'zs-layout',showSearch:'zs-show-search',showSlogan:'zs-show-slogan',showGreeting:'zs-show-greeting',sound:'zs-sound',startupSound:'zs-startup-sound',navSound:'zs-nav-sound',portalSound:'zs-portal-sound',volume:'zs-volume',soundPreset:'zn-sound-preset'};
  function syncFields(){for(const [field,id] of Object.entries(fields)){const el=$('#'+id);if(!el)continue;if(el.type==='checkbox')el.checked=p[field];else el.value=p[field];}}
  for(const [field,id] of Object.entries(fields)){
    const el=$('#'+id);if(!el)continue;
    el.addEventListener(el.type==='range'||el.type==='text'?'input':'change',()=>{
      if(['avatar','division','showGreeting'].includes(field)&&!identity.signedIn)return;
      p[field]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
      save();render();
      if(field==='sound'&&p.sound)play('signature',true);
      if(field==='showSearch'&&!p.showSearch)$('.zentra-discovery')?.classList.remove('zs-temporary-search');
    });
  }
  document.addEventListener('zentra:identity',event=>{identity={signedIn:event.detail?.signedIn===true,name:String(event.detail?.name||'Guest')};const field=$('#zs-name');if(field)field.value=identity.signedIn?identity.name:'Guest';render();});
  function refreshStats(){
    const stats={};document.dispatchEvent(new CustomEvent('zentra:profile-stats',{detail:stats}));
    all('[data-zs-stat]').forEach(el=>{const n=stats[el.dataset.zsStat];el.textContent=Number.isInteger(n)?String(n):'—';});
  }
  function selectCategory(id){
    all('[data-zs-category]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.zsCategory===id)));
    all('[data-zs-group]').forEach(el=>el.hidden=el.dataset.zsGroup!==id);
    if(id==='profile')refreshStats();
  }
  all('[data-zs-category]').forEach(el=>el.addEventListener('click',()=>selectCategory(el.dataset.zsCategory)));
  $('#zs-profile-button')?.addEventListener('click',()=>{selectCategory('profile');location.hash='#settings';});
  $('#zs-reset-profile')?.addEventListener('click',()=>{if(!identity.signedIn)return;for(const field of ['avatar','division'])p[field]=defaults[field];save();syncFields();render();});
  $('#zs-reset-layout')?.addEventListener('click',()=>{for(const field of ['layout','showSearch','showSlogan','showGreeting'])p[field]=defaults[field];save();syncFields();render();});
  $('#accent-input')?.addEventListener('input',accent);
  new MutationObserver(accent).observe(root,{attributes:true,attributeFilter:['data-cr-theme']});
  const settings=$('[data-view="settings"]');
  if(settings)new MutationObserver(()=>{if(!settings.hidden){refreshStats();accent();}}).observe(settings,{attributes:true,attributeFilter:['hidden']});
  const home=$('.zentra-home');
  if(home)new MutationObserver(()=>{if(home.hidden)$('.zentra-discovery')?.classList.remove('zs-temporary-search');}).observe(home,{attributes:true,attributeFilter:['hidden']});
  // Interface tones are synthesized locally; startup uses the original bundled MP3.
  let audio=null;
  function status(message){const el=$('#zs-audio-status');if(el)el.textContent=message;}
  const notes={signature:[[220,0,.36],[330,.13,.42],[440,.27,.52],[660,.43,.64]],nav:[[440,0,.10],[550,.055,.12]],portal:[[220,0,.22],[330,.08,.22],[494,.16,.35]]};
  function play(kind,preview=false){
    if((!p.sound&&!preview)||p.volume===0)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){status('Interface audio is unavailable in this browser.');return;}
    try{
      audio ||= new Audio();
      const sound=()=>{
        if(audio.state!=='running'){status('Tap the preview button to enable audio.');return;}
        const start=audio.currentTime+.02;
        for(const [freq,delay,duration] of notes[kind]){
          const osc=audio.createOscillator(),gain=audio.createGain();
          osc.type='sine';osc.frequency.value=freq;
          const t=start+delay,level=Math.max(.0001,p.volume/100*.065);
          gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.025);
          gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
          osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+duration+.015);
          osc.onended=()=>{osc.disconnect();gain.disconnect();};
        }
      };
      if(audio.state==='running')sound();
      else if(navigator.userActivation?.isActive)audio.resume().then(sound).catch(()=>status('The browser blocked interface audio.'));
    }catch{status('Interface audio is unavailable in this browser.');}
  }
  let introAudio=null,previewAudio=null,startedAt=0;
  function stopAudio(which){if(which){which.pause();which.removeAttribute('src');which.load();}}
  function makeAudio(){const sound=new window.Audio();sound.preload='auto';sound.volume=p.volume/100;sound.src=new URL('./assets/sounds/'+p.soundPreset+'.mp3',document.baseURI).href;return sound;}
  function audioError(error){return error?.name==='NotAllowedError'?'Browser blocked playback. The sound can still be tested with Preview in Audio settings.': 'Sound file unavailable or unsupported. Check the deployed assets/sounds folder.';}
  function previewSound(){stopAudio(previewAudio);previewAudio=makeAudio();const current=previewAudio;current.play().then(()=>status('Preview playing.')).catch(error=>{if(previewAudio===current)status(audioError(error));});}
  $('#zn-reset-audio')?.addEventListener('click',()=>{for(const field of ['sound','startupSound','navSound','portalSound','volume','soundPreset'])p[field]=defaults[field];save();syncFields();render();status('Audio defaults restored. Startup sound is enabled at 100%.');});
  $('#zs-sound-preview')?.addEventListener('click',previewSound);
  $('#zn-sound-stop')?.addEventListener('click',()=>{stopAudio(previewAudio);previewAudio=null;});
  document.addEventListener('zentra:sync-export',e=>{
    if(!e.detail)return;
    const allowed=['avatar','division','motion','customAccent','layout','showSearch','showSlogan','showGreeting','sound','startupSound','navSound','portalSound','volume','soundPreset'];
    e.detail.preferences=Object.fromEntries(allowed.map(k=>[k,p[k]]));
    e.detail.accent=$('#accent-input')?.value||'#ff921f';
  });
  document.addEventListener('zentra:sync-import',e=>{
    const raw=e.detail?.preferences;if(!raw||typeof raw!=='object')return;
    for(const [k,values] of Object.entries(choices))if(values.includes(raw[k]))p[k]=raw[k];
    for(const k of Object.keys(defaults))if(typeof defaults[k]==='boolean'&&typeof raw[k]==='boolean')p[k]=raw[k];
    if(Number.isFinite(raw.volume))p.volume=Math.max(0,Math.min(100,raw.volume));
    if(/^#[0-9a-f]{6}$/i.test(e.detail.accent||'')){const el=$('#accent-input');el.value=e.detail.accent;el.dispatchEvent(new Event('input',{bubbles:true}));}
    save();syncFields();render();
  });
  document.addEventListener('click',event=>{
    if(!p.sound)return;
    if(p.portalSound&&event.target.closest('a.zentra-portal[href]'))play('portal');
    else if(p.navSound&&event.target.closest('#nav a,.rail .mark,[data-video-tab],#zs-profile-button'))play('nav');
  });
  function startIntroSound(){
    if(!document.getElementById('zentra-startup')||!startedAt)return;
    if(!p.sound||!p.startupSound||p.volume===0){status('Startup sound is disabled in saved audio preferences.');return;}
    // Reuse the media element preloaded while the entrance logo was visible.
    if(!introAudio)introAudio=makeAudio();
    const current=introAudio;
    // Do not seek an uninitialized media element; start directly with the intro.
    current.play().then(()=>{if(introAudio===current)status('Startup soundtrack played.');}).catch(error=>{if(introAudio===current)status(audioError(error));});
  }
  document.addEventListener('zentra:intro-ready',()=>{
    if(!p.sound||!p.startupSound||p.volume===0)return;
    stopAudio(introAudio);introAudio=makeAudio();introAudio.load();
  });
  document.addEventListener('zentra:intro-start',event=>{
    startedAt=event.detail?.start||performance.now();const overlay=document.getElementById('zentra-startup');if(!overlay)return;
    startIntroSound();
  });
  document.addEventListener('zentra:intro-end',()=>{stopAudio(introAudio);introAudio=null;startedAt=0;});
  document.addEventListener('DOMContentLoaded',()=>{refreshStats();accent();},{once:true});
  window.addEventListener('load',()=>{refreshStats();accent();},{once:true});
  syncFields();render();refreshStats();
})();