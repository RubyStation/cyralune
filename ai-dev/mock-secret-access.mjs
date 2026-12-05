// Test-only secret access interface. The injected reader represents an external
// secret store, but no managed service is configured or contacted by this code.
// Only a synthetic credential is accepted; real provider keys are rejected.
export const TEST_SECRET_NAME='ZENTRA_TEST_CREDENTIAL';
export function createMockSecretAccess({readSecret}={}){
 if(typeof readSecret!=='function')throw new Error('Explicit server-side test secret reader required.');
 return Object.freeze({async available(){
  try{
   const value=await readSecret(TEST_SECRET_NAME);
   return typeof value==='string'&&/^zentra-test-[a-f0-9]{48}$/.test(value);
  }catch{return false;}
 }});
}
