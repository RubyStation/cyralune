// Server-only authentication boundary for a future Firebase-compatible backend.
// Never decode a client token and trust it without the Admin SDK verification.
const invalidCodes=new Set(['auth/argument-error','auth/invalid-argument','auth/invalid-id-token','auth/id-token-expired','auth/id-token-revoked','auth/user-disabled','auth/user-not-found','auth/tenant-id-mismatch']);
const denied=status=>Object.freeze({ok:false,status});
export function createFirebaseAuthBoundary({adminAuth,projectId,allowedUids,now=()=>Date.now()}={}){
 if(typeof adminAuth?.verifyIdToken!=='function'||typeof projectId!=='string'||!projectId.trim()||!Array.isArray(allowedUids))throw new Error('Explicit authentication configuration required.');
 if(allowedUids.some(uid=>typeof uid!=='string'||!uid.trim()||uid.length>128))throw new Error('Invalid authorized user configuration.');
 const verify=adminAuth.verifyIdToken.bind(adminAuth),allowed=new Set(allowedUids);
 return Object.freeze({async authenticate(header){
  if(typeof header!=='string'||header.length>8192||!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(header))return denied(401);
  let claims;
  try{claims=await verify(header.slice(7),true);}catch(error){return denied(error?.code==='auth/zentra-enrollment-denied'?403:invalidCodes.has(error?.code)?401:503);}
  const seconds=Math.floor(now()/1000);
  if(!Number.isFinite(seconds)||!claims||claims.aud!==projectId||claims.iss!==`https://securetoken.google.com/${projectId}`||typeof claims.uid!=='string'||!claims.uid.trim()||claims.uid.length>128||claims.sub!==claims.uid||!Number.isSafeInteger(claims.exp)||claims.exp<=seconds||!Number.isSafeInteger(claims.iat)||claims.iat>seconds||!Number.isSafeInteger(claims.auth_time)||claims.auth_time>seconds)return denied(401);
  if(claims.firebase?.sign_in_provider==='anonymous'||!allowed.has(claims.uid))return denied(403);
  return Object.freeze({ok:true,uid:claims.uid});
 }});
}
