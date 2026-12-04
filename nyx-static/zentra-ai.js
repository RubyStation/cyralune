import {guideReply} from './zentra-ai-core.js?v=3';
(() => {
'use strict';
const $=s=>document.querySelector(s), view=$('.zentra-ai-view');
if(!view)return;
const workspace=$('.zai-workspace'),history=$('#zai-history'),filter=$('#zai-filter'),input=$('#zai-input'),messages=$('#zai-messages'),welcome=$('#zai-welcome'),scroll=$('#zai-scroll'),privacy=$('#zai-privacy-dialog'),saveHistory=$('#zai-save-history');
const maxChats=30,maxMessages=60;
let key='',pref='',owner=null,allowed=false,remember=false,chats=[],active=null;
function id(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function fresh(){return {id:id(),title:'New chat',messages:[],updated:Date.now()};}
function safeChats(raw){
 if(!Array.isArray(raw))return [];
 return raw.filter(c=>c&&typeof c.id==='string'&&typeof c.title==='string'&&Array.isArray(c.messages)).slice(0,maxChats).map(c=>({id:c.id.slice(0,100),title:c.title.slice(0,80),updated:Number.isFinite(c.updated)?c.updated:0,messages:c.messages.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.text==='string').slice(-maxMessages).map(m=>({role:m.role,text:m.text.slice(0,6000)}))}));
}

function current(){return chats.find(c=>c.id===active)||chats[0];}
function persist(){
 if(!allowed||!owner)return;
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
  open.onclick=()=>{active=c.id;input.value='';resizeInput();draw();if(matchMedia('(max-width:800px)').matches)sidebar(false);};
  const rename=document.createElement('button');rename.type='button';rename.className='zai-icon';rename.textContent='⋯';rename.setAttribute('aria-label','Rename '+c.title);
  rename.onclick=()=>{const value=prompt('Conversation name',c.title);if(value===null||!value.trim())return;c.title=value.trim().slice(0,80);persist();drawHistory();};
  row.append(open,rename);history.append(row);
 }
}
function drawMessages(){
 const c=current();welcome.hidden=!!c.messages.length;messages.replaceChildren();
 for(const m of c.messages){
  const row=document.createElement('article');row.className='zai-message '+m.role;
  const avatar=document.createElement('span');avatar.className='zai-message-avatar';avatar.textContent=m.role==='user'?'◉':'✧';avatar.setAttribute('aria-hidden','true');
  const body=document.createElement('div');body.className='zai-message-body';
  const label=document.createElement('p');label.className='zai-message-label';label.textContent=m.role==='user'?'You':'Zentra guide';
  const p=document.createElement('p');p.className='zai-message-text';p.textContent=m.text;
  body.append(label,p);
  if(m.role==='assistant'){const copy=document.createElement('button');copy.type='button';copy.className='zai-copy';copy.textContent='Copy';copy.onclick=async()=>{try{await navigator.clipboard.writeText(m.text);copy.textContent='Copied';}catch{copy.textContent='Select text to copy';}};body.append(copy);}
  row.append(avatar,body);messages.append(row);
 }
 scroll.scrollTop=scroll.scrollHeight;
 $('#zai-delete').disabled=!c.messages.length&&chats.length===1;$('#zai-export').disabled=!c.messages.length;
}
function draw(){if(!allowed)return;drawHistory();drawMessages();}
function newChat(){if(!allowed)return;const existing=chats.find(c=>!c.messages.length);if(existing)active=existing.id;else if(chats.length<maxChats){const c=fresh();chats.unshift(c);active=c.id;}else{alert('Delete an old conversation to start another.');return;}input.value='';resizeInput();persist();draw();if(matchMedia('(max-width:800px)').matches)sidebar(false);input.focus();}
function resizeInput(){input.style.height='auto';input.style.height=Math.min(130,input.scrollHeight)+'px';$('#zai-count').textContent=input.value.length+' / 2000';$('#zai-send').disabled=!allowed||!input.value.trim();}
function lookup(query){const detail={query,results:[]};document.dispatchEvent(new CustomEvent('zentra:search',{detail}));return detail.results;}
function send(text){if(!allowed)return;text=String(text).trim().slice(0,2000);if(!text)return;const c=current();if(c.messages.length>=maxMessages){alert('This conversation is full. Start a new chat to continue.');return;}
 if(!c.messages.length)c.title=text.replace(/\s+/g,' ').slice(0,46);
 c.messages.push({role:'user',text},{role:'assistant',text:guideReply(text,lookup)});c.updated=Date.now();
 input.value='';resizeInput();persist();draw();input.focus();}
$('#zai-new').onclick=newChat;filter.oninput=drawHistory;
$('#zai-form').onsubmit=e=>{e.preventDefault();send(input.value);};
input.addEventListener('input',resizeInput);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value);}});
view.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>send(b.dataset.prompt));
$('#zai-delete').onclick=()=>{if(!allowed)return;if(!confirm('Delete this conversation?'))return;chats=chats.filter(c=>c.id!==active);if(!chats.length)chats=[fresh()];active=chats[0].id;input.value='';resizeInput();persist();draw();};
$('#zai-export').onclick=()=>{if(!allowed)return;const c=current();if(!c.messages.length)return;const content='Zentra local guide — '+c.title+'\n\n'+c.messages.map(m=>(m.role==='user'?'You':'Zentra guide')+':\n'+m.text).join('\n\n');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='zentra-conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('#zai-privacy').onclick=()=>{if(!allowed)return;saveHistory.checked=remember;privacy.showModal();};
$('#zai-privacy-close').onclick=()=>privacy.close();
saveHistory.onchange=()=>{if(!allowed)return;remember=saveHistory.checked;persist();};
$('#zai-clear').onclick=()=>{if(!allowed)return;if(!confirm('Clear all Zentra conversations on this device?'))return;chats=[fresh()];active=chats[0].id;input.value='';resizeInput();persist();draw();};
new MutationObserver(()=>{if(!view.hidden){draw();resizeInput();}}).observe(view,{attributes:true,attributeFilter:['hidden']});
function setRole(detail){
 const next=detail?.allowed===true&&typeof detail.uid==='string'&&detail.uid?detail.uid:null;
 if(next===owner&&allowed===!!next)return;
 if(allowed)persist();
 owner=next;allowed=!!next;workspace.hidden=!allowed;workspace.inert=!allowed;$('#zai-locked').hidden=allowed;
 input.value='';history.replaceChildren();messages.replaceChildren();filter.value='';
 if(privacy.open)privacy.close();
 remember=false;chats=[];active=null;key='';pref='';
 if(allowed){
  key='zentra-ai-history-v2:'+owner;pref='zentra-ai-remember-v2:'+owner;
  try{remember=localStorage.getItem(pref)==='true';if(remember)chats=safeChats(JSON.parse(localStorage.getItem(key)||'[]'));}catch{}
  if(!chats.length)chats=[fresh()];active=chats[0].id;persist();draw();
 }
 resizeInput();
}
$('#zai-signin').onclick=()=>document.dispatchEvent(new CustomEvent('zentra:ai-signin'));
$('#zai-refresh-role').onclick=()=>document.dispatchEvent(new CustomEvent('zentra:ai-role-check'));
document.addEventListener('zentra:ai-role',event=>setRole(event.detail));
document.dispatchEvent(new CustomEvent('zentra:ai-role-check'));
resizeInput();
})();