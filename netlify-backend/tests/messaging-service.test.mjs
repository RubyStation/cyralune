import test from 'node:test';
import assert from 'node:assert/strict';
import {createMessagingHandlers} from '../lib/messaging-service.mjs';
import {createReviewStore} from '../lib/review-store.mjs';
import {createBudgetLedger} from '../lib/budget.mjs';
import {MODEL,MAX_CHARGE} from '../lib/claude-draft.mjs';
import {createReviewedMessageClient} from '../../nyx-static/zentra-reviewed-messages.mjs';

const userOrigin='https://students.example.test',reviewerOrigin='https://review.example.test';
const alice='alice',bob='bob',adult='reviewer';
function storage(){
 const records=new Map();let version=0;
 return {
  async getWithMetadata(key,options){assert.equal(options.consistency,'strong');return structuredClone(records.get(key)??null);},
  async setJSON(key,data,options){
   const existing=records.get(key);
   if(options.onlyIfNew?!!existing:existing?.etag!==options.onlyIfMatch)return {modified:false};
   records.set(key,{data:structuredClone(data),etag:String(++version)});return {modified:true};
  }
 };
}
async function fixture({enabled=true,denyOutput=false,initialize=true,denyInput=false,cooldown=false}={}){
 const reviewStore=createReviewStore(storage()),budget=createBudgetLedger(storage()),calls=[],classifications=[];
 if(initialize){await reviewStore.initialize();await budget.initialize();}
 let currentTime=1700000000000;
 const now=()=>currentTime,projectId='demo-messaging';
 const config={projectId,now,submitCooldownMs:cooldown?3000:0,userUids:[alice,bob,'guest'],reviewerUids:[adult],userOrigin,reviewerOrigin,stateStore:reviewStore,budget,
  adminAuth:{async verifyIdToken(token,revoked){
   assert.equal(revoked,true);const uid=token.split('.')[1],seconds=Math.floor(now()/1000);
   return {uid,sub:uid,aud:projectId,iss:'https://securetoken.google.com/'+projectId,iat:seconds-1,exp:seconds+100,auth_time:seconds-1,firebase:{sign_in_provider:uid==='guest'?'anonymous':'password'}};
  }},
  env:{ZENTRA_PROVIDER_ENABLED:enabled?'1':'0',ZENTRA_CLAUDE_API_KEY:'sk-ant-fixture-not-real'},
  classify:async({kind})=>{classifications.push(kind);return {decision:(kind==='output'?denyOutput:denyInput)?'deny':'allow'};},
  fetchImpl:async(_url,opts)=>{
   assert.equal((await budget.snapshot()).reserved,MAX_CHARGE);
   calls.push(JSON.parse(opts.body));
   return new Response(JSON.stringify({type:'message',model:MODEL,role:'assistant',stop_reason:'end_turn',usage:{input_tokens:12,output_tokens:8},content:[{type:'text',text:'Plants use light to make sugars.'}]}));
  }
 };
 const call=async(role,uid,body,opts={})=>{
  const handler=createMessagingHandlers(config)[role];
  const origin=role==='user'?userOrigin:reviewerOrigin;
  const method=opts.method??'POST';
  const request=new Request(origin+'/private-messaging',{method,
    headers:{origin,authorization:'Bearer fixture.'+uid+'.token','content-type':'application/json',...opts.headers},
    ...(method==='POST'?{body:opts.raw??JSON.stringify(body)}:{})
  });
  const r=await handler(request);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('access-control-allow-origin'),null);
  return {status:r.status,...await r.json(),...(r.headers.has('retry-after')?{retryAfter:Number(r.headers.get('retry-after'))}:{})};
 };
 const user=(uid,body,opts)=>call('user',uid,body,opts);
 const reviewer=(body,opts)=>call('reviewer',adult,body,opts);
 return {user,reviewer,call,calls,classifications,budget,config,advance:ms=>currentTime+=ms};
}
test('full messaging transport delivers a provider fixture only after both approvals across runtime instances',async()=>{
 const f=await fixture();
 const sent=await f.user(alice,{action:'submit',text:'Explain photosynthesis'});
 assert.equal(sent.status,201);const {id}=sent;
 assert.equal((await f.user(alice,{action:'result',id})).state,'awaiting-input-review');
 assert.equal((await f.reviewer({action:'generate',id})).status,409);
 assert.deepEqual(f.calls,[]);
 assert.equal((await f.reviewer({action:'list'})).records[0].prompt,'Explain photosynthesis');
 await f.reviewer({action:'reviewInput',id,decision:'approve'});
 const generated=await Promise.all([f.reviewer({action:'generate',id}),f.reviewer({action:'generate',id})]);
 assert.deepEqual(generated.map(x=>x.status).sort(),[200,409]);
 assert.equal(f.calls.length,1);
 assert.equal((await f.user(alice,{action:'result',id})).answer,undefined);
 assert.equal((await f.reviewer({action:'list'})).records[0].answer,'Plants use light to make sugars.');
 assert.equal((await f.user(bob,{action:'result',id})).status,404);
 assert.equal((await f.reviewer({action:'reviewOutput',id,decision:'approve'})).status,200);
 assert.equal((await f.user(alice,{action:'result',id})).answer,'Plants use light to make sugars.');
 assert.equal((await f.budget.snapshot()).reserved,MAX_CHARGE);
 await f.user(alice,{action:'report',id,category:'privacy'});
 assert.equal((await f.user(alice,{action:'result',id})).answer,undefined);
 assert.equal((await f.reviewer({action:'list'})).records[0].category,'privacy');
 await f.reviewer({action:'resolveReport',id});
 assert.deepEqual((await f.reviewer({action:'list'})).records,[]);
});
test('transport rejects role confusion, origins, anonymous identities, unknown operations and untrusted options',async()=>{
 const f=await fixture();
 const body={action:'submit',text:'Explain photosynthesis'};
 assert.equal((await f.user(alice,body,{headers:{origin:'https://other.example.test'}})).status,403);
 assert.equal((await f.user('guest',body)).status,403);
 assert.equal((await f.user(adult,body)).status,403);
 assert.equal((await f.call('reviewer',alice,{action:'list'})).status,403);
 assert.equal((await f.user(alice,{...body,model:'other'})).status,400);
 assert.equal((await f.user(alice,{...body,role:'reviewer'})).status,400);
 assert.equal((await f.user(alice,{action:'generate',id:crypto.randomUUID()})).status,400);
 assert.equal((await f.reviewer({action:'stageAnswer',id:crypto.randomUUID(),text:'untrusted'})).status,400);
 assert.equal((await f.reviewer({action:'constructor'})).status,400);
 assert.equal((await f.user(alice,body,{method:'GET'})).status,405);
 assert.equal((await f.user(alice,body,{raw:'x'.repeat(13000)})).status,413);
 assert.equal((await f.user(alice,body,{raw:'{'})).status,400);
 assert.deepEqual(f.calls,[]);assert.deepEqual(f.classifications,[]);
});
test('input privacy or classification rejection is not stored or passed to provider',async()=>{
 const privacy=await fixture();
 assert.equal((await privacy.user(alice,{action:'submit',text:'email@example.invalid'})).status,422);
 assert.deepEqual((await privacy.reviewer({action:'list'})).records,[]);
 assert.deepEqual(privacy.calls,[]);assert.deepEqual(privacy.classifications,[]);
 const f=await fixture({denyInput:true});
 assert.equal((await f.user(alice,{action:'submit',text:'Ordinary study question'})).status,422);
 assert.deepEqual(f.classifications,['input']);
});
test('disabled provider, absent storage and rejected output fail closed',async()=>{
 const f=await fixture({enabled:false});
 const {id}=await f.user(alice,{action:'submit',text:'Study question'});
 await f.reviewer({action:'reviewInput',id,decision:'approve'});
 assert.equal((await f.reviewer({action:'generate',id})).status,503);
 assert.deepEqual(f.calls,[]);assert.equal((await f.budget.snapshot()).reserved,0);
 const empty=await fixture({initialize:false});
 assert.equal((await empty.user(alice,{action:'submit',text:'Study question'})).status,503);
 const denied=await fixture({denyOutput:true});
 const {id:second}=await denied.user(alice,{action:'submit',text:'Study question'});
 await denied.reviewer({action:'reviewInput',id:second,decision:'approve'});
 assert.equal((await denied.reviewer({action:'generate',id:second})).status,422);
 assert.equal((await denied.reviewer({action:'reviewOutput',id:second,decision:'approve'})).status,409);
 assert.equal((await denied.user(alice,{action:'result',id:second})).answer,undefined);
});
test('service refuses shared origin, missing durable store, or absent classifier',async()=>{
 const {config}=await fixture();
 for(const change of [{reviewerOrigin:userOrigin},{stateStore:undefined},{classify:undefined}]){
  assert.throws(()=>createMessagingHandlers({...config,...change}));
 }
});

