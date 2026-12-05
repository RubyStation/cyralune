// Local development only. No live provider credentials or configurable host.
export function localPreviewSession(location,nonce){
 if(!location||location.protocol!=='http:'||location.hostname!=='127.0.0.1'||location.pathname!=='/'||!/^\d+$/.test(location.port)||typeof nonce!=='string'||!/^[0-9a-f]{48}$/.test(nonce))return null;
 return nonce;
}
export function parseMockReply(body){
 if(typeof body!=='string'||body.length>40000)throw Error('Invalid mock response');
 const lines=body.trim().split('\n').map(line=>JSON.parse(line)),done=lines.pop();
 if(done?.type!=='done'||done.mode!=='mock'||!lines.length||lines.some(line=>line.type!=='delta'||typeof line.text!=='string'))throw Error('Invalid mock response');
 const text=lines.map(line=>line.text).join('');
 if(!text||text.length>6000)throw Error('Invalid mock output');
 return text;
}
export async function requestLocalPreview(nonce,messages,signal){
 if(!localPreviewSession(globalThis.location,nonce))throw Error('Loopback preview only');
 const r=await fetch('/local-preview-chat',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+nonce},body:JSON.stringify({messages}),signal,cache:'no-store'});
 if(!r.ok)throw Error('Local preview rejected');
 return parseMockReply(await r.text());
}
