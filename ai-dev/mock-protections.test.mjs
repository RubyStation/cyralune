import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createQuotaStore} from './quota-store.mjs';
import {createMockBudget,mockCost,MAX_MOCK_BUDGET_NANODOLLARS} from './mock-budget.mjs';
import {reviewMockInput,reviewMockOutput} from './mock-safety.mjs';
import {mockReply} from '../nyx-static/zentra-ai-preview.mjs';
import {createProtectedMockHandler} from './authenticated-mock.mjs';
const user=text=>({role:'user',text}),context=[user('test formatting')];
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'zentra-mock-budget-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return {dir,store:createQuotaStore(dir)};}
const now=()=>1700000000000,projectId='demo-zentra-test',origin='https://example.test',authorization='Bearer fake.test.token';
const config={projectId,allowedOrigin:origin,allowedUids:['allowed'],now,env:{},adminAuth:{async verifyIdToken(){return {aud:projectId,iss:'https://securetoken.google.com/'+projectId,uid:'allowed',sub:'allowed',iat:1699999900,auth_time:1699999900,exp:1700000100,firebase:{sign_in_provider:'password'}};}}};
const request={method:'POST',origin,authorization,contentType:'application/json',rawBody:JSON.stringify({messages:context})};
const requestCost=mockCost(Buffer.byteLength(JSON.stringify(context)),Buffer.byteLength(mockReply(context)));
test('closed mock safety gate only accepts fixed test input and output',()=>{
 assert.equal(reviewMockInput(context),true);
 assert.equal(reviewMockInput([user('test markdown')]),true);
 for(const invalid of [null,[],[user('other content')],[user('test formatting'),{role:'assistant',text:'private'},user('test formatting')],[user('sk-ant-'+'x'.repeat(30))]])assert.equal(reviewMockInput(invalid),false);
 assert.equal(reviewMockOutput(context,mockReply(context)),true);
 assert.equal(reviewMockOutput(context,'unexpected response'),false);
 assert.equal(reviewMockOutput(context,mockReply(context)+'!'),false);
});
test('mock budget prices synthetic usage with exact integer arithmetic',()=>{
 assert.equal(mockCost(1000,1000),600000);
 for(const bad of [-1,NaN,Infinity,1.5,100001])assert.throws(()=>mockCost(bad,1));
 assert.equal(MAX_MOCK_BUDGET_NANODOLLARS,10000000000);
});
test('budget caps require explicit store and cannot exceed ten simulated dollars',t=>{
 const {store}=fixture(t);
 assert.throws(()=>createMockBudget({}));
 assert.throws(()=>createMockBudget({store,cap:MAX_MOCK_BUDGET_NANODOLLARS+1}));
 assert.throws(()=>createMockBudget({store,cap:0}));
});
test('persistent reservation cannot overspend, even with another ledger instance',t=>{
 const {store,dir}=fixture(t);
 const first=createMockBudget({store,cap:1000}),second=createMockBudget({store:createQuotaStore(dir),cap:1000});
 assert.equal(first.reserve(0,1),true);assert.equal(second.reserve(0,1),true);
 assert.equal(first.reserve(1,0),false);
 assert.deepEqual(second.snapshot(),{cap:1000,used:1000,remaining:0,simulated:true});
});
test('budget corruption, cap changes and contended storage fail closed',t=>{
 const {store,dir}=fixture(t);const budget=createMockBudget({store,cap:1000});
 assert.equal(budget.reserve(1,1),true);
 assert.throws(()=>createMockBudget({store,cap:2000}).snapshot());
 mkdirSync(join(dir,'quota.lock'));assert.throws(()=>budget.reserve(1,0));rmSync(join(dir,'quota.lock'),{recursive:true});
 writeFileSync(join(dir,'quota.json'),'invalid');assert.throws(()=>budget.snapshot());
});
test('protected handler still requires auth, rejects arbitrary and secret input without budget charge',async t=>{
 const {store}=fixture(t);const h=createProtectedMockHandler({...config,budgetStore:store});
 assert.equal((await h({...request,authorization:undefined})).status,401);
 for(const text of ['other input','sk-ant-'+'x'.repeat(30)]){const r=await h({...request,rawBody:JSON.stringify({messages:[user(text)]})});assert.equal(r.status,400);assert.equal(r.body.includes(text),false);}
 assert.equal(createMockBudget({store}).snapshot().used,0);
});
test('protected handler releases only reviewed mock output within persistent budget',async t=>{
 const {store,dir}=fixture(t);const h=createProtectedMockHandler({...config,budgetStore:store,budgetCap:requestCost});
 const r=await h(request);assert.equal(r.status,200);assert.match(r.body,/Formatting test/);
 const other=createProtectedMockHandler({...config,budgetStore:createQuotaStore(dir),budgetCap:requestCost});
 const denied=await other(request);assert.equal(denied.status,429);assert.match(denied.body,/Simulated budget exhausted/);
 assert.equal(createMockBudget({store,cap:requestCost}).snapshot().remaining,0);
});
test('protected handler fails closed on budget outage and rejects live configuration',async()=>{
 const store={transaction(){throw new Error('private');}};
 const h=createProtectedMockHandler({...config,budgetStore:store});
 const r=await h(request);assert.equal(r.status,503);assert.equal(r.body.includes('private'),false);
 assert.throws(()=>createProtectedMockHandler({...config,budgetStore:store,env:{ZENTRA_AI_MODE:'live'}}));
});
