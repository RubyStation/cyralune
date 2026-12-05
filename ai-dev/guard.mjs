// Mock-only quota and provider configuration. This module is server-side.
export const DEFAULT_QUOTAS=Object.freeze({requests:40,inputChars:100000,outputChars:60000});
export function assertMockConfig(env={}){
 if(env.ZENTRA_AI_MODE&&env.ZENTRA_AI_MODE!=='mock')throw new Error('Live model access is disabled in this build.');
 return {mode:'mock',liveProvider:false,paidRequestsAllowed:false};
}
export function createDailyQuota({now=()=>Date.now(),limits=DEFAULT_QUOTAS,store}={}){
 const caps={...DEFAULT_QUOTAS,...limits},keys=Object.keys(DEFAULT_QUOTAS);
 if(Object.keys(caps).some(k=>!keys.includes(k))||Object.values(caps).some(v=>!Number.isSafeInteger(v)||v<1))throw new Error('Invalid quota limits.');
 let memory=null;
 const transaction=store?fn=>store.transaction(fn):fn=>{const {state,result}=fn(memory);if(state!==undefined)memory=state;return result;};
 function current(state){
  const day=new Date(now()).toISOString().slice(0,10);
  if(state!==null){
   if(!state||typeof state.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(state.day)||!state.used||keys.some(k=>!Number.isSafeInteger(state.used[k])||state.used[k]<0))throw new Error('Invalid quota state.');
   if(state.day>day)throw new Error('Quota clock moved backwards.');
   if(state.day===day)return state;
  }
  return {day,used:{requests:0,inputChars:0,outputChars:0}};
 }
 return {
  reserve(inputChars,outputChars){
   if(!Number.isSafeInteger(inputChars)||!Number.isSafeInteger(outputChars)||inputChars<0||outputChars<0)return false;
   return transaction(raw=>{
    const state=current(raw),used=state.used;
    const next={requests:used.requests+1,inputChars:used.inputChars+inputChars,outputChars:used.outputChars+outputChars};
    if(keys.some(k=>!Number.isSafeInteger(next[k])||next[k]>caps[k]))return {result:false};
    return {state:{day:state.day,used:next},result:true};
   });
  },
  snapshot(){return transaction(raw=>{const state=current(raw);return {result:{day:state.day,used:{...state.used},limits:{...caps},persistent:!!store,paidRequestsAllowed:false}};});}
 };
}
