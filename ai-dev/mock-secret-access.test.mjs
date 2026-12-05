import test from 'node:test';
import assert from 'node:assert/strict';
import {createMockSecretAccess,TEST_SECRET_NAME} from './mock-secret-access.mjs';
import {createCredentialProtectedMockHandler} from './authenticated-mock.mjs';
import {createMockBudget} from './mock-budget.mjs';
const fake='zentra-test-'+'a'.repeat(48);
const now=()=>1700000000000,projectId='demo-zentra-test',origin='https://example.test';
const claims={aud:projectId,iss:'https://securetoken.google.com/'+projectId,uid:'allowed',sub:'allowed',iat:1699999900,auth_time:1699999900,exp:1700000100,firebase:{sign_in_provider:'password'}};
const request={method:'POST',origin,authorization:'Bearer fake.test.token',contentType:'application/json',rawBody:JSON.stringify({messages:[{role:'user',text:'test formatting'}]})};
function fixture(readTestSecret){
 let state=null;
 const budgetStore={transaction(fn){const {state:next,result}=fn(state);if(next!==undefined)state=next;return result;}};
 const config={projectId,allowedOrigin:origin,allowedUids:['allowed'],now,env:{},adminAuth:{async verifyIdToken(){return claims;}},budgetStore,readTestSecret};
 return {config,budgetStore};
}
test('test secret interface requires explicitly supplied reader',()=>{
 assert.throws(()=>createMockSecretAccess({}));
 assert.throws(()=>createMockSecretAccess({readSecret:'not a function'}));
});
test('uses fixed test-only secret name and never returns its contents',async()=>{
 const access=createMockSecretAccess({readSecret:async name=>{assert.equal(name,TEST_SECRET_NAME);return fake;}});
 assert.equal(await access.available(),true);
 assert.equal(JSON.stringify(access),'{}');
});
test('missing, malformed and provider-like values or access failures fail closed',async()=>{
 for(const value of [undefined,null,'','sk-ant-'+'x'.repeat(30),'zentra-test-'+'a'.repeat(47),{},' '+fake]){
  assert.equal(await createMockSecretAccess({readSecret:()=>value}).available(),false);
 }
 assert.equal(await createMockSecretAccess({readSecret:()=>{throw new Error(fake);}}).available(),false);
});
test('credential-protected handler does not access secret before auth or mock review',async()=>{
 let reads=0;const {config}=fixture(()=>{reads++;return fake;});
 const handle=createCredentialProtectedMockHandler(config);
 assert.equal((await handle({...request,authorization:undefined})).status,401);
 assert.equal((await handle({...request,rawBody:JSON.stringify({messages:[{role:'user',text:'private text'}]})})).status,400);
 assert.equal(reads,0);
 const approved=await handle(request);assert.equal(approved.status,200);assert.equal(reads,1);assert.equal(approved.body.includes(fake),false);
});
test('secret rotation and removal are checked again without leaking value or consuming budget on failure',async()=>{
 let value=fake;const {config,budgetStore}=fixture(()=>value);
 const h=createCredentialProtectedMockHandler(config),budget=createMockBudget({store:budgetStore});
 assert.equal((await h(request)).status,200);const used=budget.snapshot().used;
 value=null;const denied=await h(request);assert.equal(denied.status,503);assert.equal(budget.snapshot().used,used);assert.equal(denied.body.includes(fake),false);
 value='zentra-test-'+'b'.repeat(48);assert.equal((await h(request)).status,200);assert.ok(budget.snapshot().used>used);
});
test('credential-protected handler never enables live access',()=>{
 const {config}=fixture(()=>fake);
 assert.throws(()=>createCredentialProtectedMockHandler({...config,env:{ZENTRA_AI_MODE:'live'}}));
});
