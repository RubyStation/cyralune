// Browser-compatible message client for a future authorized deployment.
// No network address, credential storage, provider key or automatic retry.
// The trusted host must supply an authenticated transport.
const states=new Set(['awaiting-input-review','input-approved','provider-processing','awaiting-output-review','released','input-rejected','output-rejected','provider-failed','reported','report-resolved']);
const uuid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
function parseMessage(body,expectedId){
 if(!body||!uuid(body.id)||(expectedId!==undefined&&body.id!==expectedId)||!states.has(body.state)||
    !Number.isSafeInteger(body.expiresAt)||body.expiresAt<=0)throw Error('Invalid message response.');
 const {id,state,expiresAt}=body;
 if(state==='released'){
  if(typeof body.answer!=='string'||!body.answer.trim()||body.answer.length>6000)throw Error('Invalid released answer.');
  return {id,state,expiresAt,answer:body.answer};
 }
 // Never treat pending text as an answer, even if a malformed response includes it.
 if(Object.hasOwn(body,'answer')||Object.hasOwn(body,'prompt'))throw Error('Unexpected message content.');
 return {id,state,expiresAt};
}
export function createReviewedMessageClient({transport}={}){
 if(typeof transport!=='function')throw Error('Authenticated host transport required.');
 async function request(body,expectedStatus){
  const response=await transport(body);
  if(response?.status!==expectedStatus)throw Error('Message request unavailable.');
  return await response.json();
 }
 return Object.freeze({
  async submit(text){
   if(typeof text!=='string'||!text.trim()||text.length>2000)throw Error('Invalid message.');
   const record=parseMessage(await request({action:'submit',text},201));
   if(record.state!=='awaiting-input-review')throw Error('Invalid submission state.');
   return record;
  },
  async result(id){
   if(!uuid(id))throw Error('Invalid message reference.');
   return parseMessage(await request({action:'result',id},200),id);
  },
  async remove(id){
   if(!uuid(id))throw Error('Invalid message reference.');
   await request({action:'remove',id},200);
  },
  async report(id,category){
   if(!uuid(id)||!['unsafe-content','privacy','other'].includes(category))throw Error('Invalid report.');
   const record=parseMessage(await request({action:'report',id,category},200),id);
   if(record.state!=='reported')throw Error('Invalid report state.');
   return record;
  }
 });
}
