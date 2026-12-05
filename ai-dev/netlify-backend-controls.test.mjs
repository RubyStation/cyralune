import test from 'node:test';
import assert from 'node:assert/strict';
import {CAP, createBudgetLedger} from '../netlify-backend/lib/budget.mjs';
import {createContentGate} from '../netlify-backend/lib/content-gate.mjs';
import {createNetlifyReadinessConfig} from '../netlify-backend/lib/runtime-config.mjs';

function storeFixture() {
  let state = null, version = 0;
  return {
    async getWithMetadata(_key, options) {
      assert.deepEqual(options, {type:'json', consistency:'strong'});
      return state && {data: structuredClone(state), etag: String(version)};
    },
    async setJSON(_key, value, options) {
      if (options.onlyIfNew ? state !== null : options.onlyIfMatch !== String(version)) return {modified:false};
      state = structuredClone(value);
      return {modified:true, etag:String(++version)};
    },
    corrupt() { state = {cap:CAP, reserved:-1}; }
  };
}

test('budget is explicitly initialized and never automatically reset', async () => {
  const store = storeFixture(), ledger = createBudgetLedger(store);
  await assert.rejects(ledger.reserve(1));
  await ledger.initialize();
  assert.equal(await ledger.reserve(CAP - 1), true);
  const second = createBudgetLedger(store);
  await second.initialize();
  assert.equal(await second.reserve(2), false);
  assert.equal(await second.reserve(1), true);
  assert.deepEqual(await ledger.snapshot(), {cap:CAP, reserved:CAP, remaining:0});
});

test('parallel budget requests cannot collectively exceed the cap', async () => {
  const store = storeFixture(), ledger = createBudgetLedger(store);
  await ledger.initialize();
  const attempts = await Promise.all(Array.from({length:6}, () => createBudgetLedger(store).reserve(CAP / 2)));
  assert.equal(attempts.filter(Boolean).length, 2);
  assert.equal((await ledger.snapshot()).remaining, 0);
});

test('invalid costs and corrupt or unavailable storage fail closed', async () => {
  const store = storeFixture(), ledger = createBudgetLedger(store);
  await ledger.initialize();
  for (const value of [0, -1, NaN, Infinity, 0.5, CAP + 1, '1']) await assert.rejects(ledger.reserve(value));
  store.corrupt();
  await assert.rejects(ledger.reserve(1));
  await assert.rejects(ledger.snapshot());
  const unavailable = createBudgetLedger({getWithMetadata:async()=>{throw Error('unavailable')},setJSON:async()=>({modified:true})});
  await assert.rejects(unavailable.reserve(1));
});

test('budget write contention fails closed instead of granting a reservation', async () => {
  const store = storeFixture(), ledger = createBudgetLedger(store);
  await ledger.initialize();
  const contended = createBudgetLedger({...store,setJSON:async()=>({modified:false})},{maxAttempts:2});
  await assert.rejects(contended.reserve(1), /contention/);
  assert.equal((await ledger.snapshot()).reserved,0);
});

test('privacy check precedes classification for input and output', async () => {
  let calls=0;
  const gate=createContentGate({classify:async()=>{calls++;return {decision:'allow'}}});
  for (const text of ['person@example.invalid','phone 555-123-4567','password: fixture','person@exam\u200Bple.invalid','card 4111 1111 1111 1111','home address: example']) {
    assert.deepEqual(await gate.input(text),{allowed:false,reason:'privacy'});
    assert.deepEqual(await gate.output(text),{allowed:false,reason:'privacy'});
  }
  assert.equal(calls,0);
});

test('both directions independently require explicit positive review', async () => {
  const gate=createContentGate({classify:async({kind})=>({decision:kind==='input'?'allow':'deny'})});
  assert.deepEqual(await gate.input('Explain fractions.'),{allowed:true});
  assert.deepEqual(await gate.output('Unapproved fixture.'),{allowed:false,reason:'content'});
  for (const result of [true, null, {}, {decision:'unknown'}]) {
    assert.equal((await createContentGate({classify:()=>result}).input('Test')).allowed,false);
  }
});

test('missing, failed or stalled classifier denies access without details', async () => {
  assert.throws(()=>createContentGate(),/classifier/);
  const bad=createContentGate({classify:()=>{throw Error('private diagnostic')}});
  assert.deepEqual(await bad.output('Test'),{allowed:false,reason:'unavailable'});
  const stalled=createContentGate({classify:()=>new Promise(()=>{}),timeoutMs:10});
  assert.deepEqual(await stalled.input('Test'),{allowed:false,reason:'unavailable'});
});

test('Netlify runtime fixture checks availability only and never reads a live provider key',async()=>{
  const env=new Proxy({ZENTRA_TEST_CREDENTIAL:'zentra-test-'+'a'.repeat(48)},{
    get(target,key){assert.equal(key,'ZENTRA_TEST_CREDENTIAL');return target[key]}
  });
  assert.equal(await createNetlifyReadinessConfig(env).checkTestSecret(),true);
  assert.equal(await createNetlifyReadinessConfig({}).checkTestSecret(),false);
  assert.equal(await createNetlifyReadinessConfig({ZENTRA_TEST_CREDENTIAL:'not-a-fixture'}).checkTestSecret(),false);
});
