import {containsLikelyPrivateText,containsLikelyPrivateContext} from './zentra-ai-safety.mjs?v=1';
import {localPreviewSession,requestLocalPreview} from './zentra-local-preview.mjs?v=1';
import {guideReply} from './zentra-ai-core.js?v=4';
import {buildContext,createLimiter,mockReply,chunks} from './zentra-ai-preview.mjs?v=1';
(() => {
'use strict';
const $=s=>document.querySelector(s), view=$('.zentra-ai-view');
if(!view)return;
const workspace=$('.zai-workspace'),history=$('#zai-history'),filter=$('#zai-filter'),input=$('#zai-input'),messages=$('#zai-messages'),welcome=$('#zai-welcome'),scroll=$('#zai-scroll'),privacy=$('#zai-privacy-dialog'),saveHistory=$('#zai-save-history');
const maxChats=30,maxMessages=60;
const key='zentra-ai-local-history-v1',pref='zentra-ai-local-remember-v1';
let remember=false,chats=[],active=null,job=null;
const limiter=createLimiter();
const localSession=localPreviewSession(location,document.querySelector('meta[name="zentra-loopback-preview"]')?.content);
const status=(text)=>{$('#zai-status').textContent=text;};
function id(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function fresh(){return {id:id(),title:'New chat',messages:[],updated:Date.now()};}
function safeChats(raw){
 if(!Array.isArray(raw))return [];
 return raw.filter(c=>c&&typeof c.id==='string'&&typeof c.title==='string'&&Array.isArray(c.messages)).slice(0,maxChats).map(c=>({id:c.id.slice(0,100),title:c.title.slice(0,80),updated:Number.isFinite(c.updated)?c.updated:0,messages:c.messages.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.text==='string').slice(-maxMessages).map(m=>({role:m.role,text:m.text.slice(0,6000)}))}));
}

try{remember=localStorage.getItem(pref)==='true';if(remember)chats=safeChats(JSON.parse(localStorage.getItem(key)||'[]'));}catch{}
if(!chats.length)chats=[fresh()];active=chats[0].id;
function current(){return chats.find(c=>c.id===active)||chats[0];}
function persist(){
 try{localStorage.setItem(pref,String(remember));if(remember)localStorage.setItem(key,JSON.stringify(chats));else localStorage.removeItem(key);}
 catch{if(remember){remember=false;try{localStorage.removeItem(key);localStorage.setItem(pref,'false');}catch{}}}
 saveHistory.checked=remember;$('#zai-history-mode').textContent=remember?'Saved on this device':'Session-only history';
}
function sidebar(open){workspace.classList.toggle('zai-collapsed',!open);$('#zai-sidebar-toggle').setAttribute('aria-expanded',String(open));}
sidebar(!matchMedia('(max-width:800px)').matches);
$('#zai-sidebar-toggle').onclick=()=>sidebar(workspace.classList.contains('zai-collapsed'));
$('#zai-sidebar-close').onclick=()=>sidebar(false);
function drawHistory(){
 const term=filter.value.trim().toLowerCase();history.replaceChildren();
 const ordered=[...chats].sort((a,b)=>b.updated-a.updated).filter(c=>!term||c.title.toLowerCase().includes(term));
 if(!ordered.length){const p=document.createElement('p');p.className='zai-history-empty';p.textContent='No matching conversations.';history.append(p);return;}
 for(const c of ordered){
  const row=document.createElement('div');row.className='zai-history-row'+(c.id===active?' active':'');
  const open=document.createElement('button');open.type='button';open.className='zai-history-item';open.textContent=c.title;open.title=c.title;open.setAttribute('aria-current',c.id===active?'true':'false');
  open.onclick=()=>{stop();active=c.id;input.value='';resizeInput();draw();if(matchMedia('(max-width:800px)').matches)sidebar(false);};
  const rename=document.createElement('button');rename.type='button';rename.className='zai-icon';rename.textContent='⋯';rename.setAttribute('aria-label','Rename '+c.title);
  rename.onclick=()=>{const value=prompt('Conversation name',c.title);if(value===null||!value.trim())return;if(containsLikelyPrivateText(value)){status('Remove private information from the conversation name.');return;}c.title=value.trim().slice(0,80);persist();drawHistory();};
  row.append(open,rename);history.append(row);
 }
}
// A deliberately small Markdown subset. Raw HTML, links and script markup
// are always rendered as literal text. Never assign model output to innerHTML.
function renderMarkdown(parent,text){
 const inline=(el,value)=>{
  const pattern=/(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
  let last=0;
  for(const m of value.matchAll(pattern)){
   el.append(document.createTextNode(value.slice(last,m.index)));
   const tag=m[0].startsWith('\x60')?'code':m[0].startsWith('**')?'strong':'em';
   const n=document.createElement(tag),cut=tag==='strong'?2:1;n.textContent=m[0].slice(cut,-cut);el.append(n);last=m.index+m[0].length;
  }
  el.append(document.createTextNode(value.slice(last)));
 };
 const lines=String(text).split('\n');let code=null,list=null;
 for(const line of lines){
  if(/^\x60{3}/.test(line)){
   if(code){code=null;}else{const pre=document.createElement('pre');code=document.createElement('code');pre.append(code);parent.append(pre);}list=null;continue;
  }
  if(code){code.append(document.createTextNode(line+'\n'));continue;}
  const heading=line.match(/^(#{1,3})\s+(.+)$/);
  const item=line.match(/^[-*]\s+(.+)$/);
  if(item){if(!list){list=document.createElement('ul');parent.append(list);}const li=document.createElement('li');inline(li,item[1]);list.append(li);continue;}
  list=null;
  if(!line.trim())continue;
  const node=document.createElement(heading?'h'+(heading[1].length+2):'p');inline(node,heading?heading[2]:line);parent.append(node);
 }
}

function drawMessages(){
 const c=current();welcome.hidden=!!c.messages.length;messages.replaceChildren();
 for(const m of c.messages){
  const row=document.createElement('article');row.className='zai-message '+m.role;
  const avatar=document.createElement('span');avatar.className='zai-message-avatar';avatar.textContent=m.role==='user'?'◉':'✧';avatar.setAttribute('aria-hidden','true');
  const body=document.createElement('div');body.className='zai-message-body';
  const label=document.createElement('p');label.className='zai-message-label';label.textContent=m.role==='user'?'You':'Zentra · local test';
  const p=document.createElement('div');p.className='zai-message-text';if(m.role==='assistant'&&m!==job?.answer)renderMarkdown(p,m.text);else p.textContent=m.text||'Preparing test response…';
  body.append(label,p);
  if(m.role==='assistant'&&m!==job?.answer){const copy=document.createElement('button');copy.type='button';copy.className='zai-copy';copy.textContent='Copy';copy.onclick=async()=>{try{await navigator.clipboard.writeText(m.text);copy.textContent='Copied';}catch{copy.textContent='Select text to copy';}};body.append(copy);}
  row.append(avatar,body);messages.append(row);
 }
 scroll.scrollTop=scroll.scrollHeight;
 $('#zai-delete').disabled=!c.messages.length&&chats.length===1;$('#zai-export').disabled=!c.messages.length;
 $('#zai-regenerate').disabled=!!job||!c.messages.some(m=>m.role==='user');
}
function draw(){drawHistory();drawMessages();}
function newChat(){stop();const existing=chats.find(c=>!c.messages.length);if(existing)active=existing.id;else if(chats.length<maxChats){const c=fresh();chats.unshift(c);active=c.id;}else{alert('Delete an old conversation to start another.');return;}input.value='';resizeInput();persist();draw();if(matchMedia('(max-width:800px)').matches)sidebar(false);input.focus();}
function resizeInput(){input.style.height='auto';input.style.height=Math.min(130,input.scrollHeight)+'px';$('#zai-count').textContent=input.value.length+' / 2000';$('#zai-send').disabled=!!job||!input.value.trim();$('#zai-stop').hidden=!job;$('#zai-send').hidden=!!job;}
function lookup(query){const detail={query,results:[]};document.dispatchEvent(new CustomEvent('zentra:search',{detail}));return detail.results;}
function stop(){
 if(!job)return;
 const j=job;job=null;clearTimeout(j.timer);j.controller?.abort();
 if(!j.answer.text.trim())j.chat.messages.pop();
 j.chat.updated=Date.now();persist();draw();resizeInput();status('Response stopped. Regenerate to try again.');
}
async function generateLocal(c){
 let context;
 try{context=buildContext(c.messages);if(containsLikelyPrivateContext(context))throw Error();}catch{status('Start a new chat without private information.');return;}
 const answer={role:'assistant',text:''},controller=new AbortController(),j={chat:c,answer,timer:0,controller};
 c.messages.push(answer);job=j;status('Requesting a local backend test response…');draw();resizeInput();
 try{const reply=await requestLocalPreview(localSession,context,controller.signal);if(job!==j)return;if(containsLikelyPrivateText(reply))throw Error();answer.text=reply;job=null;c.updated=Date.now();persist();draw();resizeInput();status('Received from local backend · no paid API connected.');}
 catch{if(job!==j)return;job=null;c.messages.pop();persist();draw();resizeInput();status('Backend preview only accepts a single Test formatting or Test markdown prompt in a new chat. Check the server if the test fails.');}
}
function generate(c){
 if(job)return;
 if(!limiter.take()){status('Test rate limit reached. Try again in a minute.');return;}
 if(localSession){generateLocal(c);return;}
 let response;
 try{const context=buildContext(c.messages);if(containsLikelyPrivateContext(context)){status('This conversation contains possible private information. Start a new chat without it.');return;}response=mockReply(context,prompt=>guideReply(prompt,lookup));if(containsLikelyPrivateText(response)){status('A response was withheld because it may contain private information.');return;}}
 catch{status('Conversation could not be processed. Start a new chat or regenerate.');return;}
 const answer={role:'assistant',text:''},parts=chunks(response,12),j={chat:c,answer,timer:0};c.messages.push(answer);job=j;
 status('Streaming a local test response…');draw();resizeInput();
 let i=0;
 // Keep the mock response cancellable for at least four seconds.
 const interval=Math.max(90,Math.ceil(4000/Math.max(parts.length,1)));
 function tick(){
  if(job!==j)return;
  if(i<parts.length){answer.text+=parts[i++];if(current()===c)drawMessages();j.timer=setTimeout(tick,interval);return;}
  job=null;c.updated=Date.now();persist();draw();resizeInput();status('Local test complete · no paid API connected.');
 }
 j.timer=setTimeout(tick,350);
}
function send(text){
 text=String(text).trim().slice(0,2000);if(localSession&&/^test (?:formatting|markdown)$/i.test(text))text=text.toLowerCase();if(!text||job)return;if(containsLikelyPrivateText(text)){status('Remove possible passwords, credentials, contact details or personal identifiers before sending.');return;}const c=current();
 // An interrupted request may leave a final user turn. Replace it before
 // generating to maintain alternating roles and avoid an invalid context.
 if(c.messages.at(-1)?.role==='user')c.messages.pop();
 if(c.messages.length+2>maxMessages){status('This conversation is full. Start a new chat.');return;}
 if(!c.messages.length)c.title=text.replace(/\s+/g,' ').slice(0,46);
 c.messages.push({role:'user',text});c.updated=Date.now();input.value='';persist();draw();resizeInput();generate(c);input.focus();
}
$('#zai-stop').onclick=stop;
$('#zai-regenerate').onclick=()=>{
 if(job)return;const c=current();
 if(c.messages.at(-1)?.role==='assistant')c.messages.pop();
 if(c.messages.at(-1)?.role!=='user')return;
 persist();draw();generate(c);
};
$('#zai-new').onclick=newChat;filter.oninput=drawHistory;
$('#zai-form').onsubmit=e=>{e.preventDefault();send(input.value);};
input.addEventListener('input',resizeInput);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value);}});
view.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>send(b.dataset.prompt));
$('#zai-delete').onclick=()=>{if(!confirm('Delete this conversation?'))return;stop();chats=chats.filter(c=>c.id!==active);if(!chats.length)chats=[fresh()];active=chats[0].id;input.value='';resizeInput();persist();draw();};
$('#zai-export').onclick=()=>{const c=current();if(!c.messages.length)return;const content='Zentra local test — '+c.title+'\n\n'+c.messages.map(m=>(m.role==='user'?'You':'Zentra local test')+':\n'+m.text).join('\n\n');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='zentra-conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('#zai-privacy').onclick=()=>{saveHistory.checked=remember;privacy.showModal();};
$('#zai-privacy-close').onclick=()=>privacy.close();
saveHistory.onchange=()=>{remember=saveHistory.checked;persist();};
$('#zai-clear').onclick=()=>{if(!confirm('Clear all Zentra conversations on this device?'))return;stop();chats=[fresh()];active=chats[0].id;input.value='';resizeInput();persist();draw();};
new MutationObserver(()=>{if(!view.hidden){draw();resizeInput();}}).observe(view,{attributes:true,attributeFilter:['hidden']});
persist();draw();resizeInput();
})();
