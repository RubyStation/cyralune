// Unpublished, mock-only request handler. No provider SDK, network calls or secrets.
// An eventual HTTP adapter can translate this response contract, but must not
// publish it until the separate production readiness requirements are satisfied.
import {createFirebaseAuthBoundary} from './firebase-auth.mjs';
import {assertMockConfig,createDailyQuota} from './guard.mjs';
import {containsLikelySecret} from './credential-boundary.mjs';
import {containsLikelyPrivateText,containsLikelyPrivateContext} from '../nyx-static/zentra-ai-safety.mjs';
import {reviewMockInput,reviewMockOutput} from './mock-safety.mjs';
import {createMockBudget} from './mock-budget.mjs';
import {createMockSecretAccess} from './mock-secret-access.mjs';
import {validateMessages,createLimiter,mockReply,chunks,LIMITS} from '../nyx-static/zentra-ai-preview.mjs';
const headers=Object.freeze({'cache-control':'no-store','content-type':'application/json; charset=utf-8','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; frame-ancestors 'none'"});
const json=(status,error)=>({status,headers,body:JSON.stringify({error})});
export function createAuthenticatedMockHandler(config){return createHandler(config);}
// More restrictive test-only path. Requires its own separate durable mock
// budget store. No HTTP listener, deployment, or live provider is enabled.
export function createProtectedMockHandler(config={}){
 const budget=createMockBudget({store:config.budgetStore,cap:config.budgetCap});
 return createHandler(config,{budget});
}
// The strictest mock path tests a server-side secret reader with fake credentials.
export function createCredentialProtectedMockHandler(config={}){
 const budget=createMockBudget({store:config.budgetStore,cap:config.budgetCap});
 const secretAccess=createMockSecretAccess({readSecret:config.readTestSecret});
 return createHandler(config,{budget,secretAccess});
}
function createHandler({adminAuth,projectId,allowedUids,allowedOrigin,now=()=>Date.now(),limit=LIMITS.requestsPerMinute,quotas,quotaStore,env=process.env}={},protections){
 assertMockConfig(env);
 if(typeof allowedOrigin!=='string'||!/^https:\/\/[^/?#]+$/.test(allowedOrigin)||new URL(allowedOrigin).origin!==allowedOrigin)throw new Error('Explicit HTTPS origin required.');
 if(!Number.isSafeInteger(limit)||limit<1)throw new Error('Invalid mock rate limit.');
 const auth=createFirebaseAuthBoundary({adminAuth,projectId,allowedUids,now}),limiter=createLimiter(now,limit),quota=createDailyQuota({now,limits:quotas,store:quotaStore});
 let busy=false;
 return async function handle({method,authorization,origin,contentType,rawBody}={}){
  if(method!=='POST')return json(405,'POST required.');
  if(origin!==allowedOrigin)return json(403,'Origin denied.');
  if(!/^application\/json(?:;|$)/i.test(contentType||''))return json(415,'JSON required.');
  if(typeof rawBody!=='string'||Buffer.byteLength(rawBody,'utf8')>64*1024)return json(413,'Invalid or oversized request.');
  if(busy||!limiter.take())return json(429,'Mock request limit reached.');
  busy=true;
  try{
   const identity=await auth.authenticate(authorization);
   if(!identity.ok)return json(identity.status,identity.status===503?'Authentication unavailable.':identity.status===403?'Access denied.':'Authentication required.');
   let context;
   try{context=validateMessages(JSON.parse(rawBody).messages);}catch{return json(400,'Invalid conversation payload.');}
   if(containsLikelySecret(context))return json(400,'Remove credential-like text before sending a test message.');
   if(containsLikelyPrivateContext(context))return json(400,'Remove possible private information before sending.');
   if(protections&&!reviewMockInput(context))return json(400,'Only predefined safe test prompts are enabled.');
   if(protections?.secretAccess&&!await protections.secretAccess.available())return json(503,'Test credential unavailable.');
   const reply=mockReply(context).slice(0,LIMITS.maxOutputChars);
   if(containsLikelyPrivateText(reply))return json(503,'Mock output withheld for privacy.');
   if(protections&&!reviewMockOutput(context,reply))return json(503,'Mock output not approved.');
   let reserved;try{reserved=quota.reserve(context.reduce((sum,m)=>sum+m.text.length,0),reply.length);}catch{return json(503,'Quota storage unavailable.');}
   if(!reserved)return json(429,'Daily mock quota reached.');
   if(protections){
    let funded;try{funded=protections.budget.reserve(Buffer.byteLength(JSON.stringify(context),'utf8'),Buffer.byteLength(reply,'utf8'));}catch{return json(503,'Simulated budget unavailable.');}
    if(!funded)return json(429,'Simulated budget exhausted.');
   }
   const body=[...chunks(reply).map(text=>JSON.stringify({type:'delta',text})),JSON.stringify({type:'done',mode:'mock'})].join('\n')+'\n';
   return {status:200,headers:{...headers,'content-type':'application/x-ndjson; charset=utf-8'},body};
  }catch{return json(503,'Mock service unavailable.');}
  finally{busy=false;}
 };
}
