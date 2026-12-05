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
