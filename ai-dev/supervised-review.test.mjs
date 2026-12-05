import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisedReviewQueue} from './supervised-review.mjs';
const projectId='demo-review',alice='Bearer fake.alice.token',bob='Bearer fake.bob.token',adult='Bearer fake.adult.token';
function fixture(overrides={}){
 let time=1700000000000;
 const config={projectId,userUids:['alice','bob'],reviewerUids:['adult'],now:()=>time,env:{},adminAuth:{async verifyIdToken(token,revoked){
  assert.equal(revoked,true);const uid=token.split('.')[1];return {uid,sub:uid,aud:projectId,iss:'https://securetoken.google.com/'+projectId,iat:Math.floor(time/1000)-1,exp:Math.floor(time/1000)+100,auth_time:Math.floor(time/1000)-1,firebase:{sign_in_provider:'password'}};
 }},...overrides};
 return {queue:createSupervisedReviewQueue(config),advance:ms=>{time+=ms;}};
}
test('reviewers and users must be independently assigned; live mode is refused',()=>{
 assert.throws(()=>fixture({reviewerUids:['alice']}));
 assert.throws(()=>fixture({reviewerUids:[]}));
 assert.throws(()=>fixture({env:{ZENTRA_AI_MODE:'live'}}));
});
test('prompts and answers require separate reviewer approval before release',async()=>{
 const {queue:q}=fixture();const {id}=await q.submit(alice,'Explain photosynthesis');
 assert.equal((await q.getResult(alice,id)).state,'awaiting-input-review');
 assert.equal((await q.stageAnswer(adult,id,'Plants use light.')).status,409);
 assert.equal((await q.reviewInput(alice,id,'approve')).status,403);
 assert.deepEqual((await q.listReview(adult)).records.map(r=>r.prompt),['Explain photosynthesis']);
 assert.equal((await q.reviewInput(adult,id,'approve')).status,200);
 assert.equal((await q.stageAnswer(adult,id,'Plants use light.')).status,200);
 assert.equal((await q.getResult(alice,id)).answer,undefined);
 assert.equal((await q.reviewOutput(alice,id,'approve')).status,403);
 assert.equal((await q.reviewOutput(adult,id,'approve')).status,200);
 assert.equal((await q.getResult(alice,id)).answer,'Plants use light.');
 assert.equal((await q.getResult(bob,id)).status,404);
 assert.deepEqual((await q.listReview(adult)).records,[]);
});
test('rejected input cannot produce an answer; rejected output is withheld',async()=>{
 const {queue:q}=fixture();
 const {id}=await q.submit(alice,'Study question');
 await q.reviewInput(adult,id,'reject');
 assert.equal((await q.stageAnswer(adult,id,'Draft')).status,409);
 const {id:second}=await q.submit(alice,'Another question');
 await q.reviewInput(adult,second,'approve');await q.stageAnswer(adult,second,'Unapproved draft');
 await q.reviewOutput(adult,second,'reject');
 assert.equal((await q.getResult(alice,second)).answer,undefined);
});
test('private information is blocked before review, output staging or reporting',async()=>{
 const {queue:q}=fixture();
 assert.equal((await q.submit(alice,'sample@example.invalid')).status,400);
 const {id}=await q.submit(alice,'Study question');await q.reviewInput(adult,id,'approve');
 assert.equal((await q.stageAnswer(adult,id,'sample@example.invalid')).status,400);
 assert.equal((await q.report(alice,id,'sample@example.invalid')).status,400);
});
test('reported response is removed from user access; report contains only a category and metadata',async()=>{
 const {queue:q}=fixture();const {id}=await q.submit(alice,'Study question');
 await q.reviewInput(adult,id,'approve');await q.stageAnswer(adult,id,'Example reply');await q.reviewOutput(adult,id,'approve');
 assert.equal((await q.report(bob,id,'unsafe-content')).status,404);
 assert.equal((await q.report(alice,id,'unsafe-content')).status,200);
 assert.equal((await q.getResult(alice,id)).answer,undefined);
 const record=(await q.listReview(adult)).records[0];
 assert.equal(record.category,'unsafe-content');assert.equal(record.prompt,undefined);assert.equal(record.answer,undefined);
 await q.remove(alice,id);assert.equal((await q.listReview(adult)).records.length,1);
 assert.equal((await q.resolveReport(alice,id)).status,403);
 assert.equal((await q.resolveReport(adult,id)).status,200);
 assert.deepEqual((await q.listReview(adult)).records,[]);
});
test('bounded queue and expiry permit removal without storing unnecessary content',async()=>{
 const {queue:q,advance}=fixture({maxItems:1,ttlMs:10});
 const {id}=await q.submit(alice,'Study question');
 assert.equal((await q.submit(bob,'Another')).status,429);
 advance(11);assert.equal((await q.getResult(alice,id)).status,404);
 const {id:second}=await q.submit(bob,'Question');
 assert.equal((await q.remove(alice,second)).status,404);
 assert.equal((await q.remove(bob,second)).status,200);
 assert.equal((await q.getResult(bob,second)).status,404);
});
