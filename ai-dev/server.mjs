// Loopback-only development server. Mock provider ONLY; no live model connector.
import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {createMockCredentialVerifier,containsLikelySecret} from './credential-boundary.mjs';
import {validateMessages,createLimiter,mockReply,chunks,LIMITS} from '../nyx-static/zentra-ai-preview.mjs';
import {assertMockConfig,createDailyQuota} from './guard.mjs';
import {createQuotaStore} from './quota-store.mjs';
import {homedir} from 'node:os';
import {join} from 'node:path';
const maxBody=64*1024;
const baseHeaders={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; frame-ancestors 'none'"};
export function createDevServer({token=randomBytes(24).toString('hex'),now=()=>Date.now(),limit=LIMITS.requestsPerMinute,quotas,quotaStore,env=process.env}={}){
 const config=assertMockConfig(env),credential=createMockCredentialVerifier(token),limiter=createLimiter(now,limit),quota=createDailyQuota({now,limits:quotas,store:quotaStore});let busy=false;
 const json=(res,status,obj)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8',...baseHeaders});res.end(JSON.stringify(obj));};
 const server=http.createServer(async(req,res)=>{
  if(req.socket?.remoteAddress&&!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)){json(res,403,{error:'Local development only.'});return;}
  if(req.headers.origin){json(res,403,{error:'Cross-origin browser requests are disabled.'});return;}
  if(req.url==='/health'&&req.method==='GET'){json(res,200,config);return;}
  if(!((req.url==='/chat'&&req.method==='POST')||(req.url==='/usage'&&req.method==='GET'))){json(res,404,{error:'Not found'});return;}
  if(!credential.accepts(req.headers.authorization)){json(res,401,{error:'Local developer token required.'});return;}
  if(req.url==='/usage'){try{json(res,200,quota.snapshot());}catch{json(res,503,{error:'Quota storage unavailable.'});}return;}
  if(Number(req.headers['content-length']||0)>maxBody){json(res,413,{error:'Request too large.'});return;}
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){json(res,415,{error:'JSON required.'});return;}
  if(busy){json(res,429,{error:'A test request is already running.'});return;}
  if(!limiter.take()){json(res,429,{error:'Local test rate limit reached.'});return;}
  busy=true;
  try{
   let total=0;const parts=[];
   for await(const part of req){total+=part.length;if(total>maxBody){json(res,413,{error:'Request too large.'});return;}parts.push(part);}
   let context;
   try{context=validateMessages(JSON.parse(Buffer.concat(parts).toString('utf8')).messages);}catch{json(res,400,{error:'Invalid conversation payload.'});return;}
   if(containsLikelySecret(context)){json(res,400,{error:'Remove credential-like text before sending a test message.'});return;}
   const reply=mockReply(context).slice(0,LIMITS.maxOutputChars);
   let reserved;try{reserved=quota.reserve(context.reduce((n,m)=>n+m.text.length,0),reply.length);}catch{json(res,503,{error:'Quota storage unavailable.'});return;}
   if(!reserved){json(res,429,{error:'Daily local test quota reached.'});return;}
   res.writeHead(200,{'content-type':'application/x-ndjson; charset=utf-8',...baseHeaders});
   for(const text of chunks(reply)){if(res.destroyed)break;res.write(JSON.stringify({type:'delta',text})+'\n');}
   if(!res.destroyed)res.end(JSON.stringify({type:'done',mode:'mock'})+'\n');
  }catch{if(!res.headersSent)json(res,500,{error:'Mock request failed.'});else res.end();}
  finally{busy=false;}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;
 return {server,token};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const {server,token}=createDevServer({quotaStore:createQuotaStore(join(homedir(),'.zentra-ai-dev'))});
 server.listen(0,'127.0.0.1',()=>{console.log('Local mock server:',server.address().port);console.log('Temporary local developer token:',token);});
}
