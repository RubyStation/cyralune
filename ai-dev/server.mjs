// Loopback-only development server. Mock provider ONLY; no live model connector.
import http from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {validateMessages,createLimiter,mockReply,chunks,LIMITS} from '../nyx-static/zentra-ai-preview.mjs';
const maxBody=64*1024;
export function createDevServer({token=randomBytes(24).toString('hex'),now=()=>Date.now(),limit=LIMITS.requestsPerMinute}={}){
 const limiter=createLimiter(now,limit);let busy=false;
 const json=(res,status,obj)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(obj));};
 const server=http.createServer(async(req,res)=>{
  if(req.headers.origin){json(res,403,{error:'Cross-origin browser requests are disabled.'});return;}
  if(req.url==='/health'&&req.method==='GET'){json(res,200,{mode:'mock',liveProvider:false});return;}
  if(req.url!=='/chat'||req.method!=='POST'){json(res,404,{error:'Not found'});return;}
  const supplied=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+token);
  if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected)){json(res,401,{error:'Local developer token required.'});return;}
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){json(res,415,{error:'JSON required.'});return;}
  if(busy){json(res,429,{error:'A test request is already running.'});return;}
  if(!limiter.take()){json(res,429,{error:'Local test rate limit reached.'});return;}
  busy=true;
  try{
   let total=0;const parts=[];
   for await(const part of req){total+=part.length;if(total>maxBody){json(res,413,{error:'Request too large.'});return;}parts.push(part);}
   let context;
   try{context=validateMessages(JSON.parse(Buffer.concat(parts).toString('utf8')).messages);}catch{json(res,400,{error:'Invalid conversation payload.'});return;}
   res.writeHead(200,{'content-type':'application/x-ndjson; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});
   for(const text of chunks(mockReply(context))){if(res.destroyed)break;res.write(JSON.stringify({type:'delta',text})+'\n');}
   if(!res.destroyed)res.end(JSON.stringify({type:'done',mode:'mock'})+'\n');
  }catch{if(!res.headersSent)json(res,500,{error:'Mock request failed.'});else res.end();}
  finally{busy=false;}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;
 return {server,token};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const {server,token}=createDevServer();
 server.listen(0,'127.0.0.1',()=>{console.log('Local mock server:',server.address().port);console.log('Temporary local developer token:',token);});
}
