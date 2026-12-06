import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuestSessionBoundary,createGuestSessionStore} from '../lib/guest-sessions.mjs';
import {createMessagingHandlers} from '../lib/messaging-service.mjs';
import {createReviewStore} from '../lib/review-store.mjs';

function memory(){
 let entry=null,version=0;
 return {async getWithMetadata(){return structuredClone(entry);},
  async setJSON(_key,value,opts){
   if(opts.onlyIfNew?entry!==null:opts.onlyIfMatch!==entry?.etag)return {modified:false};
   entry={etag:String(++version),data:structuredClone(value)};return {modified:true};
  },snapshot:()=>structuredClone(entry?.data)};
}
const audience='https://guest.example.test';
async function fixture({override={},initialize=true}={}){
 const backing=memory(),store=createGuestSessionStore(backing);
 if(initialize)await store.initialize();
 let time=1700000000000;
 const now=()=>time;
 const verifyProof=async({proof,audience:site})=>({
  verified:true,human:true,ageBand:'18+',audience:site,assertionId:proof,expiresAt:time+60000,eligibilityUntil:time+30*86400000,...override
 });
 const config={stateStore:store,verifyProof,audience,now};
 return {boundary:()=>createGuestSessionBoundary(config),config,backing,advance:ms=>time+=ms,now};
}
test('verified guest gets a remembered anonymous session with no raw identity or credential stored',async()=>{
 const f=await fixture(),g=f.boundary(),issued=await g.issue('opaque-provider-proof');
 assert.equal(issued.ok,true);
 assert.equal(issued.expiresAt,f.now()+7*86400000);
 const header='Bearer '+issued.token;
 const identity=await f.boundary().authenticate(header);
 assert.equal(identity.ok,true);assert.match(identity.uid,/^guest:[a-f0-9]{64}$/);
 assert.equal(JSON.stringify(f.backing.snapshot()).includes(issued.token),false);
 assert.equal(JSON.stringify(f.backing.snapshot()).includes('opaque-provider-proof'),false);
 assert.equal((await g.revoke(header)).ok,true);
 assert.deepEqual(await f.boundary().authenticate(header),{ok:false,status:403});
});
test('human checks alone and ineligible or incomplete age assurance cannot issue sessions',async()=>{
 for(const override of [{ageBand:'unknown'},{ageBand:'under-13'},{ageBand:'13-17'},{human:false},{verified:false},{audience:'https://other.example.test'},{expiresAt:1},{eligibilityUntil:1}]){
  const f=await fixture({override});
  assert.deepEqual(await f.boundary().issue('proof'),{ok:false,status:403});
  assert.equal(f.backing.snapshot().sessions.length,0);
 }
 const f=await fixture({override:{ageBand:'13-17',guardianConsent:true}});
 assert.equal((await f.boundary().issue('proof')).ok,true);
});
test('a verification assertion cannot be used twice across simultaneous requests',async()=>{
 const f=await fixture();
 const result=await Promise.all([f.boundary().issue('same-proof'),f.boundary().issue('same-proof')]);
 assert.deepEqual(result.map(x=>x.ok).sort(),[false,true]);
 assert.equal(f.backing.snapshot().sessions.length,1);
});
test('expired, forged and unavailable guest sessions fail closed',async()=>{
 const f=await fixture(),g=f.boundary(),issued=await g.issue('proof');
 f.advance(7*86400000);
 assert.deepEqual(await g.authenticate('Bearer '+issued.token),{ok:false,status:403});
 assert.deepEqual(await g.authenticate('Bearer zg_'+'a'.repeat(64)),{ok:false,status:403});
 assert.deepEqual(await g.authenticate('Bearer arbitrary'),{ok:false,status:401});
 const missing=await fixture({initialize:false});
 assert.deepEqual(await missing.boundary().issue('proof'),{ok:false,status:503});
 const error=createGuestSessionBoundary({...f.config,verifyProof:async()=>{throw Error('private');}});
 assert.deepEqual(await error.issue('proof'),{ok:false,status:503});
});
test('guest session can submit without a Firebase learner account but cannot access reviewer operations',async()=>{
 const f=await fixture(),guestAuth=f.boundary(),issued=await guestAuth.issue('proof');
 const stateStore=createReviewStore(memory());await stateStore.initialize();
 const config={guestAuth,userUids:[],reviewerUids:['reviewer'],projectId:'fixture',userOrigin:audience,
  reviewerOrigin:'https://review.example.test',now:f.now,stateStore,env:{},budget:{reserve(){throw Error('no paid call');}},
  classify:async()=>({decision:'allow'}),adminAuth:{async verifyIdToken(){throw Object.assign(Error('invalid'),{code:'auth/invalid-id-token'});}}};
 const handlers=createMessagingHandlers(config);
 const request=(origin,body)=>new Request(origin+'/private',{method:'POST',headers:{origin,authorization:'Bearer '+issued.token,'content-type':'application/json'},body:JSON.stringify(body)});
 const submitted=await handlers.user(request(audience,{action:'submit',text:'Explain gravity'}));
 assert.equal(submitted.status,201);
 const {id}=await submitted.json();
 assert.equal((await handlers.user(request(audience,{action:'generate',id}))).status,400);
 assert.equal((await handlers.reviewer(request(config.reviewerOrigin,{action:'list'}))).status,401);
 await guestAuth.revoke('Bearer '+issued.token);
 assert.equal((await handlers.user(request(audience,{action:'result',id}))).status,403);
});
