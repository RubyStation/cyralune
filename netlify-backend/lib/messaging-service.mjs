// Server-side messaging composition, not a deployed function. The public
// readiness function and local mock page remain separate. Production must
// supply verified enrollment, a real classifier and private operator access.
import {createSupervisedReviewQueue} from '../../ai-dev/supervised-review.mjs';
import {createFirebaseAuthBoundary} from '../../ai-dev/firebase-auth.mjs';
import {createClaudeDraftConnector} from './claude-draft.mjs';
import {createContentGate} from './content-gate.mjs';
import {openRuntimeReviewStore} from './review-store.mjs';
import {openRuntimeBudget} from './netlify-budget-storage.mjs';
import {createProductionAccess} from './production-access.mjs';
import {createProductionClassifier} from './production-safety.mjs';
import {createGuestSessionBoundary,openRuntimeGuestStore} from './guest-sessions.mjs';

const headers=Object.freeze({
  'content-type':'application/json; charset=utf-8','cache-control':'no-store',
  'x-content-type-options':'nosniff','referrer-policy':'no-referrer',
  'content-security-policy':"default-src 'none'; frame-ancestors 'none'"
});
const MAX_BODY_BYTES=12*1024;
const idValid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const fail=status=>({status});
const decisionValid=d=>d==='approve'||d==='reject';
const reportValid=d=>['unsafe-content','privacy','other'].includes(d);
const errors=new Map([[400,'Invalid request.'],[401,'Sign-in required.'],[403,'Access denied.'],[404,'Message unavailable.'],[405,'POST required.'],[409,'Message state changed.'],[413,'Request too large.'],[415,'JSON required.'],[422,'Message withheld.'],[429,'Request or budget limit reached.'],[502,'Provider response unavailable.'],[503,'Messaging unavailable.']]);
function response(result){
  const status=result?.status;
  if(status!==200&&status!==201){
    const code=errors.has(status)?status:503;
    if(code===429&&Number.isInteger(result?.retryAfter)&&result.retryAfter>=1&&result.retryAfter<=3)
      return new Response(JSON.stringify({error:'Wait before sending another message.'}),{status:429,headers:{...headers,'retry-after':String(result.retryAfter)}});
    return new Response(JSON.stringify({error:errors.get(code)}),{status:code,headers});
  }
  const {status:_status,...body}=result;
  return new Response(JSON.stringify(body),{status,headers});
}
async function readBody(request){
  const reader=request.body?.getReader();
  if(!reader)return null;
  try{
    const decoder=new TextDecoder('utf-8',{fatal:true});
    let total=0,text='';
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>MAX_BODY_BYTES){await reader.cancel();return fail(413);}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    try{return {body:JSON.parse(text)};}catch{return fail(400);}
  }catch{return fail(400);}
  finally{reader.releaseLock();}
}
function exact(body,keys){
  return !!body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k));
}
function createHandler(origin,auth,actions){
  return async request=>{
    try{
      if(request?.method!=='POST')return response(fail(405));
      // No browser-selected upstream, key, identity, role, or cross-origin proxy.
      if(request.headers.get('origin')!==origin)return response(fail(403));
      const authorization=request.headers.get('authorization');
      const identity=await auth.authenticate(authorization);
      if(!identity.ok)return response(fail(identity.status));
      if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return response(fail(415));
      const length=request.headers.get('content-length');
      if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY_BYTES))return response(fail(413));
      const parsed=await readBody(request);
      if(!parsed?.body)return response(fail(parsed?.status??400));
      const body=parsed.body;
      const action=typeof body.action==='string'&&Object.hasOwn(actions,body.action)?actions[body.action]:null;
      if(!action||!exact(body,action.keys)||!action.valid(body))return response(fail(400));
      return response(await action.run(authorization,body));
    }catch{return response(fail(503));}
  };
}
const httpsOrigin=value=>{
  try{return typeof value==='string'&&new URL(value).protocol==='https:'&&new URL(value).origin===value;}catch{return false;}
};
const descriptor=(keys,valid,run)=>({keys:['action',...keys],valid,run});
const hasId=b=>idValid(b.id);
const always=()=>true;

