import test from 'node:test';
import assert from 'node:assert/strict';
import {containsLikelyPrivateText,containsLikelyPrivateContext} from '../nyx-static/zentra-ai-safety.mjs';
test('local privacy filter rejects synthetic credentials and contact details',()=>{
 for(const x of ['sk-ant-'+'x'.repeat(30),'-----BEGIN PRIVATE KEY-----','sample@example.invalid','(202) 555-0100','000-00-0000','password: fake-example','api_key = dummy-value'])assert.equal(containsLikelyPrivateText(x),true,x);
});
test('local privacy filter allows ordinary study questions and checks historical turns',()=>{
 for(const x of ['Explain photosynthesis','What is an API key?','Solve 5 + 9','Test formatting','Find anime: Jujutsu Kaisen'])assert.equal(containsLikelyPrivateText(x),false,x);
 assert.equal(containsLikelyPrivateContext([{role:'user',text:'ordinary question'},{role:'assistant',text:'sample@example.invalid'}]),true);
 assert.equal(containsLikelyPrivateContext([{role:'user',text:'ordinary question'}]),false);
});
import {createAuthenticatedMockHandler} from './authenticated-mock.mjs';
test('authenticated mock rejects likely private details without echoing them or using daily quota',async()=>{
 const projectId='demo-zentra-test',origin='https://example.test',now=()=>1700000000000;
 const h=createAuthenticatedMockHandler({projectId,allowedOrigin:origin,allowedUids:['allowed'],now,env:{},quotas:{requests:1},
 adminAuth:{async verifyIdToken(){return {aud:projectId,iss:'https://securetoken.google.com/'+projectId,uid:'allowed',sub:'allowed',iat:1699999900,auth_time:1699999900,exp:1700000100,firebase:{sign_in_provider:'password'}};}}});
 const send=text=>h({method:'POST',origin,authorization:'Bearer fake.test.token',contentType:'application/json',rawBody:JSON.stringify({messages:[{role:'user',text}]})});
 const sample='sample@example.invalid',rejected=await send(sample);
 assert.equal(rejected.status,400);assert.equal(rejected.body.includes(sample),false);
 assert.equal((await send('test formatting')).status,200);
 assert.equal((await send('test formatting')).status,429);
});
