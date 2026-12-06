import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const html=await readFile(new URL('../nyx-static/studies.html',import.meta.url),'utf8');
const js=await readFile(new URL('../nyx-static/zentra-personal.js',import.meta.url),'utf8');

test('visitor UI has no profile, name, avatar, greeting or account-creation controls',()=>{
 assert.doesNotMatch(html,/zs-profile|data-zs-(?:avatar|name|division)|zs-(?:name|avatar|division|greeting|show-greeting|reset-profile)|data-zs-(?:category|group)="profile"|create an account|sign up|register an account/i);
 assert.match(html,/data-zs-category="appearance" aria-pressed="true"/);
 assert.match(html,/data-zs-group="appearance" aria-label="Appearance"/);
 for(const category of ['home','audio','performance','data','about','studio']){
  assert.match(html,new RegExp('data-zs-category="'+category+'"'));
  assert.match(html,new RegExp('data-zs-group="'+category+'"'));
 }
 const data=html.match(/data-zs-group="data".*?<\/section>/s)?.[0];
 assert.match(data,/Your activity/);
 assert.match(html,/id="zn-pulse-open"/);
 assert.match(html,/id="go-search"/);
 assert.match(html,/id="zai-privacy-dialog"/);
});
test('legacy profile preferences are removed without altering audio, appearance or homepage settings',()=>{
 const key='zentra-personal-v1';
 const original={name:'Old nickname',avatar:'star',division:'games',showGreeting:true,
  motion:'reduced',layout:'compact',customAccent:true,showSearch:false,showSlogan:false,
  sound:true,startupSound:false,navSound:false,portalSound:true,volume:42,soundPreset:'04-eclipse'};
 const storage=new Map([[key,JSON.stringify(original)],['other-library','untouched']]);
 const root={dataset:{},style:{setProperty(){}}};
 const document={documentElement:root,querySelector:()=>null,querySelectorAll:()=>[],
  addEventListener(){},dispatchEvent(){}};
 runInNewContext(js,{document,window:{addEventListener(){}},MutationObserver:class{observe(){}},
  CustomEvent:class{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 const current=JSON.parse(storage.get(key));
 for(const removed of ['name','avatar','division','showGreeting'])assert.equal(Object.hasOwn(current,removed),false);
 for(const [k,v] of Object.entries(current))assert.equal(v,original[k]);
 assert.equal(storage.get('other-library'),'untouched');
 assert.equal(root.dataset.zsMotion,'reduced');
 assert.equal(root.dataset.zsLayout,'compact');
 assert.equal(root.dataset.zsSearch,'off');
 assert.equal(root.dataset.zsAccent,'custom');
});
