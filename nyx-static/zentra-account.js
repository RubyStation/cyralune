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
  let cloudBusy=false,cloudModule=null;
  function refreshSecurity(){
    for(const id of ['zn-security-signout','zn-old-password','zn-new-password','zn-confirm-password','zn-password-change','zn-sync-save','zn-sync-load','zn-sync-delete']){
      const el=$('#'+id);if(el)el.disabled=!user||cloudBusy;
    }
    $('#zn-security-state').textContent=user?'Member · Signed in on this browser session':'Guest · No account session';
    $('#zn-sync-status').textContent=user?'Ready to save or restore when the cloud database is enabled.':'Sign in to use Sync.';
  }
  let roleRevision=0;
  async function refreshRole(account,force=false){
    const revision=++roleRevision;
    const role=account?'Member':'Guest';
    let label=role;
    try{if(account){const token=await api.getIdTokenResult(account,force);if(token.claims.admin===true&&token.claims.email_verified===true)label='Administrator';}}catch{}
    if(revision!==roleRevision||user?.uid!==account?.uid)return;
    root.dataset.zaRole=label.toLowerCase();
    $('#za-member-label').textContent=label;
    $('#zn-role-state').textContent=label;
    document.dispatchEvent(new CustomEvent('zentra:ai-role',{detail:{allowed:label==='Administrator',uid:label==='Administrator'?account.uid:null}}));
  }
  function setIdentity(account){
    const changed=user?.uid!==account?.uid;
    if(changed)$('#za-verification-status').textContent='';
    user=account||null;
    root.dataset.zaMember=user?'member':'guest';
    if(changed||!user){
      $('#za-member-label').textContent=user?'Member':'Guest';
      $('#zn-role-state').textContent=user?'Member':'Guest';
      root.dataset.zaRole=user?'member':'guest';
      document.dispatchEvent(new CustomEvent('zentra:ai-role',{detail:{allowed:false,uid:null}}));
    }
    $('#zn-role-refresh').disabled=!user;
    void refreshRole(user);
    $('#za-open-account').hidden=!!user;
    $('#za-sign-out').hidden=!user;
    $('#za-delete-account').hidden=!user;
    $('#za-save-name').hidden=!user;
    $('#za-profile-hint').textContent=user?'Choose a nickname. Your display name is saved to your account.':'Guest names are fixed. Create an account to choose your display name.';
    refreshSecurity();
    refreshVerification();
    document.dispatchEvent(new CustomEvent('zentra:identity',{detail:{signedIn:!!user,name:user?.displayName||'Member',emailVerified:user?.emailVerified===true}}));
  }
  $('#zn-role-refresh').addEventListener('click',async()=>{const account=user;if(!account)return;const button=$('#zn-role-refresh');button.disabled=true;try{await refreshRole(account,true);}finally{button.disabled=!user;}});
  let verificationBusy=false;
  function refreshVerification(){
    $('#za-email-verification').hidden=!user;
    $('#za-verification-state').textContent=user?.emailVerified?'Email verified':'Email not verified';
    $('#za-send-verification').hidden=!user||user.emailVerified===true;
    $('#za-refresh-verification').hidden=!user||user.emailVerified===true;
    $('#za-send-verification').disabled=verificationBusy;
    $('#za-refresh-verification').disabled=verificationBusy;
  }
  async function verifyEmail(refresh){
    const current=auth?.currentUser;
    if(!current||current.uid!==user?.uid||verificationBusy)return;
    verificationBusy=true;refreshVerification();
    try{
      if(refresh){await api.reload(current);if(auth.currentUser?.uid!==current.uid)return;await api.getIdToken(current,true);setIdentity(current);$('#za-verification-status').textContent=current.emailVerified?'Email verified successfully.':'Email is not verified yet. Open the verification link in your inbox first.';}
      else{await api.sendEmailVerification(current);if(auth.currentUser?.uid===current.uid)$('#za-verification-status').textContent='Verification email sent. Open the link, then select Check verification.';}
    }catch(e){$('#za-verification-status').textContent=errorText(e);}
    finally{verificationBusy=false;refreshVerification();}
  }
  $('#za-send-verification').addEventListener('click',()=>verifyEmail(false));
  $('#za-refresh-verification').addEventListener('click',()=>verifyEmail(true));
  function showChoices(){
    mode='register';$('#za-choices').hidden=false;form.hidden=true;email.value='';password.value='';confirmPassword.value='';message('');
    $('#za-title').textContent='Welcome to Zentra';
  }
  function open(){if(!dialog.open)dialog.showModal();}
  function close(){password.value='';confirmPassword.value='';if(dialog.open)dialog.close();}
  function guest(){if(busy)return;if(user){close();return;}remember('guest');setIdentity(null);close();}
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
    if(code==='zentra/config')return 'Firebase web configuration is unavailable. Check Hosting configuration and deploy again.';
    if(code==='zentra/sdk')return 'The authentication library could not load. Check your connection and browser permissions.';
    if(code==='zentra/https')return 'Account sign-in requires HTTPS.';
    if(/invalid-email/.test(code))return 'Enter a valid email address.';
    if(/too-many-requests|quota-exceeded/.test(code))return 'Too many requests. Try again later.';
    if(/invalid-credential|wrong-password|user-not-found|user-disabled/.test(code))return 'Unable to sign in with those credentials.';
    if(/email-already-in-use/.test(code))return 'Unable to create an account with these details. Try signing in instead.';
    if(/weak-password|password-does-not-meet-requirements/.test(code))return 'Choose a stronger password that meets the account requirements.';
    if(/operation-not-allowed|configuration-not-found/.test(code))return 'Email accounts are not enabled in Firebase Authentication. Ask the site administrator to enable Email/Password.';
    if(/unauthorized-domain|app-not-authorized|invalid-api-key/.test(code))return 'The site is not authorized for Firebase Authentication. Ask the administrator to check the project configuration.';
    if(/requires-recent-login/.test(code))return 'Please sign out and sign in again before deleting your account.';
    if(/network-request-failed/.test(code))return 'Could not reach the sign-in service. Try again on an available connection.';
    return 'Account service unavailable. You can still continue as a guest.';
  }
  async function init(){
    if(auth)return auth;
    if(initializing)return initializing;
    initializing=(async()=>{
      let config,modules;
      try{
        config=await fetch('/__/firebase/init.json',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('config unavailable');return r.json();});
        if(!config.apiKey||!config.projectId||!config.appId)throw Error('config unavailable');
      }catch{throw Object.assign(Error('Firebase configuration unavailable'),{code:'zentra/config'});}
      const base='https://www.gstatic.com/firebasejs/11.10.0/';
      try{modules=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);}catch{throw Object.assign(Error('Firebase SDK unavailable'),{code:'zentra/sdk'});}
      const [appModule,authModule]=modules;
      const app=appModule.getApps().length?appModule.getApp():appModule.initializeApp(config);
      api=authModule;
      const candidate=api.getAuth(app);
      await candidate.authStateReady();
      if(candidate.currentUser?.isAnonymous)await api.signOut(candidate);
      await api.setPersistence(candidate,api.browserSessionPersistence);
      auth=candidate;
      api.onAuthStateChanged(auth,current=>{
        if(busy&&current)return;
        setIdentity(current);
        if(current){remember('member');if(!busy)close();}
      });
      api.onIdTokenChanged(auth,current=>{if(current&&current.uid===user?.uid)void refreshRole(current);});
      setIdentity(auth.currentUser);
      return auth;
    })().finally(()=>{initializing=null;});
    return initializing;
  }
  async function begin(){
    if(!first||document.getElementById('zentra-startup'))return;
    first=false;
    try{await init();if(user)return;}catch{}
    if(readChoice()==='guest')return;
    showChoices();open();
  }
  const introObserver=new MutationObserver(()=>{if(!document.getElementById('zentra-startup')){introObserver.disconnect();begin();}});
  introObserver.observe(document.body,{childList:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else queueMicrotask(begin);
  document.addEventListener('zentra:ai-signin',()=>showEmail('signin'));
  document.addEventListener('zentra:ai-role-check',()=>{if(user)void refreshRole(user,true);});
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
      if(location.protocol!=='https:')throw Object.assign(Error('HTTPS required'),{code:'zentra/https'});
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
  async function cloudRef(){
    if(!auth?.currentUser||!user||auth.currentUser.uid!==user.uid)throw Error('Sign in first');
    const uid=user.uid;
    cloudModule ||= await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');
    if(auth.currentUser?.uid!==uid)throw Error('Account changed');
    return cloudModule.doc(cloudModule.getFirestore(auth.app),'zentraPreferences',uid);
  }
  function syncStatus(text){$('#zn-sync-status').textContent=text;}
  async function cloudAction(kind){
    if(!user||cloudBusy)return;
    if(kind==='save'&&!confirm('Upload your selected settings and favorites? This replaces your previous cloud snapshot.'))return;
    if(kind==='load'&&!confirm('Restore saved cloud settings and favorites? This replaces the selected local records.'))return;
    if(kind==='delete'&&!confirm('Permanently delete your cloud snapshot? Local settings and favorites will remain.'))return;
    cloudBusy=true;refreshSecurity();syncStatus('Connecting to your private snapshot…');
    let result='';
    try{
      const uid=user.uid,ref=await cloudRef();
      if(kind==='save'){
        const snapshot={schema:1};
        document.dispatchEvent(new CustomEvent('zentra:sync-export',{detail:snapshot}));
        if(!snapshot.preferences||!Array.isArray(snapshot.mediaFavorites)||!Array.isArray(snapshot.gameFavorites))throw Error('Local data unavailable');
        snapshot.updatedAt=cloudModule.serverTimestamp();
        await cloudModule.setDoc(ref,snapshot);
        result='Snapshot saved to your account.';
      }else if(kind==='load'){
        const snap=await cloudModule.getDoc(ref);
        if(auth.currentUser?.uid!==uid)throw Error('Account changed');
        if(!snap.exists())result='No saved snapshot yet.';
        else{const value=snap.data();if(value.schema!==1)throw Error('Unsupported snapshot');document.dispatchEvent(new CustomEvent('zentra:sync-import',{detail:value}));result='Cloud preferences and favorites restored.';}
      }else{await cloudModule.deleteDoc(ref);result='Cloud snapshot deleted.';}
    }catch(e){result=e?.code==='permission-denied'?'Cloud access denied. Check the private database rules.':'Cloud sync unavailable. Confirm database setup and connectivity.';}
    finally{cloudBusy=false;refreshSecurity();syncStatus(result);}
  }
  for(const kind of ['save','load','delete'])$('#zn-sync-'+kind).addEventListener('click',()=>cloudAction(kind));
  $('#zn-security-signout').addEventListener('click',()=>$('#za-sign-out').click());
  $('#zn-password-form').addEventListener('submit',async e=>{
    e.preventDefault();if(!user||cloudBusy||auth?.currentUser?.uid!==user.uid)return;
    const old=$('#zn-old-password'),next=$('#zn-new-password'),confirmation=$('#zn-confirm-password'),state=$('#zn-security-status');
    if(next.value.length<8||next.value!==confirmation.value){state.textContent='Choose at least 8 characters and matching passwords.';return;}
    cloudBusy=true;refreshSecurity();
    try{const current=auth.currentUser;await api.reauthenticateWithCredential(current,api.EmailAuthProvider.credential(current.email,old.value));await api.updatePassword(current,next.value);state.textContent='Password updated.';}
    catch(e){state.textContent=errorText(e);}
    finally{old.value='';next.value='';confirmation.value='';cloudBusy=false;refreshSecurity();}
  });
  $('#za-delete-account').addEventListener('click',async()=>{
    if(!user||auth?.currentUser?.uid!==user.uid)return;
    if(!confirm('Delete your account? Local library data will remain until you clear site data.'))return;
    try{if(cloudBusy)return;try{const ref=await cloudRef();await cloudModule.deleteDoc(ref);}catch(e){if(!confirm('Cloud snapshot removal could not be confirmed. Delete only your authentication account anyway?'))return;}await api.deleteUser(auth.currentUser);remember('guest');setIdentity(null);profileMessage('Account deleted.');}
    catch(e){profileMessage(errorText(e));}
  });
  setIdentity(null);
})();