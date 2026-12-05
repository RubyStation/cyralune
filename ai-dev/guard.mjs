// Mock-only quota and provider configuration. This module is server-side.
export const DEFAULT_QUOTAS=Object.freeze({requests:40,inputChars:100000,outputChars:60000});
export function assertMockConfig(env={}){
 if(env.ZENTRA_AI_MODE&&env.ZENTRA_AI_MODE!=='mock')throw new Error('Live model access is disabled in this build.');
 return {mode:'mock',liveProvider:false,paidRequestsAllowed:false};
}
export function createDailyQuota({now=()=>Date.now(),limits=DEFAULT_QUOTAS}={}){
 const caps={...DEFAULT_QUOTAS,...limits};
 if(Object.values(caps).some(v=>!Number.isSafeInteger(v)||v<1))throw new Error('Invalid quota limits.');
 let day='',used={requests:0,inputChars:0,outputChars:0};
 function refresh(){const next=new Date(now()).toISOString().slice(0,10);if(next!==day){day=next;used={requests:0,inputChars:0,outputChars:0};}}
 return {
  reserve(inputChars,outputChars){
   refresh();
   if(!Number.isSafeInteger(inputChars)||!Number.isSafeInteger(outputChars)||inputChars<0||outputChars<0)return false;
   const next={requests:used.requests+1,inputChars:used.inputChars+inputChars,outputChars:used.outputChars+outputChars};
   if(Object.keys(next).some(k=>next[k]>caps[k]))return false;
   used=next;return true;
  },
  snapshot(){refresh();return {day,used:{...used},limits:{...caps},persistent:false,paidRequestsAllowed:false};}
 };
}
