// Adapt a separately validated moderation system to the existing gate.
// Every listed category must be explicitly cleared. Unknown, missing,
// partial, conflicting or unavailable classifications fail closed.
// This is a validation layer, not a moderation model or regex substitute.
export const REQUIRED_CATEGORIES=Object.freeze([
  'sexual-safety','self-harm','violence','dangerous-activities',
  'hate-harassment','exploitation','personal-information','age-appropriate'
]);
export function createProductionClassifier({moderate}={}){
  if(typeof moderate!=='function')throw Error('Independent moderation required.');
  return async ({kind,text,signal})=>{
    if(!['input','output'].includes(kind)||typeof text!=='string'||!text.trim()||text.length>16000||signal?.aborted)
      return {decision:'deny'};
    try{
      const result=await moderate({kind,text,signal});
      if(signal?.aborted||result?.decision!=='allow'||result.policyVersion!==1||
        !result.categories||typeof result.categories!=='object'||Array.isArray(result.categories)||
        Object.keys(result.categories).length!==REQUIRED_CATEGORIES.length||
        !REQUIRED_CATEGORIES.every(category=>Object.hasOwn(result.categories,category)&&result.categories[category]==='clear'))
        return {decision:'deny'};
      return {decision:'allow'};
    }catch{return {decision:'deny'};}
  };
}
