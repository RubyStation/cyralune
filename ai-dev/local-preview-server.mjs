// Loopback-only browser-to-backend integration fixture. Never deploy or tunnel.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createDevServer} from './server.mjs';
import {createMockCredentialVerifier} from './credential-boundary.mjs';
import {reviewMockInput,reviewMockOutput} from './mock-safety.mjs';
import {validateMessages} from '../nyx-static/zentra-ai-preview.mjs';
import {containsLikelyPrivateContext} from '../nyx-static/zentra-ai-safety.mjs';
import {parseMockReply} from '../nyx-static/zentra-local-preview.mjs';
const root=new URL('../nyx-static/',import.meta.url);
const files=new Map([['/zentra-ai.js','text/javascript'],['/zentra-ai-core.js','text/javascript'],['/zentra-ai-preview.mjs','text/javascript'],['/zentra-ai-safety.mjs','text/javascript'],['/zentra-local-preview.mjs','text/javascript'],['/zentra-ai.css','text/css'],['/ai-safety.html','text/html'],['/privacy.html','text/html']]);
const security={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
const listen=server=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.off('error',reject);resolve(server.address().port);});});
const close=server=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);});
export async function startLocalPreview(){
 const source=await readFile(new URL('studies.html',root),'utf8');
 const section=source.match(/<section data-view="ai"[\s\S]*?<\/section>/)?.[0],dialog=source.match(/<dialog id="zai-privacy-dialog"[\s\S]*?<\/dialog>/)?.[0];
 if(!section||!dialog)throw Error('Preview markup missing');
 const nonce=randomBytes(24).toString('hex'),verifier=createMockCredentialVerifier(nonce),backend=createDevServer(),backendPort=await listen(backend.server);
 const page='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="zentra-loopback-preview" content="'+nonce+'"><title>Zentra local backend preview</title><link rel="stylesheet" href="/zentra-ai.css"><style>body{margin:0;padding:20px;background:#151517;color:#eee;font-family:system-ui,sans-serif}main{max-width:1200px;margin:auto}p.notice{font-size:14px}</style></head><body><main><p class="notice">Local backend test only. Start a new chat and type <strong>test formatting</strong> or <strong>test markdown</strong>. No real AI or paid requests.</p>'+section.replace('aria-label="Zentra AI" hidden','aria-label="Zentra AI"')+dialog+'</main><script type="module" src="/zentra-ai.js"></script></body></html>';
 let origin,host;
 const server=http.createServer(async(req,res)=>{
  const send=(status,body,type='application/json')=>{res.writeHead(status,{...security,'content-type':type+'; charset=utf-8'});res.end(body);};
  const failure=(status)=>send(status,JSON.stringify({error:'Local preview request denied.'}));
  if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==host)return failure(403);
  let path;try{path=new URL(req.url,origin).pathname;}catch{return failure(400);}
  if(req.method==='GET'&&path==='/')return send(200,page,'text/html');
  if(req.method==='GET'&&files.has(path)){try{return send(200,await readFile(new URL(path.slice(1),root),'utf8'),files.get(path));}catch{return failure(404);}}
  if(req.method!=='POST'||path!=='/local-preview-chat')return failure(404);
  if(req.headers.origin!==origin||!verifier.accepts(req.headers.authorization))return failure(403);
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return failure(415);
  if(Number(req.headers['content-length']||0)>65536)return failure(413);
  try{
   const chunks=[];let bytes=0;
   for await(const chunk of req){bytes+=chunk.length;if(bytes>65536)return failure(413);chunks.push(chunk);}
   let context;try{context=validateMessages(JSON.parse(Buffer.concat(chunks).toString('utf8')).messages);}catch{return failure(400);}
   if(containsLikelyPrivateContext(context)||!reviewMockInput(context))return failure(400);
   const r=await fetch('http://127.0.0.1:'+backendPort+'/chat',{method:'POST',headers:{authorization:'Bearer '+backend.token,'content-type':'application/json'},body:JSON.stringify({messages:context}),signal:AbortSignal.timeout(5000)});
   if(!r.ok)return failure(r.status);
   const body=await r.text();
   if(!reviewMockOutput(context,parseMockReply(body)))return failure(503);
   return send(200,body,'application/x-ndjson');
  }catch{return failure(503);}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;
 try{const port=await listen(server);host='127.0.0.1:'+port;origin='http://'+host;}catch(error){await close(backend.server);throw error;}
 return {origin,close:async()=>{await close(server);await close(backend.server);}};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const preview=await startLocalPreview();console.log('Local backend preview:',preview.origin);console.log('Use only on this computer; no live AI is connected.');
 process.once('SIGINT',async()=>{await preview.close();});
}
