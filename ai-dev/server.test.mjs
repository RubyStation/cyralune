import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMessages,buildContext,createLimiter,mockReply,chunks} from '../nyx-static/zentra-ai-preview.mjs';
import {createDevServer} from './server.mjs';
const user=text=>({role:'user',text}),assistant=text=>({role:'assistant',text});
test('validates roles and message limits',()=>{
 assert.throws(()=>validateMessages([assistant('x')]));
 assert.throws(()=>validateMessages([user('x'.repeat(2001))]));
 assert.throws(()=>validateMessages([user('x'),user('y')]));
 assert.throws(()=>validateMessages([user('x'),assistant('y')]));
 assert.deepEqual(validateMessages([user('hello')]),[user('hello')]);
});
test('context recall, context trimming and unicode chunks',()=>{
 const c=[user('first message'),assistant('ok'),user('What did I just ask?')];
 assert.match(mockReply(c),/first message/);
 const many=Array.from({length:51},(_,i)=>i%2?assistant('a'):user('u'));
 assert.ok(buildContext(many).length<=20);
 assert.equal(chunks('a😀b',1).join(''),'a😀b');
});
test('rate limit resets',()=>{let t=0;const l=createLimiter(()=>t,2,100);assert.ok(l.take());assert.ok(l.take());assert.equal(l.take(),false);t=100;assert.ok(l.take());});
test('HTTP mock contract and access controls',async t=>{
 const {server,token}=createDevServer({limit:5});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port;
 const headers={authorization:'Bearer '+token,'content-type':'application/json'};
 const post=(messages,h=headers)=>fetch(url+'/chat',{method:'POST',headers:h,body:JSON.stringify({messages})});
 assert.equal((await fetch(url+'/health')).status,200);
 assert.equal((await post([user('test formatting')],{'content-type':'application/json'})).status,401);
 assert.equal((await post([user('hello')],{...headers,origin:'https://example.com'})).status,403);
 assert.equal((await post([assistant('bad')])).status,400);
 const r=await post([user('test formatting')]);assert.equal(r.status,200);
 const events=(await r.text()).trim().split('\n').map(JSON.parse);
 assert.equal(events.at(-1).mode,'mock');assert.match(events.slice(0,-1).map(x=>x.text).join(''),/Formatting test/);
});

