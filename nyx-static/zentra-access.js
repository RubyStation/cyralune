/* Private-access UI. Authorization of database operations is enforced by Firestore rules. */
(() => {
'use strict';
const $=s=>document.querySelector(s),root=document.documentElement;
const gate=$('#zap-gate'),dashboard=$('#zap-dashboard'),openAdmin=$('#zap-open-admin');
if(!gate||!dashboard||!openAdmin)return;
let account=null,auth=null,api=null,db=null,fs=null,unsubscribe=null,revision=0,admin=false,state='signedout',record=null,working=false,adminRevision=0,pageCursor=null,previous=[],pageNumber=1,adminUnsubscribe=null;
const noEmail=$('#zap-no-email');
const stateText=$('#zap-state'),message=$('#zap-message'),request=$('#zap-request'),signin=$('#zap-signin'),verify=$('#zap-verify'),check=$('#zap-check'),signout=$('#zap-signout'),retry=$('#zap-retry');
function lock(locked){
 root.dataset.zapAccess=locked?'locked':'approved';
 gate.hidden=!locked;
 if(locked){
  for(const d of document.querySelectorAll('dialog[open]'))if(d.id!=='za-welcome')d.close();
  adminRevision++;adminUnsubscribe?.();adminUnsubscribe=null;$('#zap-users').replaceChildren();
 }
 openAdmin.hidden=locked||!admin;
}
function view(next,detail=''){
 state=next;
 const approved=next==='approved'||next==='admin';
 lock(!approved);
 const labels={signedout:['Request Permission','Zentra is private. Request access with an email account or this browser.'],checking:['Checking access','Confirming your account with Zentra.'],unverified:['Verify your email','Confirm your email address before sending a permission request.'],ready:['Request Permission','Send a one-time access request to an administrator. Your verified email will be visible to administrators.'],pending:['Request sent','An administrator must approve your account. You do not need to send another request.'],denied:['Access not approved','Your request has been declined. An administrator can review the decision.'],revoked:['Access revoked','Your account no longer has permission to enter Zentra.'],unavailable:['Access unavailable','Zentra could not confirm your permission. Check your connection and try again.'],mismatch:['Email changed','Your current email differs from your approval record. Ask an administrator for help.']};
 const label=labels[next]||['Access granted',''];
 stateText.textContent=label[0];message.textContent=detail||(next==='ready'&&account?.isAnonymous?'Send a one-time request for this browser. You can enter after an administrator approves it. Clearing browser data or signing out may lose your approval.':label[1]);
 noEmail.hidden=next!=='signedout';
 request.hidden=!['signedout','ready'].includes(next);request.textContent=next==='signedout'?'Request Permission':'Request Permission';
 signin.hidden=next!=='signedout';verify.hidden=next!=='unverified';check.hidden=next!=='unverified';signout.hidden=!account||approved;retry.hidden=!['unavailable','pending','denied','revoked','mismatch'].includes(next);
 retry.textContent=next==='unavailable'?'Try again':'Check access';
 request.disabled=working||next==='checking';
}
function stop(){unsubscribe?.();unsubscribe=null;}
async function firestore(a){
 fs ||= await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');
 return fs.getFirestore(a.app);
}
function apply(snapshot,myRev){
 if(myRev!==revision)return;
 if(snapshot.metadata?.hasPendingWrites)return;
 if(snapshot.metadata?.fromCache){if(!navigator.onLine)view('unavailable','A live connection is required to confirm private access.');return;}
 if(!snapshot.exists()){record=null;view('ready');return;}
 record=snapshot.data();
 if(record.email!==(account?.isAnonymous?null:account?.email)){view('mismatch');return;}
 view(['pending','approved','denied','revoked'].includes(record.status)?record.status:'unavailable');
}
async function identity(user,a,authApi,force=false){
 const myRev=++revision;stop();account=user||null;auth=a;api=authApi;admin=false;record=null;working=false;openAdmin.hidden=true;
 if(!account){view('signedout');return;}
 view('checking');
 try{
  const current=account;
  const token=await api.getIdTokenResult(current,force);
  if(myRev!==revision)return;
  if(token.claims.email_verified!==true&&token.claims.firebase?.sign_in_provider!=='anonymous'){view('unverified');return;}
  admin=token.claims.admin===true&&token.claims.email_verified===true;
  if(admin){view('admin');return;}
  db=await firestore(auth);if(myRev!==revision)return;
  const ref=fs.doc(db,'zentraAccess',current.uid);
  const snapshot=await fs.getDocFromServer(ref);
  if(myRev!==revision)return;
  apply(snapshot,myRev);
  unsubscribe=fs.onSnapshot(ref,{includeMetadataChanges:true},s=>apply(s,myRev),error=>{if(myRev===revision)view('unavailable',accessError(error,'check'));});
 }catch(error){if(myRev===revision)view('unavailable',accessError(error,'check'));}
}
function accessError(error,action){
 const code=String(error?.code||'unknown');
 if(code.includes('permission-denied'))return 'Firestore denied '+action+'. Ask the administrator to publish the latest private-access rules. (permission-denied)';
 if(code.includes('unavailable')||code.includes('deadline-exceeded'))return 'Could not reach Firestore. Check your connection and try again. ('+code+')';
 if(code.includes('failed-precondition')||code.includes('not-found'))return 'Check that the Firestore database has been created. ('+code+')';
 return 'Could not '+action+' access. ('+code+')';
}
async function submitRequest(){
 if(state==='signedout'){document.dispatchEvent(new CustomEvent('zentra:access-register'));return;}
 if(state!=='ready'||working||!account||!db)return;
 const myRev=revision,uid=account.uid,email=account.isAnonymous?null:account.email;working=true;request.disabled=true;message.textContent='Sending your permission request…';
 try{
  const ref=fs.doc(db,'zentraAccess',uid);
  // Read and create transactionally; a repeated request cannot replace an existing decision.
  await fs.runTransaction(db,async tx=>{
   const prior=await tx.get(ref);
   if(!prior.exists())tx.set(ref,{email,status:'pending',requestedAt:fs.serverTimestamp()});
  });
  if(myRev===revision){const confirmed=await fs.getDocFromServer(ref);if(myRev===revision){working=false;apply(confirmed,myRev);}}
 }catch(error){if(myRev===revision){working=false;view('ready',accessError(error,'submit'));}}
 finally{if(myRev===revision){working=false;request.disabled=false;}}
}
request.onclick=submitRequest;
noEmail.onclick=()=>document.dispatchEvent(new CustomEvent('zentra:access-anonymous'));

signin.onclick=()=>document.dispatchEvent(new CustomEvent('zentra:access-signin'));
verify.onclick=()=>document.dispatchEvent(new CustomEvent('zentra:access-verify',{detail:{refresh:false}}));
check.onclick=()=>document.dispatchEvent(new CustomEvent('zentra:access-verify',{detail:{refresh:true}}));
signout.onclick=()=>document.dispatchEvent(new CustomEvent('zentra:access-signout'));
retry.onclick=()=>identity(account,auth,api,true);
window.addEventListener('offline',()=>{if(account&&!admin){stop();revision++;view('unavailable','Reconnect to confirm your access.');}});
window.addEventListener('online',()=>{if(account&&!admin)identity(account,auth,api,true);});
function announce(text){$('#zap-admin-status').textContent=text;}
function date(value){try{return value.toDate().toLocaleDateString();}catch{return '—';}}
function addCell(row,value){const cell=document.createElement('td');cell.textContent=value;row.append(cell);return cell;}
async function loadPage(cursor=null){
 if(!admin||state!=='admin')return;
 adminUnsubscribe?.();adminUnsubscribe=null;
 const myRev=++adminRevision;$('#zap-users').replaceChildren();announce('Loading access directory…');$('#zap-prev').disabled=true;$('#zap-next').disabled=true;
 try{
  const current=account;
  const token=await api.getIdTokenResult(current,true);
  if(myRev!==adminRevision)return;
  if(token.claims.admin!==true||token.claims.email_verified!==true){await identity(current,auth,api,true);return;}
  db=await firestore(auth);if(myRev!==adminRevision)return;
  const args=[fs.orderBy('requestedAt','desc'),fs.limit(101)];
  if(cursor)args.push(fs.startAfter(cursor));
  const query=fs.query(fs.collection(db,'zentraAccess'),...args);
  function renderPage(result){
  if(myRev!==adminRevision||!dashboard.open||!admin||result.metadata?.fromCache||result.metadata?.hasPendingWrites)return;
  $('#zap-users').replaceChildren();
  const docs=result.docs.slice(0,100);pageCursor=result.docs.length>100?docs.at(-1):null;
  for(const doc of docs){
   const data=doc.data(),tr=document.createElement('tr');
   const applicant=data.email||('Email-free device · '+doc.id.slice(0,12));
   addCell(tr,applicant);
   const status=addCell(tr,data.status||'Unknown');status.className='zap-status';status.dataset.status=data.status;
   addCell(tr,date(data.requestedAt));const actions=addCell(tr,'');
   for(const [label,next] of (data.status==='approved'?[['Revoke','revoked']]:data.status==='pending'?[['Approve','approved'],['Deny','denied']]:[['Approve','approved']])){
    const btn=document.createElement('button');btn.type='button';btn.className='button';btn.textContent=label;
    btn.onclick=async()=>{
     if(!admin||!confirm(label+' access for '+applicant+'?'))return;
     btn.disabled=true;
     try{await fs.updateDoc(doc.ref,{status:next,decidedAt:fs.serverTimestamp()});if(myRev===adminRevision)await loadPage(cursor);}
     catch{if(myRev===adminRevision){announce('Decision failed. Confirm administrator permissions and the published rules.');btn.disabled=false;}}
    };actions.append(btn);
   }
   $('#zap-users').append(tr);
  }
  const count=docs.filter(d=>d.data().status==='pending').length;
  announce('Page '+pageNumber+' · '+docs.length+' access records · '+count+' pending on this page');
  $('#zap-prev').disabled=pageNumber===1;$('#zap-next').disabled=!pageCursor;
  }
  const result=await fs.getDocsFromServer(query);
  if(myRev!==adminRevision||!dashboard.open)return;
  renderPage(result);
  adminUnsubscribe=fs.onSnapshot(query,{includeMetadataChanges:true},renderPage,error=>{if(myRev===adminRevision)announce(accessError(error,'read the directory'));});
 }catch(error){if(myRev===adminRevision)announce(accessError(error,'read the directory'));}
}
openAdmin.onclick=()=>{
 if(!admin||state!=='admin')return;
 if(!dashboard.open)dashboard.showModal();
 previous=[];pageNumber=1;loadPage();
};
$('#zap-admin-close').onclick=()=>dashboard.close();
dashboard.addEventListener('close',()=>{adminRevision++;adminUnsubscribe?.();adminUnsubscribe=null;$('#zap-users').replaceChildren();});
$('#zap-admin-refresh').onclick=()=>loadPage(previous.at(-1)||null);
$('#zap-prev').onclick=()=>{if(pageNumber<=1)return;previous.pop();pageNumber--;loadPage(previous.at(-1)||null);};
$('#zap-next').onclick=()=>{if(!pageCursor)return;previous.push(pageCursor);pageNumber++;loadPage(pageCursor);};
window.ZentraAccess={identity,submitRequest,notice(text){message.textContent=text;}};
view('signedout');
})();