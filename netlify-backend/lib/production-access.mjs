// Server-only wrapper around the real Firebase Admin Auth interface.
// Enrollment decisions are assigned independently by an authorized operator,
// not by a visitor. These claims are not an age-verification mechanism.
const accessDenied=()=>Object.assign(Error('Enrollment unavailable.'),{code:'auth/zentra-enrollment-denied'});
const validUid=uid=>typeof uid==='string'&&uid.length>0&&uid.length<=128&&uid.trim()===uid;
const allowedRoles=new Set(['learner','reviewer']);
function eligible(claims,role,seconds){
  const access=claims?.zentraAccess;
  return access?.role===role&&access.enrollment==='verified'&&access.policyVersion===1&&
    Number.isSafeInteger(access.expiresAt)&&access.expiresAt>seconds&&
    (role!=='reviewer'||access.adultReviewer===true);
}
export function createProductionAccess({adminAuth,projectId,userUids,reviewerUids,now=()=>Date.now()}={}){
  if(typeof adminAuth?.verifyIdToken!=='function'||typeof adminAuth?.getUser!=='function'||
     typeof projectId!=='string'||!projectId.trim()||
     !Array.isArray(userUids)||!Array.isArray(reviewerUids)||!reviewerUids.length)
    throw Error('Verified production enrollment configuration required.');
  const roles=new Map();
  for(const [role,uids] of [['learner',userUids],['reviewer',reviewerUids]]){
    for(const uid of uids){
      if(!validUid(uid)||uid.startsWith('guest:')||roles.has(uid))throw Error('Invalid or overlapping enrollment.');
      roles.set(uid,role);
    }
  }
  return Object.freeze({
    async verifyIdToken(token,checkRevoked){
      if(checkRevoked!==true)throw accessDenied();
      const claims=await adminAuth.verifyIdToken(token,true);
      const seconds=Math.floor(now()/1000),uid=claims?.uid,role=roles.get(uid);
      if(!Number.isSafeInteger(seconds)||!validUid(uid)||!allowedRoles.has(role)||
         claims.aud!==projectId||claims.iss!=='https://securetoken.google.com/'+projectId||
         claims.sub!==uid||claims.email_verified!==true||
         !['password','google.com'].includes(claims.firebase?.sign_in_provider)||
         !Number.isSafeInteger(claims.exp)||claims.exp<=seconds||
         !Number.isSafeInteger(claims.auth_time)||claims.auth_time>seconds||
         !eligible(claims,role,seconds))throw accessDenied();
      // Reviewers must recently authenticate using an enrolled second factor.
      if(role==='reviewer'&&(!claims.firebase?.sign_in_second_factor||seconds-claims.auth_time>900))
        throw accessDenied();
      // Fetch the current assignment on every request to reject removed or
      // changed enrollment, including when a signed token has stale claims.
      const account=await adminAuth.getUser(uid);
      if(account?.uid!==uid||account.disabled!==false||account.emailVerified!==true||
         !eligible(account.customClaims,role,seconds)||
         claims.zentraAccess.expiresAt!==account.customClaims.zentraAccess.expiresAt)
        throw accessDenied();
      return claims;
    }
  });
}
