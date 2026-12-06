import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewStore} from '../lib/review-store.mjs';
import {createSupervisedReviewQueue} from '../../ai-dev/supervised-review.mjs';

const alice='Bearer fake.alice.token', bob='Bearer fake.bob.token', reviewer='Bearer fake.adult.token';
function fixture(){
  let data=null,version=0,time=1700000000000;
  const store={
    async getWithMetadata(_key,opts){
      assert.equal(opts.consistency,'strong');
      return data===null?null:{data:structuredClone(data),etag:String(version)};
    },
    async setJSON(_key,value,opts){
      if(opts.onlyIfNew?data!==null:opts.onlyIfMatch!==String(version))return {modified:false};
      data=structuredClone(value);version++;return {modified:true};
    }
  };
  const adminAuth={async verifyIdToken(token,revoked){
    assert.equal(revoked,true);const uid=token.split('.')[1],now=Math.floor(time/1000);
    return {uid,sub:uid,aud:'demo',iss:'https://securetoken.google.com/demo',iat:now-1,auth_time:now-1,exp:now+100,firebase:{sign_in_provider:'password'}};
  }};
  const queue=extra=>createSupervisedReviewQueue({adminAuth,projectId:'demo',userUids:['alice','bob'],reviewerUids:['adult'],now:()=>time,env:{},stateStore:createReviewStore(store),...extra});
  return {store,queue,initialize:()=>createReviewStore(store).initialize(),advance:ms=>{time+=ms},snapshot:()=>structuredClone(data),corrupt:()=>{data.items=[{bad:'fixture'}]}};
}
test('durable review storage does not initialize from user requests',async()=>{
  const f=fixture();
  assert.equal((await f.queue().submit(alice,'Study question')).status,503);
  assert.equal(f.snapshot(),null);
  await f.initialize();
  assert.equal((await f.queue().submit(alice,'Study question')).status,201);
  assert.equal(f.snapshot().items.length,1);
  await f.initialize();
  assert.equal(f.snapshot().items.length,1);
});
test('approval and message delivery survives independent queue instances',async()=>{
  const f=fixture();await f.initialize();
  const {id}=await f.queue().submit(alice,'Explain fractions');
  assert.equal((await f.queue().stageAnswer(reviewer,id,'A fraction represents a part.')).status,409);
  await f.queue().reviewInput(reviewer,id,'approve');
  await f.queue().stageAnswer(reviewer,id,'A fraction represents a part.');
  assert.equal((await f.queue().getResult(alice,id)).answer,undefined);
  assert.equal((await f.queue().reviewOutput(alice,id,'approve')).status,403);
  await f.queue().reviewOutput(reviewer,id,'approve');
  assert.equal((await f.queue().getResult(alice,id)).answer,'A fraction represents a part.');
  assert.equal((await f.queue().getResult(bob,id)).status,404);
  assert.equal(f.snapshot().items[0].prompt,null);
});
test('concurrent queue submissions and reviewer decisions use conditional commits',async()=>{
  const f=fixture();await f.initialize();
  const entries=await Promise.all([f.queue({maxItems:1}).submit(alice,'One'),f.queue({maxItems:1}).submit(bob,'Two')]);
  assert.deepEqual(entries.map(e=>e.status).sort(),[201,429]);
  const id=entries.find(e=>e.status===201).id;
  const decisions=await Promise.all([f.queue().reviewInput(reviewer,id,'approve'),f.queue().reviewInput(reviewer,id,'reject')]);
  assert.deepEqual(decisions.map(e=>e.status).sort(),[200,409]);
});
test('report removes answer content and operator expiry purge removes stored records',async()=>{
  const f=fixture();await f.initialize();
  const {id}=await f.queue({ttlMs:100}).submit(alice,'Study question');
  await f.queue().reviewInput(reviewer,id,'approve');
  await f.queue().stageAnswer(reviewer,id,'Reviewed reply');
  await f.queue().reviewOutput(reviewer,id,'approve');
  await f.queue().report(alice,id,'privacy');
  const r=f.snapshot().items[0];
  assert.equal(r.prompt,null);assert.equal(r.answer,null);assert.equal(r.report,'privacy');
  f.advance(101);
  assert.equal((await f.queue().purgeExpired(alice)).status,403);
  assert.equal((await f.queue().purgeExpired(reviewer)).status,200);
  assert.deepEqual(f.snapshot().items,[]);
});
test('corrupt state and private data fail closed',async()=>{
  const f=fixture();await f.initialize();
  assert.equal((await f.queue().submit(alice,'private@example.invalid')).status,400);
  assert.deepEqual(f.snapshot().items,[]);
  f.corrupt();
  assert.equal((await f.queue().submit(alice,'Study question')).status,503);
});

