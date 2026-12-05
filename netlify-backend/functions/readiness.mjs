// Public, non-sensitive readiness probe only. No user input, secrets, model
// calls, chat routes, authentication tokens, or paid requests are accepted.
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; frame-ancestors 'none'"};
export default async function readiness(request){
 const method=request?.method;
 if(method!=='GET'&&method!=='HEAD')return new Response(JSON.stringify({error:'Method not allowed'}),{status:405,headers:{...headers,allow:'GET, HEAD'}});
 return new Response(method==='HEAD'?null:JSON.stringify({status:'hosting-readiness-only',backend:'netlify',liveProvider:false,paidRequestsAllowed:false}),{status:200,headers});
}
