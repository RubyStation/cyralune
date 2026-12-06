// Bounded queue state stored separately from the monetary ledger. No public
// route; operators must explicitly provision storage before use.
import {getStore} from '@netlify/blobs';
import {containsLikelyPrivateText} from '../../nyx-static/zentra-ai-safety.mjs';

const KEY='review-queue-v1';
const SCHEMA='zentra-reviewed-delivery-v1';
const STATES=new Set(['awaiting-input-review','input-approved','provider-processing','awaiting-output-review','released','input-rejected','output-rejected','reported','report-resolved','provider-failed']);
const REPORTS=new Set(['unsafe-content','privacy','other']);
const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!containsLikelyPrivateText(s);
function validRecord(r) {
  if (!r || typeof r.id!=='string'||! /^[0-9a-f-]{36}$/i.test(r.id) ||
      typeof r.uid!=='string'||!r.uid.trim()||r.uid.length>128 ||
      !STATES.has(r.state)||!Number.isSafeInteger(r.expiresAt)||r.expiresAt<=0) return false;
  const hasPrompt=['awaiting-input-review','input-approved','provider-processing','awaiting-output-review'].includes(r.state);
  const hasAnswer=['awaiting-output-review','released'].includes(r.state);
  return (hasPrompt ? text(r.prompt,2000) : r.prompt===null) &&
    (hasAnswer ? text(r.answer,6000) : r.answer===null) &&
    (r.state==='reported' ? REPORTS.has(r.report) : r.report===null) &&
    Object.keys(r).length===7;
}
function validCooldowns(data) {
  if(data.cooldowns===undefined)return true; // existing v1 blobs remain valid
  const entries=data.cooldowns;
  return Array.isArray(entries)&&entries.length<=1000&&
    entries.every(e=>e&&Object.keys(e).length===2&&typeof e.key==='string'&&
      /^[0-9a-f]{64}$/.test(e.key)&&Number.isSafeInteger(e.until)&&
      e.until>data.lastTime&&e.until<=data.lastTime+3000)&&
    new Set(entries.map(e=>e.key)).size===entries.length;
}
function validate(data) {
  if (!data||data.schema!==SCHEMA||!Number.isSafeInteger(data.lastTime)||data.lastTime<0||
      !Array.isArray(data.items)||data.items.length>100||!validCooldowns(data)||
      !data.items.every(validRecord)||new Set(data.items.map(r=>r.id)).size!==data.items.length)
    throw Error('Review storage unavailable.');
  return data;
}
export function createReviewStore(store,{maxAttempts=8}={}) {
  if(typeof store?.getWithMetadata!=='function'||typeof store?.setJSON!=='function'||
      !Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>16) throw Error('Invalid review store.');
  async function read() {
    const entry=await store.getWithMetadata(KEY,{type:'json',consistency:'strong'});
    if(!entry||typeof entry.etag!=='string'||!entry.etag) throw Error('Review storage unavailable.');
    return {etag:entry.etag,data:validate(entry.data)};
  }
  return Object.freeze({
    async initialize() {
      const result=await store.setJSON(KEY,{schema:SCHEMA,lastTime:0,items:[]},{onlyIfNew:true});
      if(typeof result?.modified!=='boolean') throw Error('Review storage unavailable.');
      await read();
    },
    async transaction(fn) {
      for(let i=0;i<maxAttempts;i++){
        const {etag,data}=await read();
        const next=structuredClone(data);
        const result=fn(next);
        validate(next);
        const write=await store.setJSON(KEY,next,{onlyIfMatch:etag});
        if(write?.modified===true)return result;
        if(write?.modified!==false)throw Error('Review storage unavailable.');
      }
      throw Error('Review storage contention.');
    }
  });
}
export function openRuntimeReviewStore() {
  return createReviewStore(getStore({name:'zentra-supervised-review',consistency:'strong'}));
}
