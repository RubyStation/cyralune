// Invoked only by Netlify's platform-authenticated deploy event handler.
// The site-wide ledger is created once, after a published production deploy.
// Never take credentials, input, or monetary amounts from the event.
export function createDeployBudgetBootstrap({
  env = process.env,
  open = async () => (await import('./netlify-budget-storage.mjs')).openRuntimeBudget(),
  logger = console
} = {}) {
  return async event => {
    if (env.ZENTRA_INITIALIZE_BUDGET !== '1') return;
    const deploy = event?.deploy;
    if (deploy?.context !== 'production' || deploy.state !== 'ready' ||
        typeof deploy.publishedAt !== 'string' || !deploy.publishedAt ||
        !env.SITE_ID || deploy.siteId !== env.SITE_ID || event?.site?.id !== env.SITE_ID) return;
    let phase = 'open';
    try {
      const ledger = await open();
      phase = 'initialize';
      await ledger.initialize();
      phase = 'verify';
      await ledger.snapshot();
      logger.info('Zentra budget ledger verified. No AI requests enabled.');
    } catch (error) {
      // Only allow fixed diagnostic categories; no SDK response or secret values.
      let code = 'STORAGE_UNAVAILABLE';
      if (error?.name === 'MissingBlobsEnvironmentError') code = 'BLOBS_CONTEXT_MISSING';
      else if (error?.name === 'BlobsInternalError' && [401,403].includes(error.status)) code = 'BLOBS_ACCESS_DENIED';
      else if (error?.name === 'BlobsInternalError' && error.status === 404) code = 'BLOBS_NOT_FOUND';
      else if (error?.name === 'BlobsInternalError' && error.status === 429) code = 'BLOBS_THROTTLED';
      logger.error('Zentra budget initialization failed: '+phase+' '+code+'. No AI requests enabled.');
      throw new Error('Budget initialization failed.');
    }
  };
}
