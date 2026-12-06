// Account-free, server-only session boundary. A trusted verifier must validate
// a real age-assurance result, consent when required, and human verification.
// No identity document, birth date, raw proof or session token is stored.
import {createHash,randomBytes} from 'node:crypto';
import {getStore} from '@netlify/blobs';

const KEY='guest-sessions-v1',SCHEMA='zentra-guest-v1';
const DAY=86400000,MAX_SESSIONS=500,MAX_PROOFS=2000;
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const clock=t=>Number.isSafeInteger(t)&&t>=0;
const denied=status=>({ok:false,status});
const origin=value=>{try{return typeof value==='string'&&new URL(value).protocol==='https:'&&new URL(value).origin===value;}catch{return false;}};
function valid(data){
 const list=(entries,max)=>Array.isArray(entries)&&entries.length<=max&&
  entries.every(e=>e&&Object.keys(e).length===2&&hex(e.digest)&&clock(e.expiresAt)&&e.expiresAt>data.lastTime)&&
  new Set(entries.map(e=>e.digest)).size===entries.length;
 if(!data||data.schema!==SCHEMA||!clock(data.lastTime)||!list(data.sessions,MAX_SESSIONS)||!list(data.proofs,MAX_PROOFS))
  throw Error('Guest storage unavailable.');
 return data;
}
export function createGuestSessionStore(store){
 if(typeof store?.getWithMetadata!=='function'||typeof store?.setJSON!=='function')throw Error('Guest storage required.');
 async function read(){
  const entry=await store.getWithMetadata(KEY,{type:'json',consistency:'strong'});
  if(!entry||typeof entry.etag!=='string'||!entry.etag)throw Error('Guest storage unavailable.');
  return {etag:entry.etag,data:valid(entry.data)};
 }
 return Object.freeze({
  async initialize(){
   const r=await store.setJSON(KEY,{schema:SCHEMA,lastTime:0,sessions:[],proofs:[]},{onlyIfNew:true});
   if(typeof r?.modified!=='boolean')throw Error('Guest storage unavailable.');
   await read();
  },
  async transaction(fn){
   for(let attempt=0;attempt<8;attempt++){
    const {etag,data}=await read(),next=structuredClone(data),result=fn(next);
    const r=await store.setJSON(KEY,valid(next),{onlyIfMatch:etag});
    if(r?.modified===true)return result;
    if(r?.modified!==false)throw Error('Guest storage unavailable.');
   }
   throw Error('Guest storage contention.');
  }
 });
}
export function openRuntimeGuestStore(){
 return createGuestSessionStore(getStore({name:'zentra-guest-sessions',consistency:'strong'}));
}
// A proof is opaque and must be validated server-to-server for this site,
// including human check, age band, required consent and proof authenticity.
export function createGuestSessionBoundary({stateStore,verifyProof,audience,now=()=>Date.now()}={}){
 if(typeof stateStore?.transaction!=='function'||typeof verifyProof!=='function'||
    !origin(audience))throw Error('Independent guest verification required.');
 const transaction=fn=>stateStore.transaction(state=>{
  const t=now();if(!clock(t)||t<state.lastTime)throw Error('Guest clock unavailable.');
  state.lastTime=t;
  state.sessions=state.sessions.filter(e=>e.expiresAt>t);
  state.proofs=state.proofs.filter(e=>e.expiresAt>t);
  return fn(state,t);
 });
 const readToken=header=>typeof header==='string'&&/^Bearer zg_[a-f0-9]{64}$/.test(header)?hash(header.slice(7)):null;
 return Object.freeze({
  async issue(proof){
   if(typeof proof!=='string'||!proof.trim()||proof.length>8192)return denied(400);
   let timer;const controller=new AbortController();
   try{
    const verified=await Promise.race([Promise.resolve().then(()=>verifyProof({proof,audience,signal:controller.signal})),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Verification unavailable.'));},5000);})]);
    const t=now();
    if(!verified||verified.verified!==true||verified.human!==true||verified.audience!==audience||
      !['13-17','18+'].includes(verified.ageBand)||
      (verified.ageBand==='13-17'&&verified.guardianConsent!==true)||
      typeof verified.assertionId!=='string'||!verified.assertionId||verified.assertionId.length>256||
      !clock(verified.expiresAt)||verified.expiresAt<=t||verified.expiresAt>t+10*60000||
      !clock(verified.eligibilityUntil)||verified.eligibilityUntil<=t)return denied(403);
    const token='zg_'+randomBytes(32).toString('hex'),digest=hash(token),proofDigest=hash(audience+'\0'+verified.assertionId);
    return await transaction((state,current)=>{
     if(verified.expiresAt<=current||verified.eligibilityUntil<=current||state.proofs.some(e=>e.digest===proofDigest))return denied(403);
     if(state.sessions.length>=MAX_SESSIONS||state.proofs.length>=MAX_PROOFS)return denied(429);
     const expiresAt=Math.min(current+7*DAY,verified.eligibilityUntil);
     state.proofs.push({digest:proofDigest,expiresAt:verified.expiresAt});
     state.sessions.push({digest,expiresAt});
     return {ok:true,token,expiresAt};
    });
   }catch{return denied(503);}finally{clearTimeout(timer);}
  },
  async authenticate(header){
   const digest=readToken(header);if(!digest)return denied(401);
   try{return await transaction(state=>state.sessions.some(e=>e.digest===digest)?{ok:true,uid:'guest:'+digest}:denied(403));}
   catch{return denied(503);}
  },
  async revoke(header){
   const digest=readToken(header);if(!digest)return denied(401);
   try{return await transaction(state=>{state.sessions=state.sessions.filter(e=>e.digest!==digest);return {ok:true};});}
   catch{return denied(503);}
  }
 });
}
