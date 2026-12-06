// No public endpoint or provider connection. This adapter uses the official
// Netlify Blobs SDK and a site-wide store; deploy-specific storage is forbidden.
import {getStore} from '@netlify/blobs';
import {createBudgetLedger} from './budget.mjs';

export const BUDGET_STORE = 'zentra-budget';
export class OperatorConfigError extends Error {
  constructor(code) {
    super('Netlify operator configuration unavailable.');
    this.code = code;
  }
}
export function openRuntimeBudget() {
  return createBudgetLedger(getStore({name: BUDGET_STORE, consistency: 'strong'}));
}

// Intended only for the independently authorized operator's local process.
// Credentials are read from that process, never direct arguments or visitors.
export function openOperatorBudget(env = process.env, sdk = getStore) {
  try {
    const siteID = env.NETLIFY_SITE_ID;
    const token = env.NETLIFY_AUTH_TOKEN;
    if (typeof siteID !== 'string' || !siteID) throw new OperatorConfigError('SITE_ID_MISSING');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(siteID)) throw new OperatorConfigError('SITE_ID_INVALID');
    if (typeof token !== 'string' || !token) throw new OperatorConfigError('TOKEN_MISSING');
    if (/\s/.test(token)) throw new OperatorConfigError('TOKEN_INVALID');
    return createBudgetLedger(sdk({name:BUDGET_STORE, consistency:'strong', siteID, token}));
  } catch (error) {
    if (error instanceof OperatorConfigError) throw error;
    throw new OperatorConfigError('SDK_CONFIGURATION');
  }
}
