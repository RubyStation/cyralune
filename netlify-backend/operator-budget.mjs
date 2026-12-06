// Local operator utility. No browser access, no request handler and no AI.
// Does not read, store, or transmit any Claude credential.
import {pathToFileURL} from 'node:url';
import {openOperatorBudget, OperatorConfigError} from './lib/netlify-budget-storage.mjs';

const configMessages = Object.freeze({
  SITE_ID_MISSING:'App ID environment variable is missing.',
  SITE_ID_INVALID:'App ID is not a valid UUID.',
  TOKEN_MISSING:'Netlify access token environment variable is missing.',
  TOKEN_INVALID:'Netlify access token contains whitespace.',
  SDK_CONFIGURATION:'Netlify SDK configuration could not be opened.'
});

function safeDiagnostic(error, phase) {
  let code = 'STORAGE_UNAVAILABLE';
  let message = 'Budget storage is unavailable, invalid, or not initialized.';
  if (error instanceof OperatorConfigError && Object.hasOwn(configMessages,error.code)) {
    code = error.code;
    message = configMessages[code];
  } else if (error?.name === 'BlobsInternalError') {
    const status = error.status;
    if (status === 401 || status === 403) {
      code = 'NETLIFY_ACCESS_DENIED';
      message = 'Netlify denied access. The operator should check credential validity and project permissions.';
    } else if (status === 404) {
      code = 'NETLIFY_NOT_FOUND';
      message = 'Netlify could not find the requested project or storage resource.';
    } else if (status === 429) {
      code = 'NETLIFY_RATE_LIMIT';
      message = 'Netlify throttled the request. Try again later.';
    } else if (Number.isInteger(status) && status >= 500 && status <= 599) {
      code = 'NETLIFY_SERVICE_ERROR';
      message = 'Netlify returned a server error.';
    } else if (Number.isInteger(status) && status >= 400 && status <= 499) {
      code = 'NETLIFY_REQUEST_REJECTED';
      message = 'Netlify rejected the storage request.';
    }
  } else if (error instanceof TypeError && error.message === 'fetch failed') {
    code = 'NETWORK_UNAVAILABLE';
    message = 'The terminal could not reach Netlify storage.';
  }
  return {ok:false, code, phase, error:message+' No paid requests allowed.'};
}

export async function runBudgetCommand(args, {open = openOperatorBudget} = {}) {
  if (args.length !== 1 || !['status', 'initialize'].includes(args[0])) {
    return {ok:false, error:'Expected status or initialize.'};
  }
  let phase = 'configuration';
  try {
    const ledger = open();
    if (args[0] === 'initialize') {
      phase = 'initialize';
      await ledger.initialize();
    }
    phase = 'read';
    const {cap, reserved, remaining} = await ledger.snapshot();
    return {ok:true, capNanodollars:cap, reservedNanodollars:reserved, remainingNanodollars:remaining,
      paidRequestsAllowed:false};
  } catch (error) {
    // SDK errors can include identifiers or details about requests. Do not
    // expose them in output, logs or exception chains.
    return safeDiagnostic(error, phase);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await runBudgetCommand(process.argv.slice(2));
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
