import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductionAccess} from '../lib/production-access.mjs';
import {createProductionClassifier,REQUIRED_CATEGORIES} from '../lib/production-safety.mjs';
import {createFirebaseAuthBoundary} from '../../ai-dev/firebase-auth.mjs';
import {createContentGate} from '../lib/content-gate.mjs';

const now=()=>1700000000000,seconds=now()/1000,projectId='production-fixture';
function fixture({uid='learner',tokenOverride={},accountOverride={},accessOverride={},recordAccessOverride={},getUserError=false}={}){
 const role=uid==='reviewer'?'reviewer':'learner';
 const access={role,enrollment:'verified',policyVersion:1,expiresAt:seconds+3600,...(role==='reviewer'?{adultReviewer:true}:{}),...accessOverride};
 const claims={uid,sub:uid,aud:projectId,iss:'https://securetoken.google.com/'+projectId,
  email_verified:true,exp:seconds+500,iat:seconds-50,auth_time:seconds-50,
  firebase:{sign_in_provider:'password',...(role==='reviewer'?{sign_in_second_factor:'totp'}:{})},
  zentraAccess:access,...tokenOverride};
 let reads=0;
 const account={uid,disabled:false,emailVerified:true,customClaims:{zentraAccess:{...access,...recordAccessOverride}},...accountOverride};
 const config={projectId,userUids:['learner'],reviewerUids:['reviewer'],now,adminAuth:{
  async verifyIdToken(token,checkRevoked){assert.equal(token,'fixture.token.value');assert.equal(checkRevoked,true);return claims;},
  async getUser(value){assert.equal(value,uid);reads++;if(getUserError)throw Error('private fixture');return account;}
 }};
 const auth=createFirebaseAuthBoundary({adminAuth:createProductionAccess(config),projectId,allowedUids:config.userUids.concat(config.reviewerUids),now});
 return {authenticate:()=>auth.authenticate('Bearer fixture.token.value'),config,account,reads:()=>reads};
}
test('production enrollment requires current verified account and separate role assignment',async()=>{
 const learner=fixture(),reviewer=fixture({uid:'reviewer'});
 assert.deepEqual(await learner.authenticate(),{ok:true,uid:'learner'});
 assert.deepEqual(await reviewer.authenticate(),{ok:true,uid:'reviewer'});
 assert.equal(learner.reads(),1);
 learner.account.customClaims={};
 assert.deepEqual(await learner.authenticate(),{ok:false,status:403});
 assert.equal(learner.reads(),2);
 assert.throws(()=>createProductionAccess({...learner.config,reviewerUids:['learner']}));
});
test('production denies unapproved, stale, expired, disabled and anonymous identities',async()=>{
 for(const opts of [
  {uid:'unknown'},
  {tokenOverride:{email_verified:false}},
  {tokenOverride:{firebase:{sign_in_provider:'anonymous'}}},
  {accessOverride:{enrollment:'self-reported'}},
  {accessOverride:{expiresAt:seconds}},
  {accessOverride:{role:'reviewer'}},
  {recordAccessOverride:{enrollment:'revoked'}},
  {recordAccessOverride:{expiresAt:seconds+120}},
  {recordAccessOverride:{role:'reviewer'}},
  {accountOverride:{disabled:true}},
  {accountOverride:{emailVerified:false}}
 ]){
  assert.deepEqual(await fixture(opts).authenticate(),{ok:false,status:403});
 }
 assert.deepEqual(await fixture({getUserError:true}).authenticate(),{ok:false,status:503});
});
test('reviewer enrollment requires independent adult assignment and recent second-factor authentication',async()=>{
 for(const opts of [
  {accessOverride:{adultReviewer:false}},
  {tokenOverride:{firebase:{sign_in_provider:'password'}}},
  {tokenOverride:{auth_time:seconds-901}}
 ]){
  assert.deepEqual(await fixture({uid:'reviewer',...opts}).authenticate(),{ok:false,status:403});
 }
});
const clean=()=>({decision:'allow',policyVersion:1,categories:Object.fromEntries(REQUIRED_CATEGORIES.map(c=>[c,'clear']))});
test('moderation must independently clear all categories for both input and output',async()=>{
 const seen=[];
 const classify=createProductionClassifier({moderate:async args=>{seen.push(args.kind);return clean();}});
 const gate=createContentGate({classify});
 assert.deepEqual(await gate.input('Explain evaporation'),{allowed:true});
 assert.deepEqual(await gate.output('Liquid water changes to vapor.'),{allowed:true});
 assert.deepEqual(seen,['input','output']);
});
test('all incomplete, contradictory, unknown and failed moderation decisions deny',async()=>{
 const missing=clean();delete missing.categories['self-harm'];
 const uncertain=clean();uncertain.categories['sexual-safety']='uncertain';
 const flagged=clean();flagged.categories['violence']='flagged';
 for(const result of [undefined,{decision:'allow'},missing,uncertain,flagged,{...clean(),decision:'deny'},{...clean(),policyVersion:0}]){
  const gate=createContentGate({classify:createProductionClassifier({moderate:async()=>result})});
  assert.equal((await gate.input('Study question')).allowed,false);
  assert.equal((await gate.output('Study response')).allowed,false);
 }
 const outage=createContentGate({classify:createProductionClassifier({moderate:async()=>{throw Error('private detail');}})});
 assert.equal((await outage.output('Study response')).allowed,false);
 const timeout=createContentGate({timeoutMs:5,classify:createProductionClassifier({moderate:()=>new Promise(()=>{})})});
 assert.equal((await timeout.input('Study question')).allowed,false);
});
test('credential-like text is rejected before moderation or transmission',async()=>{
 const gate=createContentGate({classify:createProductionClassifier({moderate:async()=>{assert.fail('private text must not reach classifier');}})});
 for(const text of ['nfp_'+'x'.repeat(30),'Authorization: Bearer fixture.token.value','sample@example.invalid']){
  assert.deepEqual(await gate.input(text),{allowed:false,reason:'privacy'});
  assert.deepEqual(await gate.output(text),{allowed:false,reason:'privacy'});
 }
});