export function createMessagingHandlers({adminAuth,projectId,userUids,reviewerUids,userOrigin,reviewerOrigin,stateStore,budget,classify,now,env=process.env,fetchImpl,timeoutMs,submitCooldownMs=0,guestAuth}={}){
  if(!httpsOrigin(userOrigin)||!httpsOrigin(reviewerOrigin)||userOrigin===reviewerOrigin||
     typeof stateStore?.transaction!=='function')throw Error('Separate authorized origins and durable review storage required.');
  const queue=createSupervisedReviewQueue({adminAuth,projectId,userUids,reviewerUids,stateStore,now,env,submitCooldownMs,guestAuth});
  const userAuth=guestAuth??createFirebaseAuthBoundary({adminAuth,projectId,allowedUids:userUids,now});
  const reviewerAuth=createFirebaseAuthBoundary({adminAuth,projectId,allowedUids:reviewerUids,now});
  const gate=createContentGate({classify});
  const connector=createClaudeDraftConnector({queue,budget,classify,env,fetchImpl,timeoutMs});
  const userActions=Object.freeze({
    submit:descriptor(['text'],b=>typeof b.text==='string'&&b.text.trim().length>0&&b.text.length<=2000,async(h,b)=>{
      const allowed=await queue.reserveSubmission(h);
      if(allowed.status!==200)return allowed;
      // Don't persist rejected content, including normalized private data.
      if(!(await gate.input(b.text)).allowed)return fail(422);
      return queue.submit(h,b.text);
    }),
    result:descriptor(['id'],hasId,(h,b)=>queue.getResult(h,b.id)),
    remove:descriptor(['id'],hasId,(h,b)=>queue.remove(h,b.id)),
    report:descriptor(['id','category'],b=>hasId(b)&&reportValid(b.category),(h,b)=>queue.report(h,b.id,b.category))
  });
  const reviewerActions=Object.freeze({
    list:descriptor([],always,h=>queue.listReview(h)),
    reviewInput:descriptor(['id','decision'],b=>hasId(b)&&decisionValid(b.decision),(h,b)=>queue.reviewInput(h,b.id,b.decision)),
    generate:descriptor(['id'],hasId,(h,b)=>connector.draft(h,b.id)),
    reviewOutput:descriptor(['id','decision'],b=>hasId(b)&&decisionValid(b.decision),(h,b)=>queue.reviewOutput(h,b.id,b.decision)),
    resolveReport:descriptor(['id'],hasId,(h,b)=>queue.resolveReport(h,b.id)),
    purge:descriptor([],always,h=>queue.purgeExpired(h))
  });
  return Object.freeze({user:createHandler(userOrigin,userAuth,userActions),reviewer:createHandler(reviewerOrigin,reviewerAuth,reviewerActions)});
}

// Future trusted Netlify runtime composition only. No storage provisioning,
// exported HTTP function, or automatic invocation occurs here.
export function createRuntimeMessagingHandlers(config){
  const adminAuth=createProductionAccess({...config,userUids:[]});
  const guestAuth=createGuestSessionBoundary({stateStore:openRuntimeGuestStore(),verifyProof:config.verifyGuestProof,audience:config.userOrigin});
  const classify=createProductionClassifier({moderate:config.moderate});
  // Do not accept an unvalidated classifier or substituted transport from a
  // browser/production runtime configuration. No public handler is installed.
  const handlers=createMessagingHandlers({
    ...config,userUids:[],guestAuth,adminAuth,classify,fetchImpl:globalThis.fetch,
    stateStore:openRuntimeReviewStore(),budget:openRuntimeBudget(),submitCooldownMs:3000
  });
  // Private host integration only; never expose raw verification assertions or
  // bearer credentials to logs, URLs, or public browser storage.
  return Object.freeze({...handlers,guestAuth});
}
