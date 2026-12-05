// Local operator utility. No browser access, no request handler and no AI.
// Does not read, store, or transmit any Claude credential.
import {pathToFileURL} from 'node:url';
import {openOperatorBudget} from './lib/netlify-budget-storage.mjs';

export async function runBudgetCommand(args, {open = openOperatorBudget} = {}) {
  if (args.length !== 1 || !['status', 'initialize'].includes(args[0])) {
    return {ok:false, error:'Expected status or initialize.'};
  }
  try {
    const ledger = open();
    if (args[0] === 'initialize') await ledger.initialize();
    const {cap, reserved, remaining} = await ledger.snapshot();
    return {ok:true, capNanodollars:cap, reservedNanodollars:reserved, remainingNanodollars:remaining,
      paidRequestsAllowed:false};
  } catch {
    // SDK errors can include identifiers or details about requests. Do not
    // expose them in output, logs or exception chains.
    return {ok:false, error:'Budget storage unavailable or not initialized. No paid requests allowed.'};
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await runBudgetCommand(process.argv.slice(2));
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