test('provider claim is exclusive and user cannot read pending draft',async()=>{
  const f=fixture();await f.initialize();
  const {id}=await f.queue().submit(alice,'Explain fractions');
  assert.equal((await f.queue().claimProviderInput(reviewer,id)).status,409);
  await f.queue().reviewInput(reviewer,id,'approve');
  assert.equal((await f.queue().claimProviderInput(alice,id)).status,403);
  const claims=await Promise.all([f.queue().claimProviderInput(reviewer,id),f.queue().claimProviderInput(reviewer,id)]);
  assert.deepEqual(claims.map(x=>x.status).sort(),[200,409]);
  assert.equal((await f.queue().stageAnswer(reviewer,id,'Preview')).status,409);
  assert.equal((await f.queue().stageProviderDraft(reviewer,id,'Fraction example')).status,200);
  assert.equal((await f.queue().getResult(alice,id)).answer,undefined);
  await f.queue().reviewOutput(reviewer,id,'approve');
  assert.equal((await f.queue().getResult(alice,id)).answer,'Fraction example');
});

import {createClaudeDraftConnector,MODEL,MAX_CHARGE} from '../lib/claude-draft.mjs';
async function connectorFixture({enabled=true,key=true,allow=true,outputAllow=true,reserve=true,response,fetchError=false}={}){
  const f=fixture();await f.initialize();
  const q=f.queue(),{id}=await q.submit(alice,'Explain fractions');
  await q.reviewInput(reviewer,id,'approve');
  const calls=[],charges=[];
  const connector=createClaudeDraftConnector({queue:q,
    env:{ZENTRA_PROVIDER_ENABLED:enabled?'1':'0',...(key?{ZENTRA_CLAUDE_API_KEY:'sk-ant-test-fixture'}:{})},
    classify:async({kind})=>({decision:(kind==='input'?allow:outputAllow)?'allow':'deny'}),
    budget:{async reserve(amount){charges.push(amount);return reserve;}},
    fetchImpl:async(url,options)=>{
      calls.push({url,options});
      if(fetchError)throw Error('synthetic private provider failure');
      return new Response(JSON.stringify(response??{type:'message',model:MODEL,role:'assistant',stop_reason:'end_turn',usage:{input_tokens:20,output_tokens:10},content:[{type:'text',text:'Fractions represent parts of a whole.'}]}));
    }
  });
  return {q,connector,id,calls,charges,f};
}
test('connector makes one bounded provider-format request only after verified approval and reserves first',async()=>{
  const {q,connector,id,calls,charges}=await connectorFixture();
  assert.equal((await connector.draft(alice,id)).status,403);
  const results=await Promise.all([connector.draft(reviewer,id),connector.draft(reviewer,id)]);
  assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
  assert.equal(calls.length,1);assert.deepEqual(charges,[MAX_CHARGE]);
  const {url,options}=calls[0],body=JSON.parse(options.body);
  assert.equal(url,'https://api.anthropic.com/v1/messages');
  assert.equal(options.redirect,'error');assert.equal(body.model,MODEL);
  assert.equal(body.max_tokens,512);assert.equal(body.stream,false);
  assert.equal(body.tools,undefined);assert.deepEqual(body.messages,[{role:'user',content:'Explain fractions'}]);
  assert.equal(options.headers.Authorization,'Bearer sk-ant-test-fixture');
  assert.equal((await q.getResult(alice,id)).answer,undefined);
  assert.equal(results.find(x=>x.status===200).answer,undefined);
  await q.reviewOutput(reviewer,id,'approve');
  assert.equal((await q.getResult(alice,id)).answer,'Fractions represent parts of a whole.');
});
test('disabled mode, missing key, denied input, and exhausted budget never contact provider',async()=>{
  for(const [opts,status] of [[{enabled:false},503],[{key:false},503],[{allow:false},422],[{reserve:false},429]]){
    const {connector,id,calls}=await connectorFixture(opts);
    assert.equal((await connector.draft(reviewer,id)).status,status);
    assert.equal(calls.length,0);
  }
});
test('denied output, malformed response, and provider errors never release a draft or retry',async()=>{
  for(const [opts,status] of [[{outputAllow:false},422],[{response:{error:'private fixture'}},502],[{fetchError:true},503]]){
    const {q,connector,id,calls,charges,f}=await connectorFixture(opts);
    assert.deepEqual(await connector.draft(reviewer,id),{status});
    assert.equal((await q.getResult(alice,id)).state,'provider-failed');
    assert.equal((await q.getResult(alice,id)).answer,undefined);
    assert.equal((await connector.draft(reviewer,id)).status,409);
    assert.equal(calls.length,1);assert.deepEqual(charges,[MAX_CHARGE]);
    assert.equal(f.snapshot().items[0].prompt,null);
  }
});
