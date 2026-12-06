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
