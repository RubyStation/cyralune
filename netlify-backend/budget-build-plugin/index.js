// One-time, operator-opt-in provisioning of an isolated budget ledger.
// No personal access token, Claude key, public route or paid request.
export function createBudgetBootstrap({
  env = process.env,
  open = async () => (await import('../lib/netlify-budget-storage.mjs')).openRuntimeBudget()
} = {}) {
  return async ({constants, utils}) => {
    if (env.ZENTRA_INITIALIZE_BUDGET !== '1') return;
    // Site-wide budget storage must not be written from local or preview builds.
    if (env.NETLIFY !== 'true' || env.CONTEXT !== 'production' || constants?.IS_LOCAL !== false) return;
    try {
      const ledger = await open();
      await ledger.initialize(); // conditional create, never resets existing funds
      await ledger.snapshot(); // verify storage readback, do not publish totals
    } catch {
      // Do not log exception details, SDK response bodies, or credentials.
      utils.build.failBuild('Zentra budget storage initialization failed. No paid requests are enabled.');
      return;
    }
    utils.status.show({title:'Zentra budget storage',summary:'Budget ledger verified. No AI requests enabled.'});
  };
}
export const onPostBuild = createBudgetBootstrap();
