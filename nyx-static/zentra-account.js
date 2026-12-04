/* Email/password authentication via provider. No passwords or email addresses in custom storage. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s), dialog=$('#za-welcome');
  if(!dialog)return;
  const root=document.documentElement, form=$('#za-email-form'), email=$('#za-email'), send=$('#za-send'), status=$('#za-status');
  const choiceKey='zentra-session-choice-v1';
  let auth=null,api=null,initializing=null,user=null,busy=false,mode='register',first=true;
  const password=$('#za-password'),confirmPassword=$('#za-password-confirm'),confirmRow=$('#za-confirm-row');
  const readChoice=()=>{try{return sessionStorage.getItem(choiceKey);}catch{return null;}};
  function remember(value){try{sessionStorage.setItem(choiceKey,value);}catch{}}
  function message(text){status.textContent=text;}
  function profileMessage(text){$('#za-profile-status').textContent=text;}
  function setIdentity(account){
    user=account||null;
    root.dataset.zaMember=user?'member':'guest';
    $('#za-member-label').textContent=user?'Member':'Guest';
    $('#za-open-account').hidden=!!user;
    $('#za-sign-out').hidden=!user;
    $('#za-delete-account').hidden=!user;
    $('#za-save-name').hidden=!user;
    $('#za-profile-hint').textContent=user?'Choose a nickname. Your display name is saved to your account.':'Guest names are fixed. Create an account to choose your display name.';
    document.dispatchEvent(new CustomEvent('zentra:identity',{detail:{signedIn:!!user,name:user?.displayName||'Member'}}));
  }
  function showChoices(){
    mode='register';$('#za-choices').hidden=false;form.hidden=true;email.value='';password.value='';confirmPassword.value='';message('');
    $('#za-title').textContent='Welcome to Zentra';
  }
  function open(){if(!dialog.open)dialog.showModal();}
  function close(){password.value='';confirmPassword.value='';if(dialog.open)dialog.close();}
  function guest(){if(busy)return;remember('guest');setIdentity(null);close();}
  function showEmail(next='register'){
    mode=next;const register=mode==='register';
    $('#za-choices').hidden=true;form.hidden=false;
    $('#za-title').textContent=register?'Create your account':'Welcome back';
    $('#za-email-explanation').textContent=register?'Use your email and a unique password of at least 8 characters.':'Sign in with your email and password.';
    password.value='';confirmPassword.value='';password.autocomplete=register?'new-password':'current-password';
    password.minLength=register?8:1;confirmRow.hidden=!register;confirmPassword.disabled=!register;confirmPassword.required=register;
    $('#za-reset-password').hidden=register;
    send.textContent=register?'Create account →':'Sign in →';message('');open();email.focus();
  }
  function errorText(e){
    const code=e?.code||'';
    if(/invalid-email/.test(code))return 'Enter a valid email address.';
    if(/too-many-requests|quota-exceeded/.test(code))return 'Too many requests. Try again later.';
    if(/invalid-credential|wrong-password|user-not-found|user-disabled/.test(code))return 'Unable to sign in with those credentials.';
    if(/email-already-in-use/.test(code))return 'Unable to create an account with these details. Try signing in instead.';
    if(/weak-password|password-does-not-meet-requirements/.test(code))return 'Choose a stronger password that meets the account requirements.';
    if(/operation-not-allowed|configuration-not-found|unauthorized-domain|app-not-authorized|invalid-api-key/.test(code))return 'Email accounts are not enabled yet. You can continue as a guest.';
    if(/requires-recent-login/.test(code))return 'Please sign out and sign in again before deleting your account.';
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
        if(current){remember('member');if(!busy)close();}
      });
      setIdentity(auth.currentUser);
      return auth;
    })().finally(()=>{initializing=null;});
    return initializing;
  }
  async function begin(){
    if(!first||document.getElementById('zentra-startup'))return;
    first=false;
    if(readChoice()==='member'){
      try{await init();if(user)return;}catch{}
    }
    if(readChoice()==='guest')return;
    showChoices();open();
  }
  const introObserver=new MutationObserver(()=>{if(!document.getElementById('zentra-startup')){introObserver.disconnect();begin();}});
  introObserver.observe(document.body,{childList:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else queueMicrotask(begin);
  $('#za-start-account').addEventListener('click',()=>showEmail('register'));
  $('#za-existing').addEventListener('click',()=>showEmail('signin'));
  $('#za-guest').addEventListener('click',guest);
  $('#za-back').addEventListener('click',()=>{if(!busy)showChoices();});
  $('#za-open-account').addEventListener('click',()=>{showChoices();open();});
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)guest();});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!form.reportValidity())return;
    const address=email.value.trim(),register=mode==='register';
    if(register&&(password.value.length<8||password.value!==confirmPassword.value)){message('Use at least 8 characters and make sure your passwords match.');return;}
    busy=true;send.disabled=true;$('#za-back').disabled=true;
    message(register?'Creating your account…':'Signing in…');
    try{
      if(location.protocol!=='https:')throw Error('HTTPS required');
      await init();
      const result=register
        ?await api.createUserWithEmailAndPassword(auth,address,password.value)
        :await api.signInWithEmailAndPassword(auth,address,password.value);
      remember('member');setIdentity(result.user);email.value='';close();
    }catch(e){message(errorText(e));}
    finally{password.value='';confirmPassword.value='';busy=false;send.disabled=false;$('#za-back').disabled=false;}
  });
  $('#za-reset-password').addEventListener('click',async()=>{
    if(busy||mode!=='signin'||!email.reportValidity())return;
    busy=true;send.disabled=true;$('#za-back').disabled=true;
    try{
      await init();
      try{await api.sendPasswordResetEmail(auth,email.value.trim());}catch(e){if(e?.code!=='auth/user-not-found')throw e;}
      message('If an account exists for this address, a password reset email will be sent.');
    }catch(e){message(errorText(e));}
    finally{busy=false;send.disabled=false;$('#za-back').disabled=false;}
  });
  $('#za-save-name').addEventListener('click',async()=>{
    if(!user||auth?.currentUser?.uid!==user.uid)return;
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
    if(!user||auth?.currentUser?.uid!==user.uid)return;
    if(!confirm('Delete your account? Local library data will remain until you clear site data.'))return;
    try{await api.deleteUser(auth.currentUser);remember('guest');setIdentity(null);profileMessage('Account deleted.');}
    catch(e){profileMessage(errorText(e));}
  });
  setIdentity(null);
})();