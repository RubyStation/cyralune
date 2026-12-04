/* Passwordless authentication. No passwords, API secrets or email addresses in custom storage. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s), dialog=$('#za-welcome');
  if(!dialog)return;
  const root=document.documentElement, form=$('#za-email-form'), email=$('#za-email'), send=$('#za-send'), status=$('#za-status');
  const choiceKey='zentra-session-choice-v1';
  let auth=null,api=null,initializing=null,user=null,busy=false,mode='send',first=true;
  const readChoice=()=>{try{return sessionStorage.getItem(choiceKey);}catch{return null;}};
  function remember(value){try{sessionStorage.setItem(choiceKey,value);}catch{}}
  function message(text){status.textContent=text;}
  function profileMessage(text){$('#za-profile-status').textContent=text;}
  function setIdentity(account){
    user=account?.emailVerified?account:null;
    root.dataset.zaMember=user?'verified':'guest';
    $('#za-member-label').textContent=user?'Verified member':'Guest';
    $('#za-open-account').hidden=!!user;
    $('#za-sign-out').hidden=!user;
    $('#za-delete-account').hidden=!user;
    $('#za-save-name').hidden=!user;
    $('#za-profile-hint').textContent=user?'Choose a nickname. Your display name is saved to your verified account.':'Guest names are fixed. Create a verified account to choose your display name.';
    document.dispatchEvent(new CustomEvent('zentra:identity',{detail:{verified:!!user,name:user?.displayName||'Member'}}));
  }
  function showChoices(){
    mode='send';$('#za-choices').hidden=false;form.hidden=true;email.value='';message('');
    $('#za-title').textContent='Welcome to Zentra';
  }
  function open(){if(!dialog.open)dialog.showModal();}
  function close(){if(dialog.open)dialog.close();}
  function guest(){if(busy)return;remember('guest');setIdentity(null);close();}
  function showEmail(complete=false){
    mode=complete?'complete':'send';$('#za-choices').hidden=true;form.hidden=false;
    $('#za-title').textContent=complete?'Verify your email':'Your Zentra account';
    $('#za-email-explanation').textContent=complete?'Enter the same email address that received this link.':'Use an email you can access. We will send a one-time link to verify it.';
    send.textContent=complete?'Verify and sign in →':'Send verification link →';message('');open();email.focus();
  }
  function errorText(e){
    const code=e?.code||'';
    if(/invalid-email/.test(code))return 'Enter a valid email address.';
    if(/too-many-requests|quota-exceeded/.test(code))return 'Too many requests. Try again later.';
    if(/expired-action-code|invalid-action-code/.test(code))return 'This link is invalid or expired. Request a new one.';
    if(/operation-not-allowed|configuration-not-found|unauthorized-domain|app-not-authorized|invalid-api-key/.test(code))return 'Email accounts are not enabled yet. You can continue as a guest.';
    if(/requires-recent-login/.test(code))return 'Please sign out and sign in with a fresh email link before deleting your account.';
    if(/network-request-failed/.test(code))return 'Could not reach the sign-in service. Try again on an available connection.';
    return 'Account service unavailable. You can still continue as a guest.';
  }
  async function init(){
    if(auth)return auth;
    if(initializing)return initializing;
    initializing=(async()=>{
      const config=await fetch('/__/firebase/init.json',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('config unavailable');return r.json();});
      if(!config.apiKey||!config.projectId||!config.appId)throw Error('config unavailable');
      const base='https://www.gstatic.com/firebasejs/11.10.0/';
      const [appModule,authModule]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);
      const app=appModule.getApps().length?appModule.getApp():appModule.initializeApp(config);
      api=authModule;
      const candidate=api.getAuth(app);
      await api.setPersistence(candidate,api.browserSessionPersistence);
      await candidate.authStateReady();
      auth=candidate;
      api.onAuthStateChanged(auth,current=>{
        setIdentity(current);
        if(current?.emailVerified){remember('member');if(!busy)close();}
      });
      setIdentity(auth.currentUser);
      return auth;
    })().finally(()=>{initializing=null;});
    return initializing;
  }
  const callback=new URL(location.href);
  const possibleLink=callback.searchParams.get('mode')==='signIn'&&callback.searchParams.has('oobCode');
  async function begin(){
    if(!first||document.getElementById('zentra-startup'))return;
    first=false;
    if(possibleLink){showEmail(true);return;}
    if(readChoice()==='member'){
      try{await init();if(user)return;}catch{}
    }
    if(readChoice()==='guest')return;
    showChoices();open();
  }
  const introObserver=new MutationObserver(()=>{if(!document.getElementById('zentra-startup')){introObserver.disconnect();begin();}});
  introObserver.observe(document.body,{childList:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else queueMicrotask(begin);
  $('#za-start-account').addEventListener('click',()=>showEmail());
  $('#za-existing').addEventListener('click',()=>showEmail());
  $('#za-guest').addEventListener('click',guest);
  $('#za-back').addEventListener('click',()=>{if(!busy)showChoices();});
  $('#za-open-account').addEventListener('click',()=>{showChoices();open();});
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)guest();});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!form.reportValidity())return;
    const address=email.value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)){message('Enter an email address you can access.');return;}
    busy=true;send.disabled=true;$('#za-back').disabled=true;
    message(mode==='complete'?'Verifying your link…':'Requesting your verification link…');
    try{
      await init();
      if(mode==='complete'){
        if(!api.isSignInWithEmailLink(auth,location.href))throw {code:'auth/invalid-action-code'};
        const result=await api.signInWithEmailLink(auth,address,location.href);
        if(!result.user.emailVerified)throw Error('Email not verified');
        for(const key of ['mode','oobCode','apiKey','lang','continueUrl'])callback.searchParams.delete(key);
        history.replaceState(null,'',callback.pathname+callback.search+callback.hash);
        remember('member');setIdentity(result.user);email.value='';close();
      }else{
        if(location.protocol!=='https:')throw Error('HTTPS required');
        await api.sendSignInLinkToEmail(auth,address,{url:location.origin+'/studies.html',handleCodeInApp:true});
        email.value='';
        message('Check your inbox for your one-time link. Open it and enter the same email to finish signing in. If no email arrives, check spam or try again later.');
      }
    }catch(e){message(errorText(e));}
    finally{busy=false;send.disabled=false;$('#za-back').disabled=false;}
  });
  $('#za-save-name').addEventListener('click',async()=>{
    if(!user||!auth?.currentUser?.emailVerified)return;
    const field=$('#zs-name'),name=field.value.trim();
    if(!name||name.length>24||name.toLowerCase()==='guest'){profileMessage('Choose a nickname of 1–24 characters other than Guest.');return;}
    const button=$('#za-save-name');button.disabled=true;
    try{await api.updateProfile(auth.currentUser,{displayName:name});setIdentity(auth.currentUser);profileMessage('Display name saved.');}
    catch(e){profileMessage(errorText(e));}
    finally{button.disabled=false;}
  });
  $('#za-sign-out').addEventListener('click',async()=>{
    try{await api.signOut(auth);remember('guest');setIdentity(null);profileMessage('Signed out. Your library is still on this device.');}
    catch(e){profileMessage(errorText(e));}
  });
  $('#za-delete-account').addEventListener('click',async()=>{
    if(!user||!auth?.currentUser?.emailVerified)return;
    if(!confirm('Delete your verified account? Local library data will remain until you clear site data.'))return;
    try{await api.deleteUser(auth.currentUser);remember('guest');setIdentity(null);profileMessage('Account deleted.');}
    catch(e){profileMessage(errorText(e));}
  });
  setIdentity(null);
})();