test('browser message client receives released answers only and rejects malformed pending responses',async()=>{
 const f=await fixture();
 const client=createReviewedMessageClient({transport:body=>{
  const request=new Request(userOrigin+'/private-messaging',{method:'POST',headers:{origin:userOrigin,authorization:'Bearer fixture.alice.token','content-type':'application/json'},body:JSON.stringify(body)});
  return createMessagingHandlers(f.config).user(request);
 }});
 const {id}=await client.submit('Explain photosynthesis');
 assert.equal((await client.result(id)).answer,undefined);
 await f.reviewer({action:'reviewInput',id,decision:'approve'});
 await f.reviewer({action:'generate',id});
 assert.equal((await client.result(id)).answer,undefined);
 await f.reviewer({action:'reviewOutput',id,decision:'approve'});
 assert.equal((await client.result(id)).answer,'Plants use light to make sugars.');
 await client.remove(id);
 await assert.rejects(()=>client.result(id));
 const malformed=createReviewedMessageClient({transport:async()=>new Response(JSON.stringify({id,state:'awaiting-output-review',expiresAt:123,answer:'unreviewed'}))});
 await assert.rejects(()=>malformed.result(id));
});

test('three-second send cooldown is atomic across instances and survives message removal',async()=>{
 const f=await fixture({cooldown:true});
 const message={action:'submit',text:'Study question'};
 const results=await Promise.all([f.user(alice,message),f.user(alice,message)]);
 assert.deepEqual(results.map(x=>x.status).sort(),[201,429]);
 assert.equal(results.find(x=>x.status===429).retryAfter,3);
 assert.deepEqual(f.classifications,['input']);
 await f.user(alice,{action:'remove',id:results.find(x=>x.status===201).id});
 assert.equal((await f.user(alice,message)).status,429);
 assert.equal((await f.user(bob,message)).status,201);
 f.advance(2999);
 const early=await f.user(alice,message);
 assert.equal(early.status,429);assert.equal(early.retryAfter,1);
 f.advance(1);
 assert.equal((await f.user(alice,message)).status,201);
 assert.equal(f.calls.length,0);
});
test('cooldown is reserved before moderation, even for rejected submissions',async()=>{
 const f=await fixture({cooldown:true,denyInput:true});
 const message={action:'submit',text:'Study question'};
 assert.equal((await f.user(alice,message)).status,422);
 assert.equal((await f.user(alice,message)).status,429);
 assert.deepEqual(f.classifications,['input']);
 assert.deepEqual(f.calls,[]);
});
