(() => {
'use strict';
const $=s=>document.querySelector(s),root=document.documentElement;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const updates=[
{id:'1.6.0',title:'Zentra Intelligence preview',date:'December 4, 2026',body:'Text-chat infrastructure preview: simulated streaming, bounded context, Markdown, stop and regenerate, and a local-only mock backend with automated tests. No live model or paid API is connected. Voice is deferred.'},
{id:'1.5.6',title:'Classic returns',date:'December 4, 2026',body:'The original entrance and soundtrack controls return. Game startup now reports missing files more clearly, and Subway Surfers loads its dependency script before its entry script.'},
{id:'1.5.5',title:'Ribbon Relay',date:'December 4, 2026',body:'Ribbon Relay is the permanent introduction, with a gradual orange gradient, a stationary completed mark and a measured glide into Home. Choose one of three original synchronized sounds or Silent in Audio settings.'},
{id:'1.5.4',title:'Startup Studio III',date:'December 4, 2026',body:'Four independent logo-driven compositions replace the previous eight trials. All startup animations are silent. Classic and Blueprint are preserved, and homepage motion stays disabled.'},
{id:'1.5.3',title:'Startup Studio II',date:'December 4, 2026',body:'Eight geometric animation experiments with real shape interpolation, plus Blueprint and Classic. Preview every style and save a favorite. Blueprint remains the default.'},
{id:'1.5.2',title:'Blueprint',date:'December 4, 2026',body:'Blueprint is the default introduction: traced outlines, a precise assembly snap, three colors fading into orange, a left-to-right wordmark reveal and a smooth landing on a still homepage. Classic and the earlier studio are archived.'},
{id:'1.5.1',title:'Startup Studio',date:'December 4, 2026',body:'Seven selectable introduction styles, instant full-screen previews and a saved default. Classic is preserved.'},
{id:'1.5.0',title:'Zentra Local & New Entrance',date:'December 4, 2026',body:'No accounts or permissions. Local personalization, local guide and a redesigned Enter Zentra button. The existing animated intro and soundtrack are retained.'},
{id:'1.4.0',title:'Zentra AI workspace preview',date:'December 3, 2026',body:'A monochrome chat workspace with local catalog help, conversation controls and optional on-device history. A general-purpose model is not connected yet.'},
{id:'1.3.0',title:'Zentra Studio & Pulse',date:'December 3, 2026',body:'Theme presets and Sound Studio.'},
{id:'1.2.1',title:'Glass controls',date:'December 3, 2026',body:'Improved glass controls.'},
{id:'1.2.0',title:'Make Zentra yours',date:'December 3, 2026',body:'Personalization, profiles, interface sounds, and organized Settings.'}
];
const pulse=$('#zn-pulse'),list=$('#zn-pulse-list'),dot=$('#zn-pulse-dot');
function drawPulse(){const raw=read('zentra-pulse-read-v1',[]),seen=new Set(Array.isArray(raw)?raw:[]);list.replaceChildren(...updates.map(u=>{const el=document.createElement('article');el.className='zn-pulse-entry';const meta=document.createElement('small');meta.textContent='v'+u.id+' · '+u.date+(seen.has(u.id)?'':' · New');const h=document.createElement('h3');h.textContent=u.title;const p=document.createElement('p');p.textContent=u.body;el.append(meta,h,p);return el;}));dot.hidden=updates.every(u=>seen.has(u.id));}
$('#zn-pulse-open')?.addEventListener('click',()=>{drawPulse();if(!pulse.open)pulse.showModal();});
$('#zn-pulse-close')?.addEventListener('click',()=>pulse.close());
$('#zn-pulse-read')?.addEventListener('click',()=>{store('zentra-pulse-read-v1',updates.map(u=>u.id));drawPulse();});
drawPulse();
const validColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v), finishes=['soft','clear','deep'];
const validTheme=t=>t&&typeof t.name==='string'&&validColor(t.color)&&finishes.includes(t.glass);
let presets=read('zentra-theme-presets-v1',[]);presets=Array.isArray(presets)?presets.filter(validTheme).slice(0,12):[];
const color=$('#zn-theme-color'),glass=$('#zn-glass'),name=$('#zn-theme-name'),preview=$('#zn-theme-preview'),themeStatus=$('#zn-theme-status');
const active=read('zentra-theme-active-v1',null);
function finish(v){root.dataset.znGlass=finishes.includes(v)?v:'soft';}
if(validTheme(active)){finish(active.glass);color.value=active.color;glass.value=active.glass;}else finish('soft');
function previewTheme(){preview.style.setProperty('--zn-preview-accent',color.value);preview.dataset.finish=glass.value;}
function apply(t){if(!validTheme(t))return;finish(t.glass);color.value=t.color;glass.value=t.glass;name.value=t.name;store('zentra-theme-active-v1',t);const accent=$('#accent-input'),toggle=$('#zs-custom-accent');accent.value=t.color;accent.dispatchEvent(new Event('input',{bubbles:true}));toggle.checked=true;toggle.dispatchEvent(new Event('change',{bubbles:true}));previewTheme();themeStatus.textContent='Applied '+t.name+'.';}
function drawThemes(){const el=$('#zn-theme-list');el.replaceChildren();if(!presets.length){el.textContent='No saved themes yet.';return;}presets.forEach((t,i)=>{const row=document.createElement('div');row.className='zn-theme-row';const sample=document.createElement('span');sample.className='zn-theme-swatch';sample.style.background=t.color;const title=document.createElement('span');title.textContent=t.name;const use=document.createElement('button');use.type='button';use.className='button';use.textContent='Apply';use.onclick=()=>apply(t);const remove=document.createElement('button');remove.type='button';remove.className='button';remove.textContent='Remove';remove.onclick=()=>{presets.splice(i,1);store('zentra-theme-presets-v1',presets);drawThemes();};row.append(sample,title,use,remove);el.append(row);});}
color.addEventListener('input',previewTheme);glass.addEventListener('change',previewTheme);
$('#zn-theme-save').addEventListener('click',()=>{const t={name:name.value.trim().slice(0,24)||'My theme',color:color.value,glass:glass.value};const i=presets.findIndex(x=>x.name===t.name);if(i>=0)presets[i]=t;else if(presets.length<12)presets.push(t);else{themeStatus.textContent='Remove a preset before saving another.';return;}store('zentra-theme-presets-v1',presets);apply(t);drawThemes();});
$('#zn-theme-default').addEventListener('click',()=>{finish('soft');store('zentra-theme-active-v1',null);const toggle=$('#zs-custom-accent');toggle.checked=false;toggle.dispatchEvent(new Event('change',{bubbles:true}));themeStatus.textContent='Division colors restored.';});
previewTheme();drawThemes();
})();