// Simulation ONLY. Units are synthetic, not provider tokenizer output, and
// no actual money is spent. Never treat this ledger as a provider billing cap.
export const MAX_MOCK_BUDGET_NANODOLLARS=10_000_000_000;
const schema='zentra-mock-budget-v1';
// Illustrative Haiku 5.5 short-prompt rates: $0.10/$0.50 per million units.
export function mockCost(inputUnits,outputUnits){
 if(!Number.isSafeInteger(inputUnits)||inputUnits<0||inputUnits>100000||!Number.isSafeInteger(outputUnits)||outputUnits<0||outputUnits>100000)throw new Error('Invalid synthetic usage.');
 return inputUnits*100+outputUnits*500;
}
export function createMockBudget({store,cap=MAX_MOCK_BUDGET_NANODOLLARS}={}){
 if(typeof store?.transaction!=='function'||!Number.isSafeInteger(cap)||cap<1||cap>MAX_MOCK_BUDGET_NANODOLLARS)throw new Error('Explicit test budget store and valid cap required.');
 const current=raw=>{
  if(raw===null)return {schema,cap,used:0};
  if(!raw||raw.schema!==schema||raw.cap!==cap||!Number.isSafeInteger(raw.used)||raw.used<0||raw.used>cap)throw new Error('Invalid simulated budget ledger.');
  return raw;
 };
 return Object.freeze({
  reserve(inputUnits,outputUnits){
   const cost=mockCost(inputUnits,outputUnits);
   return store.transaction(raw=>{
    const state=current(raw),used=state.used+cost;
    if(used>cap)return {result:false};
    return {state:{schema,cap,used},result:true};
   });
  },
  snapshot(){return store.transaction(raw=>{const state=current(raw);return {result:{cap,used:state.used,remaining:cap-state.used,simulated:true}};});}
 });
}
