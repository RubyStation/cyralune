import test from 'node:test';
import assert from 'node:assert/strict';
import {getStore} from '@netlify/blobs';
import {openOperatorBudget} from '../lib/netlify-budget-storage.mjs';
import {CAP} from '../lib/budget.mjs';
import {runBudgetCommand} from '../operator-budget.mjs';

const env = {NETLIFY_SITE_ID:'00000000-0000-0000-0000-000000000000', NETLIFY_AUTH_TOKEN:'fake-test-fixture'};

function sdkFixture() {
  let state = null, etag = 0, writes = 0;
  const fetch = async (url, init) => {
    const request = new URL(url), method = init.method.toLowerCase(), headers = new Headers(init.headers);
    // Netlify API returns a signed URL; the following fetch performs the
    // actual read/write. This fixture never contacts a real cloud service.
    if (request.hostname === 'api.netlify.com') {
      assert.equal(headers.get('authorization'),'Bearer fake-test-fixture');
      assert.match(request.pathname,/\/site:zentra-budget\/lifetime-budget-v1$/);
      return Response.json({url:'https://blob.fixture.invalid/fixture'});
    }
    assert.equal(request.hostname,'blob.fixture.invalid');
    assert.equal(headers.get('authorization'),null);
    if (method === 'get') return state === null ? new Response(null,{status:404}) :
      new Response(state,{headers:{etag:'"'+etag+'"'}});
    assert.equal(method,'put');
    if (headers.get('if-none-match') === '*') {
      if (state !== null) return new Response(null,{status:412});
    } else {
      assert.ok(headers.has('if-match'),'unconditional write not allowed');
      if (headers.get('if-match') !== '"'+etag+'"') return new Response(null,{status:412});
    }
    state = init.body; writes++;
    return new Response(null,{status:200,headers:{etag:'"'+(++etag)+'"'}});
  };
  return {sdk:opts=>getStore({...opts,fetch}), writes:()=>writes};
}

test('official SDK uses conditional writes; competing reservations cannot overspend',async()=>{
  const f=sdkFixture(), a=openOperatorBudget(env,f.sdk);
  await assert.rejects(a.snapshot());
  await a.initialize();
  const b=openOperatorBudget(env,f.sdk);
  await b.initialize();
  assert.equal(f.writes(),1);
  const outcomes=await Promise.all(Array.from({length:5},()=>openOperatorBudget(env,f.sdk).reserve(CAP/2)));
  assert.equal(outcomes.filter(Boolean).length,2);
  assert.deepEqual(await b.snapshot(),{cap:CAP,reserved:CAP,remaining:0});
  assert.equal(f.writes(),3);
});

test('operator command status is read-only; initialization is explicit',async()=>{
  const f=sdkFixture(), open=()=>openOperatorBudget(env,f.sdk);
  assert.equal((await runBudgetCommand(['status'],{open})).ok,false);
  assert.equal(f.writes(),0);
  const result=await runBudgetCommand(['initialize'],{open});
  assert.deepEqual(result,{ok:true,capNanodollars:CAP,reservedNanodollars:0,remainingNanodollars:CAP,paidRequestsAllowed:false});
  assert.deepEqual(await runBudgetCommand(['status'],{open}),result);
  assert.equal(f.writes(),1);
});

test('credential errors are sanitized and command does not read provider keys',async()=>{
  assert.throws(()=>openOperatorBudget({NETLIFY_AUTH_TOKEN:'bad secret'}),/^Error: Netlify operator configuration unavailable\.$/);
  const result=await runBudgetCommand(['status'],{open:()=>{throw Error('private token fixture')}});
  assert.equal(result.ok,false);
  assert.doesNotMatch(JSON.stringify(result),/private token fixture/);
  const accessed=[];
  const f=sdkFixture();
  const proxy=new Proxy(env,{get(target,key){accessed.push(key);return target[key]}});
  const ledger=openOperatorBudget(proxy,f.sdk);
  await ledger.initialize();
  assert.deepEqual(accessed,['NETLIFY_SITE_ID','NETLIFY_AUTH_TOKEN']);
});

test('missing and malformed configuration has distinct safe diagnostics', async()=>{
  for (const [config,code] of [
    [{},'SITE_ID_MISSING'],
    [{NETLIFY_SITE_ID:'invalid'},'SITE_ID_INVALID'],
    [{NETLIFY_SITE_ID:env.NETLIFY_SITE_ID},'TOKEN_MISSING'],
    [{...env,NETLIFY_AUTH_TOKEN:'bad private fixture'},'TOKEN_INVALID']
  ]) {
    const result=await runBudgetCommand(['initialize'],{open:()=>openOperatorBudget(config,()=>{throw Error('should not open SDK')})});
    assert.equal(result.code,code);
    assert.equal(result.phase,'configuration');
    assert.equal(result.ok,false);
    assert.doesNotMatch(JSON.stringify(result),/bad private fixture/);
  }
});

test('SDK permission and missing resource failures produce safe codes, not response bodies', async()=>{
  for (const [status,code] of [[401,'NETLIFY_ACCESS_DENIED'],[403,'NETLIFY_ACCESS_DENIED'],[404,'NETLIFY_NOT_FOUND'],[400,'NETLIFY_REQUEST_REJECTED']]) {
    const open=()=>openOperatorBudget(env,opts=>getStore({...opts,fetch:async()=>new Response('private server fixture',{status})}));
    const result=await runBudgetCommand(['initialize'],{open});
    assert.equal(result.code,code);
    assert.equal(result.phase,'initialize');
    assert.equal(result.ok,false);
    assert.doesNotMatch(JSON.stringify(result),/private server fixture|fake-test-fixture/);
  }
});

test('network error and missing ledger remain fail-closed',async()=>{
  const open=()=>({snapshot:async()=>{throw new TypeError('fetch failed')}});
  const network=await runBudgetCommand(['status'],{open});
  assert.equal(network.code,'NETWORK_UNAVAILABLE');
  assert.equal(network.phase,'read');
  const f=sdkFixture();
  const missing=await runBudgetCommand(['status'],{open:()=>openOperatorBudget(env,f.sdk)});
  assert.equal(missing.code,'STORAGE_UNAVAILABLE');
  assert.equal(missing.phase,'read');
  assert.equal(f.writes(),0);
});
