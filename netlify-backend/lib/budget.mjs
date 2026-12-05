// Server-only reservation ledger. No provider or paid request route.
// Currency is integer nanodollars. A trusted operator must establish the
// maximum possible request charge from actual provider pricing before use.
export const CAP = 10_000_000_000;
const SCHEMA = 'zentra-budget-v1';
const KEY = 'lifetime-budget-v1';
const validAmount = n => Number.isSafeInteger(n) && n > 0 && n <= CAP;
const validate = entry => {
  if (!entry || typeof entry.etag !== 'string' || !entry.etag ||
      entry.data?.schema !== SCHEMA || entry.data.cap !== CAP ||
      !Number.isSafeInteger(entry.data.reserved) ||
      entry.data.reserved < 0 || entry.data.reserved > CAP) {
    throw new Error('Budget unavailable.');
  }
  return entry;
};

// Uses Netlify Blobs getWithMetadata/setJSON interface. Strong reads and
// conditional writes are required. Never fall back to a local/in-memory cap.
export function createBudgetLedger(store, { maxAttempts = 8 } = {}) {
  if (typeof store?.getWithMetadata !== 'function' ||
      typeof store?.setJSON !== 'function' ||
      !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 16) {
    throw new Error('Invalid budget store.');
  }
  const read = async () => validate(await store.getWithMetadata(KEY, {
    type: 'json', consistency: 'strong'
  }));
  return Object.freeze({
    // Explicit provisioning only. Do not call from an ordinary request.
    // Repeated initialization never resets an existing ledger.
    async initialize() {
      const result = await store.setJSON(KEY, {schema: SCHEMA, cap: CAP, reserved: 0}, {onlyIfNew: true});
      if (result?.modified !== true && result?.modified !== false) throw new Error('Budget unavailable.');
      return (await read()).data.cap;
    },
    async reserve(maxCharge) {
      if (!validAmount(maxCharge)) throw new Error('Invalid maximum charge.');
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const {data, etag} = await read();
        if (maxCharge > data.cap - data.reserved) return false;
        const result = await store.setJSON(KEY, {...data, reserved: data.reserved + maxCharge}, {onlyIfMatch: etag});
        if (result?.modified === true) return true;
        if (result?.modified !== false) throw new Error('Budget unavailable.');
      }
      throw new Error('Budget contention.');
    },
    async snapshot() {
      const {data} = await read();
      return {cap: data.cap, reserved: data.reserved, remaining: data.cap - data.reserved};
    }
  });
}