import {assertMockConfig,createDailyQuota} from './guard.mjs';
test('live provider fails closed',()=>{
 assert.throws(()=>assertMockConfig({ZENTRA_AI_MODE:'live'}));
 assert.equal(assertMockConfig({}).paidRequestsAllowed,false);
 assert.throws(()=>createDevServer({env:{ZENTRA_AI_MODE:'live'}}));
});
test('daily quotas are atomic and reset on UTC day change',()=>{
 let t=0;const q=createDailyQuota({now:()=>t,limits:{requests:2,inputChars:10,outputChars:10}});
 assert.equal(q.reserve(5,5),true);assert.equal(q.reserve(6,1),false);
 assert.equal(q.snapshot().used.requests,1);assert.equal(q.reserve(5,5),true);
 assert.equal(q.reserve(0,0),false);t=86400000;assert.equal(q.reserve(10,10),true);
 assert.equal(q.snapshot().used.requests,1);assert.equal(q.reserve(-1,0),false);
});
test('HTTP usage and daily cap',async t=>{
 const {server,token}=createDevServer({env:{},quotas:{requests:1}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port,headers={authorization:'Bearer '+token,'content-type':'application/json'};
 assert.equal((await fetch(url+'/usage')).status,401);
 const send=()=>fetch(url+'/chat',{method:'POST',headers,body:JSON.stringify({messages:[user('hello')]})});
 const first=await send();assert.equal(first.status,200);await first.text();
 assert.equal((await send()).status,429);
 const usage=await fetch(url+'/usage',{headers});
 assert.equal(usage.headers.get('cache-control'),'no-store');
 const data=await usage.json();assert.equal(data.used.requests,1);assert.equal(data.paidRequestsAllowed,false);
});

import {createQuotaStore} from './quota-store.mjs';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('persistent mock quota survives a new server instance',t=>{
 const dir=mkdtempSync(join(tmpdir(),'zentra-quota-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let time=0;const options={now:()=>time,limits:{requests:2,inputChars:10,outputChars:10}};
 const first=createDailyQuota({...options,store:createQuotaStore(dir)});
 assert.equal(first.reserve(5,5),true);
 const second=createDailyQuota({...options,store:createQuotaStore(dir)});
 assert.equal(second.snapshot().persistent,true);
 assert.equal(second.snapshot().used.requests,1);
 assert.equal(second.reserve(6,1),false);
 assert.equal(second.reserve(5,5),true);
 assert.equal(first.reserve(0,0),false);
 assert.deepEqual(JSON.parse(readFileSync(join(dir,'quota.json'),'utf8')).used,{requests:2,inputChars:10,outputChars:10});
 time=86400000;assert.equal(first.reserve(10,10),true);
 time=0;assert.throws(()=>second.reserve(0,0),/clock/);
});
test('quota storage corruption and concurrent locks fail closed',t=>{
 const dir=mkdtempSync(join(tmpdir(),'zentra-quota-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const q=createDailyQuota({store:createQuotaStore(dir)});
 writeFileSync(join(dir,'quota.json'),'invalid JSON');
 assert.throws(()=>q.reserve(1,1));
 writeFileSync(join(dir,'quota.json'),'{"day":"2026-12-04","used":{}}');
 assert.throws(()=>q.reserve(1,1),/Invalid quota state/);
 mkdirSync(join(dir,'quota.lock'));
 assert.throws(()=>q.snapshot());
});
test('unavailable quota storage returns 503 without a response stream',async t=>{
 const {server,token}=createDevServer({env:{},quotaStore:{transaction(){throw new Error('test storage failure');}}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port,headers={authorization:'Bearer '+token,'content-type':'application/json'};
 assert.equal((await fetch(url+'/usage',{headers})).status,503);
 const r=await fetch(url+'/chat',{method:'POST',headers,body:JSON.stringify({messages:[user('hello')]})});
 assert.equal(r.status,503);assert.match(await r.text(),/Quota storage unavailable/);
});

import {createMockCredentialVerifier,containsLikelySecret} from './credential-boundary.mjs';
test('mock credential verifier rejects invalid credentials without exposing its digest',()=>{
 const token='a'.repeat(48),verifier=createMockCredentialVerifier(token);
 assert.equal(verifier.accepts('Bearer '+token),true);
 assert.equal(verifier.accepts('Bearer '+'b'.repeat(48)),false);
 assert.equal(verifier.accepts(token),false);
 assert.equal(verifier.accepts(undefined),false);
 assert.equal(JSON.stringify(verifier),'{}');
 assert.throws(()=>createMockCredentialVerifier('short'));
});
test('narrow privacy checks detect synthetic credential-like text',()=>{
 assert.equal(containsLikelySecret([user('hello')]),false);
 assert.equal(containsLikelySecret([user('sk-ant-'+'x'.repeat(30))]),true);
 assert.equal(containsLikelySecret([assistant('-----BEGIN PRIVATE KEY-----'),user('repeat')]),true);
});
test('mock backend refuses credential-like messages without echoing them or charging quota',async t=>{
 const {server,token}=createDevServer({env:{}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port,headers={authorization:'Bearer '+token,'content-type':'application/json'};
 const fake='sk-ant-'+'x'.repeat(30);
 const r=await fetch(url+'/chat',{method:'POST',headers,body:JSON.stringify({messages:[user(fake)]})});
 assert.equal(r.status,400);assert.equal((await r.text()).includes(fake),false);
 const usage=await fetch(url+'/usage',{headers});assert.equal((await usage.json()).used.requests,0);
});
