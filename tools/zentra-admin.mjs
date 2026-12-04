// Run only in a trusted project administrator's environment, never in Hosting.
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
const [projectId,uid,action='grant']=process.argv.slice(2);
if(!projectId||!uid||!['grant','revoke'].includes(action)){
 console.error('Usage: node zentra-admin.mjs PROJECT_ID USER_UID grant|revoke');
 process.exit(1);
}
const auth=getAuth(initializeApp({credential:applicationDefault(),projectId}));
try{
 const user=await auth.getUser(uid);
 if(action==='grant'&&(!user.emailVerified||user.disabled))throw Error('Administrator must have a verified email and an enabled account.');
 const prompt=createInterface({input:stdin,output:stdout});
 let response;
 try{response=await prompt.question(action.toUpperCase()+' admin role for '+user.uid+' ('+ (user.email||'no email')+') in '+projectId+'? Type '+action.toUpperCase()+': ');}finally{prompt.close();}
 if(response!==action.toUpperCase()){console.log('Cancelled. No changes made.');process.exit(0);}
 const claims={...user.customClaims};
 if(action==='grant')claims.admin=true;else delete claims.admin;
 await auth.setCustomUserClaims(uid,claims);
 if(action==='revoke')await auth.revokeRefreshTokens(uid);
 const updated=await auth.getUser(uid);
 console.log('Administrator claim: '+String(updated.customClaims?.admin===true));
 console.log('Sign out and sign in again, or refresh the account role in Settings.');
}catch(error){console.error('Role update failed:',error.code||error.message);process.exitCode=1;}
