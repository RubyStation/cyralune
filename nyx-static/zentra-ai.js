import {containsLikelyPrivateText,containsLikelyPrivateContext} from './zentra-ai-safety.mjs?v=1';
import {localPreviewSession,requestLocalPreview} from './zentra-local-preview.mjs?v=1';
import {guideReply} from './zentra-ai-core.js?v=4';
import {buildContext,createLimiter,mockReply,chunks,renderChatText} from './zentra-ai-preview.mjs?v=2';
(() => {
'use strict';
const $=s=>document.querySelector(s), view=$('.zentra-ai-view');
if(!view)return;
const workspace=$('.zai-workspace'),history=$('#zai-history'),filter=$('#zai-filter'),input=$('#zai-input'),messages=$('#zai-messages'),welcome=$('#zai-welcome'),scroll=$('#zai-scroll'),privacy=$('#zai-privacy-dialog');
const maxChats=30,maxMessages=60;
let chats=[],active=null,job=null;
const limiter=createLimiter();
const localSession=localPreviewSession(location,document.querySelector('meta[name="zentra-loopback-preview"]')?.content);
const status=(text)=>{$('#zai-status').textContent=text;};
function id(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function fresh(){return {id:id(),title:'New chat',messages:[],updated:Date.now()};}
// Chat history is session-only. Do not read or write saved conversations.
chats=[fresh()];active=chats[0].id;
function current(){return chats.find(c=>c.id===active)||chats[0];}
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
  rename.onclick=()=>{const value=prompt('Conversation name',c.title);if(value===null||!value.trim())return;if(containsLikelyPrivateText(value)){status('Remove private information from the conversation name.');return;}c.title=value.trim().slice(0,80);drawHistory();};
  row.append(open,rename);history.append(row);
 }
}
function drawMessages(){
 const c=current();welcome.hidden=!!c.messages.length;messages.replaceChildren();
 for(const m of c.messages){
  const row=document.createElement('article');row.className='zai-message '+m.role;
  const avatar=document.createElement('span');avatar.className='zai-message-avatar';avatar.textContent=m.role==='user'?'◉':'✧';avatar.setAttribute('aria-hidden','true');
  const body=document.createElement('div');body.className='zai-message-body';
  const label=document.createElement('p');label.className='zai-message-label';label.textContent=m.role==='user'?'You':'Zentra';
  const p=document.createElement('div');p.className='zai-message-text';renderChatText(p,m.text||'Thinking…');
  body.append(label,p);
  if(m.role==='assistant'&&m!==job?.answer){const copy=document.createElement('button');copy.type='button';copy.className='zai-copy';copy.textContent='Copy';copy.onclick=async()=>{try{await navigator.clipboard.writeText(m.text);copy.textContent='Copied';}catch{copy.textContent='Select text to copy';}};body.append(copy);}
  row.append(avatar,body);messages.append(row);
 }
 scroll.scrollTop=scroll.scrollHeight;
 $('#zai-delete').disabled=!c.messages.length&&chats.length===1;$('#zai-export').disabled=!c.messages.length;
 $('#zai-regenerate').disabled=!!job||!c.messages.some(m=>m.role==='user');
}
function draw(){drawHistory();drawMessages();}
function newChat(){stop();const existing=chats.find(c=>!c.messages.length);if(existing)active=existing.id;else if(chats.length<maxChats){const c=fresh();chats.unshift(c);active=c.id;}else{alert('Delete an old conversation to start another.');return;}input.value='';resizeInput();draw();if(matchMedia('(max-width:800px)').matches)sidebar(false);input.focus();}
function resizeInput(){input.style.height='auto';input.style.height=Math.min(130,input.scrollHeight)+'px';$('#zai-count').textContent=input.value.length+' / 2000';$('#zai-send').disabled=!!job||!input.value.trim();$('#zai-stop').hidden=!job;$('#zai-send').hidden=!!job;}
function lookup(query){const detail={query,results:[]};document.dispatchEvent(new CustomEvent('zentra:search',{detail}));return detail.results;}
function stop(){
 if(!job)return;
 const j=job;job=null;clearTimeout(j.timer);j.controller?.abort();
 if(!j.answer.text.trim())j.chat.messages.pop();
 j.chat.updated=Date.now();draw();resizeInput();status('Response stopped. Regenerate to try again.');
}
async function generateLocal(c){
 let context;
 try{context=buildContext(c.messages);if(containsLikelyPrivateContext(context))throw Error();}catch{status('Start a new chat without private information.');return;}
 const answer={role:'assistant',text:''},controller=new AbortController(),j={chat:c,answer,timer:0,controller};
 c.messages.push(answer);job=j;status('Requesting a local backend test response…');draw();resizeInput();
 try{const reply=await requestLocalPreview(localSession,context,controller.signal);if(job!==j)return;if(containsLikelyPrivateText(reply))throw Error();answer.text=reply;job=null;c.updated=Date.now();draw();resizeInput();status('Received from local backend · no paid API connected.');}
 catch{if(job!==j)return;job=null;c.messages.pop();draw();resizeInput();status('Backend preview only accepts a single Test formatting or Test markdown prompt in a new chat. Check the server if the test fails.');}
}
const ZENTRA_CHAT_URL=['localhost','127.0.0.1'].includes(location.hostname)?'http://localhost:8888/api/zentra-chat':'https://cyralune.netlify.app/api/zentra-chat';
async function generate(c){
 if(job)return;
 if(!limiter.take()){status('Too many messages. Try again in a minute.');return;}
 try{if(containsLikelyPrivateContext(buildContext(c.messages))){status('This conversation contains possible private information. Start a new chat without it.');return;}}catch{status('Start a new chat without private information.');return;}
 const payload=c.messages.filter(m=>(m.role==='user'||m.role==='assistant')&&m.text&&m.text.trim()).slice(-10).map(m=>({role:m.role,content:String(m.text).slice(0,2000)}));
 if(!payload.length||payload[payload.length-1].role!=='user')return;
 const answer={role:'assistant',text:''},controller=new AbortController(),j={chat:c,answer,timer:0,controller};
 c.messages.push(answer);job=j;status('Zentra is thinking…');draw();resizeInput();
 const timeout=setTimeout(()=>controller.abort(),20000);
 try{
  const r=await fetch(ZENTRA_CHAT_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:payload}),signal:controller.signal});
  const d=await r.json().catch(()=>({}));
  if(job!==j)return;
  if(!r.ok||typeof d.reply!=='string')throw new Error(typeof d.error==='string'?d.error:'Something went wrong. Please try again.');
  if(containsLikelyPrivateText(d.reply))throw new Error('A response was withheld because it may contain private information.');
  answer.text=d.reply;job=null;c.updated=Date.now();draw();resizeInput();status('Reply received.');
 }catch(e){
  if(job!==j)return;
  job=null;c.messages.pop();draw();resizeInput();
  if(e.name==='AbortError')status('The request timed out. Please try again.');
  else if(e.name==='TypeError')status('Could not reach Zentra. Please try again.');
  else status(e.message||'Something went wrong. Please try again.');
 }finally{clearTimeout(timeout);}
}
function send(text){
 text=String(text).trim().slice(0,2000);if(localSession&&/^test (?:formatting|markdown)$/i.test(text))text=text.toLowerCase();if(!text||job)return;if(containsLikelyPrivateText(text)){status('Remove possible passwords, credentials, contact details or personal identifiers before sending.');return;}const c=current();
 // An interrupted request may leave a final user turn. Replace it before
 // generating to maintain alternating roles and avoid an invalid context.
 if(c.messages.at(-1)?.role==='user')c.messages.pop();
 if(c.messages.length+2>maxMessages){status('This conversation is full. Start a new chat.');return;}
 if(!c.messages.length)c.title=text.replace(/\s+/g,' ').slice(0,46);
 c.messages.push({role:'user',text});c.updated=Date.now();input.value='';draw();resizeInput();generate(c);input.focus();
}
$('#zai-stop').onclick=stop;
$('#zai-regenerate').onclick=()=>{
 if(job)return;const c=current();
 if(c.messages.at(-1)?.role==='assistant')c.messages.pop();
 if(c.messages.at(-1)?.role!=='user')return;
 draw();generate(c);
};
$('#zai-new').onclick=newChat;filter.oninput=drawHistory;
$('#zai-form').onsubmit=e=>{e.preventDefault();send(input.value);};
input.addEventListener('input',resizeInput);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value);}});
view.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>send(b.dataset.prompt));
$('#zai-delete').onclick=()=>{if(!confirm('Delete this conversation?'))return;stop();chats=chats.filter(c=>c.id!==active);if(!chats.length)chats=[fresh()];active=chats[0].id;input.value='';resizeInput();draw();};
$('#zai-export').onclick=()=>{const c=current();if(!c.messages.length)return;const content='Zentra local test — '+c.title+'\n\n'+c.messages.map(m=>(m.role==='user'?'You':'Zentra')+':\n'+m.text).join('\n\n');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='zentra-conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('#zai-privacy').onclick=()=>privacy.showModal();
$('#zai-privacy-close').onclick=()=>privacy.close();
$('#zai-clear').onclick=()=>{if(!confirm('Clear all conversations in this session?'))return;stop();chats=[fresh()];active=chats[0].id;input.value='';resizeInput();draw();};
new MutationObserver(()=>{if(!view.hidden){draw();resizeInput();}}).observe(view,{attributes:true,attributeFilter:['hidden']});
draw();resizeInput();
})();
