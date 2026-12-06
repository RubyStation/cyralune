import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBudgetLedger, CAP} from '../lib/budget.mjs';
import {createDeployBudgetBootstrap} from '../lib/deploy-budget-bootstrap.mjs';
import handler from '../functions/budget-on-deploy.mjs';

const id='fixture-site';
const env={SITE_ID:id,ZENTRA_INITIALIZE_BUDGET:'1'};
const event={deploy:{context:'production',state:'ready',publishedAt:'2026-12-06T00:00:00Z',siteId:id},site:{id}};
const fixture=()=>{
  let data=null,version=0;
  const store={
    async getWithMetadata(){return data===null?null:{data:structuredClone(data),etag:String(version)}},
    async setJSON(_key,value,o){
      if(o.onlyIfNew?data!==null:o.onlyIfMatch!==String(version))return {modified:false};
      data=structuredClone(value);version++;return {modified:true}
    }
  };
  return createBudgetLedger(store);
};
test('published production event, explicit opt-in and matching site required',async()=>{
  for(const [configuration,ev] of [
    [{...env,ZENTRA_INITIALIZE_BUDGET:'0'},event],
    [env,{...event,deploy:{...event.deploy,context:'deploy-preview'}}],
    [env,{...event,deploy:{...event.deploy,publishedAt:null}}],
    [env,{...event,deploy:{...event.deploy,state:'error'}}],
    [env,{...event,site:{id:'other'}}],
    [env,{...event,deploy:{...event.deploy,siteId:'other'}}],
    [{ZENTRA_INITIALIZE_BUDGET:'1'},event],
    [env,{}]
  ]){
    let called=0;
    await createDeployBudgetBootstrap({env:configuration,open:async()=>{called++;throw Error()}})(ev);
    assert.equal(called,0);
  }
});
test('successful repeated deploy events preserve budget reservations',async()=>{
  const ledger=fixture(),messages=[];
  const run=createDeployBudgetBootstrap({env,open:async()=>ledger,logger:{info:s=>messages.push(s)}});
  await run(event);
  assert.equal((await ledger.snapshot()).remaining,CAP);
  await ledger.reserve(12);
  await run(event);
  assert.equal((await ledger.snapshot()).reserved,12);
  assert.equal(messages.length,2);
});
test('event function logs only sanitized diagnostics and has no HTTP handler',async()=>{
  const logs=[];
  const run=createDeployBudgetBootstrap({env,open:async()=>{throw Object.assign(Error('private secret'),{name:'BlobsInternalError',status:403})},logger:{error:s=>logs.push(s)}});
  await assert.rejects(run(event),/^Error: Budget initialization failed\.$/);
  assert.match(logs[0],/open BLOBS_ACCESS_DENIED/);
  assert.doesNotMatch(logs[0],/private secret/);
  assert.deepEqual(Object.keys(handler),['deploySucceeded']);
  const config=await readFile(new URL('../../netlify.toml',import.meta.url),'utf8');
  assert.doesNotMatch(config,/\[\[plugins\]\]/);
});
