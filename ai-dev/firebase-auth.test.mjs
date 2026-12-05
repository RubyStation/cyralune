import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirebaseAuthBoundary} from './firebase-auth.mjs';
import {createAuthenticatedMockHandler} from './authenticated-mock.mjs';
const projectId='demo-zentra-test',allowedOrigin='https://example.test',now=()=>1700000000000,token='synthetic.test.token',authorization='Bearer '+token;
const claims={aud:projectId,iss:`https://securetoken.google.com/${projectId}`,uid:'allowed',sub:'allowed',iat:1699999900,auth_time:1699999900,exp:1700000100,firebase:{sign_in_provider:'password'}};
const config={projectId,allowedOrigin,now,allowedUids:['allowed'],env:{},adminAuth:{async verifyIdToken(value,revoked){assert.equal(value,token);assert.equal(revoked,true);return claims;}}};
const boundary=override=>createFirebaseAuthBoundary({...config,...override});
const request={method:'POST',authorization,origin:allowedOrigin,contentType:'application/json',rawBody:JSON.stringify({messages:[{role:'user',text:'test formatting'}]})};
const handler=override=>createAuthenticatedMockHandler({...config,...override});
test('requires explicit auth and origin configuration; live mode stays disabled',()=>{
 assert.throws(()=>createFirebaseAuthBoundary({}));
 assert.throws(()=>handler({allowedOrigin:'https://example.test/path'}));
 assert.throws(()=>handler({env:{ZENTRA_AI_MODE:'live'}}));
});
test('verifies a token using revocation-aware SDK contract; exposes only UID',async()=>{
 assert.deepEqual(await boundary().authenticate(authorization),{ok:true,uid:'allowed'});
});
test('rejects malformed, missing, duplicated or oversized credentials before verification',async()=>{
 const auth=boundary({adminAuth:{verifyIdToken(){assert.fail('verification should not run');}}});
 for(const value of [undefined,'Basic abc','Bearer x','Bearer abc.def.ghi, Bearer abc.def.ghi','Bearer '+ 'a'.repeat(9000)+'.b.c',[authorization]])assert.deepEqual(await auth.authenticate(value),{ok:false,status:401});
});
test('rejects expired, revoked, invalid and disabled-account tokens without leaking errors',async()=>{
 for(const code of ['auth/id-token-expired','auth/id-token-revoked','auth/invalid-id-token','auth/user-disabled']){
  const result=await boundary({adminAuth:{async verifyIdToken(){throw Object.assign(new Error('private detail'),{code});}}}).authenticate(authorization);
  assert.deepEqual(result,{ok:false,status:401});
 }
});
test('fails closed on verification service outages',async()=>{
 const result=await boundary({adminAuth:{async verifyIdToken(){throw new Error('private outage detail');}}}).authenticate(authorization);
 assert.deepEqual(result,{ok:false,status:503});
});
test('rejects incorrect project, identity, and time claims',async()=>{
 for(const update of [{aud:'other'},{iss:'other'},{sub:'other'},{exp:1700000000},{iat:1700000001},{auth_time:1700000001},{uid:''}]){
  const result=await boundary({adminAuth:{async verifyIdToken(){return {...claims,...update};}}}).authenticate(authorization);
  assert.deepEqual(result,{ok:false,status:401});
 }
});
test('requires explicit allowlisting and rejects anonymous sessions',async()=>{
 assert.deepEqual(await boundary({allowedUids:[]}).authenticate(authorization),{ok:false,status:403});
 assert.deepEqual(await boundary({adminAuth:{async verifyIdToken(){return {...claims,firebase:{sign_in_provider:'anonymous'}};}}}).authenticate(authorization),{ok:false,status:403});
});
test('mock handler rejects wrong origin, method, body size, media type and credentials',async()=>{
 const h=handler();
 assert.equal((await h({...request,origin:'https://evil.test'})).status,403);
 assert.equal((await h({...request,method:'GET'})).status,405);
 assert.equal((await h({...request,rawBody:'x'.repeat(65537)})).status,413);
 assert.equal((await h({...request,contentType:'text/plain'})).status,415);
 assert.equal((await h({...request,authorization:undefined})).status,401);
});
test('verified user receives mock NDJSON; unverified user cannot access it',async()=>{
 const h=handler();
 const r=await h({...request,rawBody:JSON.stringify({uid:'forged',messages:[{role:'user',text:'test formatting'}]})});
 assert.equal(r.status,200);assert.equal(r.headers['cache-control'],'no-store');
 const events=r.body.trim().split('\n').map(JSON.parse);
 assert.deepEqual(events.at(-1),{type:'done',mode:'mock'});
 assert.match(events.slice(0,-1).map(e=>e.text).join(''),/Formatting test/);
 assert.equal(r.body.includes('forged'),false);assert.equal(r.body.includes(token),false);
 const denied=await handler({allowedUids:[]})({...request,rawBody:JSON.stringify({uid:'allowed',messages:[{role:'user',text:'hello'}]})});
 assert.equal(denied.status,403);
});
test('secrets and invalid payloads are not reflected or charged to daily quota',async()=>{
 const h=handler({quotas:{requests:1}}),secret='sk-ant-'+'x'.repeat(30);
 const r=await h({...request,rawBody:JSON.stringify({messages:[{role:'user',text:secret}]})});
 assert.equal(r.status,400);assert.equal(r.body.includes(secret),false);
 assert.equal((await h({...request,rawBody:'invalid'})).status,400);
 assert.equal((await h(request)).status,200);assert.equal((await h(request)).status,429);
});
test('mock handler denies concurrent requests and fails closed on quota outage',async()=>{
 let release;const gate=new Promise(resolve=>release=resolve);
 const h=handler({adminAuth:{async verifyIdToken(){await gate;return claims;}}});
 const pending=h(request);assert.equal((await h(request)).status,429);release();assert.equal((await pending).status,200);
 assert.equal((await handler({quotaStore:{transaction(){throw new Error('private');}}})(request)).status,503);
});
