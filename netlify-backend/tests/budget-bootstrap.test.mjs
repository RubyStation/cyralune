import test from 'node:test';
import assert from 'node:assert/strict';
import {createBudgetBootstrap} from '../budget-build-plugin/bootstrap.js';
import * as plugin from '../budget-build-plugin/index.js';
import {createBudgetLedger, CAP} from '../lib/budget.mjs';

const enabled = {ZENTRA_INITIALIZE_BUDGET:'1', NETLIFY:'true', CONTEXT:'production'};
function harness({env=enabled, local=false, open}={}) {
  const events=[];
  const run=createBudgetBootstrap({env,open:open??(async()=>{throw Error('unexpected storage access')})});
  return {events, run:()=>run({constants:{IS_LOCAL:local},utils:{
    build:{failBuild:message=>events.push({failure:message})},
    status:{show:info=>events.push({success:info})}
  }})};
}

test('budget bootstrap requires explicit opt-in and production cloud build',async()=>{
  for (const config of [
    {env:{}},
    {env:{...enabled,ZENTRA_INITIALIZE_BUDGET:'0'}},
    {env:{...enabled,NETLIFY:'false'}},
    {env:{...enabled,CONTEXT:'deploy-preview'}},
    {env:{...enabled,CONTEXT:'branch-deploy'}},
    {local:true}
  ]) {
    let calls=0;
    const h=harness({...config,open:async()=>{calls++;throw Error()}});
    await h.run();
    assert.equal(calls,0);
    assert.deepEqual(h.events,[]);
  }
});

test('bootstrap provisions once and preserves prior reservations',async()=>{
  let data=null,version=0;
  const store={
    async getWithMetadata(){return data===null?null:{data:structuredClone(data),etag:String(version)}},
    async setJSON(_key,value,o){
      if(o.onlyIfNew?data!==null:o.onlyIfMatch!==String(version))return {modified:false};
      data=structuredClone(value);version++;return {modified:true};
    }
  };
  const ledger=createBudgetLedger(store);
  const h=harness({open:async()=>ledger});
  await h.run();
  assert.equal((await ledger.snapshot()).remaining,CAP);
  await ledger.reserve(1);
  await h.run();
  assert.equal((await ledger.snapshot()).reserved,1);
  assert.equal(h.events.length,2);
  assert.ok(h.events.every(e=>e.success?.title==='Zentra budget storage'));
});

test('bootstrap reports generic failure without leaking private SDK diagnostics',async()=>{
  const h=harness({open:async()=>{throw Error('private token fixture')}});
  await h.run();
  assert.equal(h.events.length,1);
  assert.match(h.events[0].failure,/initialization failed/);
  assert.doesNotMatch(JSON.stringify(h.events),/private token fixture/);
});

test('Netlify plugin entry exports only valid lifecycle events',()=>{
  assert.deepEqual(Object.keys(plugin),['onPostBuild']);
  assert.equal(typeof plugin.onPostBuild,'function');
});
