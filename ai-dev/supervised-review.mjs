// Server-only supervised review workflow. No provider, secret, HTTP route,
// deployment or real identity verification is configured by this module.
// An operator must supply a trusted Firebase Admin SDK and verified allowlists.
// Optional transaction storage persists review state; no remote route is exposed.
import {createHash,randomUUID} from 'node:crypto';
import {createFirebaseAuthBoundary} from './firebase-auth.mjs';
import {assertMockConfig} from './guard.mjs';
import {containsLikelyPrivateText} from '../nyx-static/zentra-ai-safety.mjs';
const reportKinds=new Set(['unsafe-content','privacy','other']);
const fail=status=>({status});
export function createSupervisedReviewQueue({adminAuth,projectId,userUids,reviewerUids,now=()=>Date.now(),ttlMs=60*60*1000,maxItems=40,env=process.env,stateStore,submitCooldownMs=0,guestAuth}={}){
 assertMockConfig(env);
 if(![0,3000].includes(submitCooldownMs)||(submitCooldownMs&&!stateStore))throw Error('Invalid submission cooldown configuration.');
 if(!Array.isArray(userUids)||(!guestAuth&&!userUids.length)||!Array.isArray(reviewerUids)||!reviewerUids.length||reviewerUids.some(uid=>userUids.includes(uid)||uid.startsWith('guest:'))||(guestAuth&&typeof guestAuth.authenticate!=='function'))throw Error('Separate verified user and reviewer access lists required.');
 if(!Number.isSafeInteger(ttlMs)||ttlMs<1||ttlMs>24*60*60*1000||!Number.isSafeInteger(maxItems)||maxItems<1||maxItems>100)throw Error('Invalid review retention or capacity.');
 const user=guestAuth??createFirebaseAuthBoundary({adminAuth,projectId,allowedUids:userUids,now});
 const reviewer=createFirebaseAuthBoundary({adminAuth,projectId,allowedUids:reviewerUids,now});
 if(stateStore!==undefined&&typeof stateStore?.transaction!=='function')throw Error('Invalid review storage.');
 let items=new Map();
 let memory={lastTime:0,items:[]};
 const transaction=stateStore?fn=>stateStore.transaction(fn):async fn=>{
   const next=structuredClone(memory),result=fn(next);memory=next;return result;
 };
 const time=()=>{const value=now();if(!Number.isSafeInteger(value)||value<0)throw Error('Review clock unavailable.');return value;};
 const expire=(state)=>{const t=time();if(t<state.lastTime)throw Error('Review clock moved backwards.');state.lastTime=t;if(state.cooldowns)state.cooldowns=state.cooldowns.filter(entry=>entry.until>t);for(const [id,item] of items)if(item.expiresAt<=t)items.delete(id);return t;};
 const cleaned=(value,max)=>typeof value==='string'&&value.trim()&&value.length<=max&&!containsLikelyPrivateText(value)?value.trim():null;
 const summary=item=>({id:item.id,state:item.state,expiresAt:item.expiresAt});
 const action=(auth,fn)=>async(header,...args)=>{
  try{const identity=await auth.authenticate(header);if(!identity.ok)return fail(identity.status);
   return await transaction(state=>{
    items=new Map(state.items.map(item=>[item.id,item]));
    const t=expire(state);
    const result=fn(identity.uid,t,...args,state);
    state.items=[...items.values()];return result;
   });}
  catch{return fail(503);}
 };
 const operatorItem=(id)=>typeof id==='string'?items.get(id):undefined;
 const ownedItem=(uid,id)=>{const item=operatorItem(id);return item?.uid===uid?item:undefined;};
 return Object.freeze({
  purgeExpired:action(reviewer,()=>({status:200})),
  // Reserve a send attempt before external moderation or generation. No prompt
  // or credential is stored. A separate short-lived marker survives deletion,
  // refresh and concurrent requests on different function instances.
  reserveSubmission:action(user,(uid,t,state)=>{
   if(!submitCooldownMs)return {status:200};
   const key=createHash('sha256').update(uid).digest('hex');
   state.cooldowns??=[];
   const existing=state.cooldowns.find(entry=>entry.key===key);
   if(existing)return {status:429,retryAfter:Math.ceil((existing.until-t)/1000)};
   if(state.cooldowns.length>=1000)return fail(429);
   state.cooldowns.push({key,until:t+submitCooldownMs});
   return {status:200};
  }),
  submit:action(user,(uid,t,text)=>{
   const prompt=cleaned(text,2000);if(!prompt)return fail(400);
   if(items.size>=maxItems)return fail(429);
   const item={id:randomUUID(),uid,state:'awaiting-input-review',prompt,answer:null,expiresAt:t+ttlMs,report:null};
   items.set(item.id,item);return {status:201,...summary(item)};
  }),
  listReview:action(reviewer,()=>{
   // Only verified reviewers see pending text. Released answers and rejected
   // content are not copied into this queue response or an audit log.
   const records=[...items.values()].filter(i=>!['released','input-rejected','output-rejected','report-resolved'].includes(i.state)).map(i=>({...summary(i),
    ...(i.state==='awaiting-input-review'||i.state==='input-approved'?{prompt:i.prompt}:{}),
    ...(i.state==='awaiting-output-review'?{prompt:i.prompt,answer:i.answer}:{}),
    ...(i.state==='reported'?{category:i.report}:{}),
   }));
   return {status:200,records};
  }),
  reviewInput:action(reviewer,(_uid,_t,id,decision)=>{
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='awaiting-input-review')return fail(409);
   if(decision==='approve')i.state='input-approved';
   else if(decision==='reject'){i.state='input-rejected';i.prompt=null;}
   else return fail(400);
   return {status:200,...summary(i)};
  }),
  stageAnswer:action(reviewer,(_uid,_t,id,text)=>{
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='input-approved')return fail(409);
   const answer=cleaned(text,6000);if(!answer)return fail(400);
   i.answer=answer;i.state='awaiting-output-review';return {status:200,...summary(i)};
  }),
  // A durable, atomic claim prevents concurrent provider calls for one item.
  // These methods are server-side only, never browser endpoints.
  claimProviderInput:action(reviewer,(_uid,_t,id)=>{
   if(!stateStore)return fail(503);
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='input-approved')return fail(409);
   i.state='provider-processing';return {status:200,...summary(i),prompt:i.prompt};
  }),
  stageProviderDraft:action(reviewer,(_uid,_t,id,text)=>{
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='provider-processing')return fail(409);
   const answer=cleaned(text,6000);if(!answer)return fail(400);
   i.answer=answer;i.state='awaiting-output-review';return {status:200,...summary(i)};
  }),
  failProviderDraft:action(reviewer,(_uid,_t,id)=>{
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='provider-processing')return fail(409);
   i.state='provider-failed';i.prompt=null;i.answer=null;return {status:200,...summary(i)};
  }),
  reviewOutput:action(reviewer,(_uid,_t,id,decision)=>{
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='awaiting-output-review')return fail(409);
   if(decision==='approve')i.state='released';
   else if(decision==='reject'){i.state='output-rejected';i.answer=null;}
   else return fail(400);
   i.prompt=null;return {status:200,...summary(i)};
  }),
  getResult:action(user,(uid,_t,id)=>{
   const i=ownedItem(uid,id);if(!i)return fail(404);
   return {status:200,...summary(i),...(i.state==='released'?{answer:i.answer}:{})};
  }),
  remove:action(user,(uid,_t,id)=>{
   const i=ownedItem(uid,id);if(!i)return fail(404);
   // A pending report is retained without text or personal details until
   // resolution/expiry, but all prompt and answer content is removed.
   if(i.state==='reported'){i.prompt=null;i.answer=null;return {status:200};}
   items.delete(id);return {status:200};
  }),
  report:action(user,(uid,_t,id,category)=>{
   const i=ownedItem(uid,id);if(!i)return fail(404);
   if(!reportKinds.has(category))return fail(400);
   if(i.state==='report-resolved'||i.state==='reported')return fail(409);
   i.state='reported';i.report=category;i.prompt=null;i.answer=null;
   return {status:200,...summary(i)};
  }),
  resolveReport:action(reviewer,(_uid,_t,id)=>{
   const i=operatorItem(id);if(!i)return fail(404);
   if(i.state!=='reported')return fail(409);
   i.state='report-resolved';i.report=null;return {status:200,...summary(i)};
  })
 });
}
