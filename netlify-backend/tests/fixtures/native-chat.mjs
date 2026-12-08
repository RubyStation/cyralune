import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { runInNewContext } from 'node:vm';

// Exercise the installed source in an isolated VM, with synthetic configuration
// and no access to real process environment, network or Blobs credentials.
const source = readFileSync(new URL('../../functions/zentra-chat.mjs', import.meta.url), 'utf8');
const program = source
  .replace(/^import .*;\r?$/gm, '')
  .replace('export default async', 'const handler = async')
  .replace('export const config', 'const config') + '\n({ handler, config, SYSTEM });';
const origin = 'https://cryalune.firebaseapp.com';
export const ledgerKey = 'native-ledger-v1';

export function fixture({ envOverrides = {}, fail = false, state, body, httpError = false, storageFailure, settleFailures = 0 } = {}) {
  const records = new Map();
  const writes = [];
  const logs = [];
  let settlementAttempts = 0;
  let expectedReserve;
  let etag = 0, calls = 0, now = Date.UTC(2026, 0, 1);
  const clone = value => JSON.parse(JSON.stringify(value));
  if (state) records.set(ledgerKey, { data: clone(state), etag: String(++etag) });
  const store = {
    async get(key) { return records.has(key) ? clone(records.get(key).data) : null; },
    async getWithMetadata(key) {
      if (storageFailure === "read") throw new Error("synthetic read failure");
      return records.has(key) ? clone(records.get(key)) : null;
    },
    async setJSON(key, value, opts = {}) {
      if (storageFailure === "write") throw new Error("synthetic write failure");
      if (key === ledgerKey && value.reserved === 0) {
        settlementAttempts++;
        if (settlementAttempts <= settleFailures) throw new Error("synthetic settle failure");
      }
      const current = records.get(key);
      if ((opts.onlyIfNew && current) || (opts.onlyIfMatch && current?.etag !== opts.onlyIfMatch))
        return { modified: false };
      const data = clone(value);
      writes.push({ key, data });
      records.set(key, { data, etag: String(++etag) });
      return { modified: true };
    },
  };
  const fakeReply = 'A fixture reply, never persisted.';
  const env = {
    ZENTRA_CLAUDE_API_KEY: 'non-credential-test-marker',
    ZENTRA_COOLDOWN_SALT: randomBytes(32).toString('hex'),
    ZENTRA_PRICE_IN_USD_PER_MTOK: '0.10',
    ZENTRA_PRICE_OUT_USD_PER_MTOK: '0.50',
    ...envOverrides,
  };
  class Clock extends Date {
    static now() { return now; }
  }
  const { handler, config, SYSTEM } = runInNewContext(program, {
    createHmac, Buffer, getStore: name => { assert.equal(name, 'zentra-budget'); if (storageFailure === 'init') throw new Error('synthetic init failure'); return store; },
    process: { env }, Date: Clock, Response, AbortController,
    setTimeout: fail === "timeout" ? callback => { queueMicrotask(callback); return 1; } : setTimeout,
    clearTimeout: fail === "timeout" ? () => {} : clearTimeout,
    console: Object.fromEntries(["log", "error", "warn", "info", "debug"].map(level =>
      [level, (...args) => logs.push({ level, args })])),
    fetch: async (url, init) => {
      calls++;
      assert.equal(url, 'https://api.anthropic.com/v1/messages');
      const payload = JSON.parse(init.body);
      assert.equal(payload.max_tokens, 512);
      assert.equal(payload.messages.at(-1).role, 'user');
      expectedReserve = Math.ceil((Buffer.byteLength(JSON.stringify(payload.messages)) + Buffer.byteLength(payload.system) + 64) * 0.10 + 512 * 0.50) + 1;
      if (fail === "timeout") {
        await new Promise((_, reject) => init.signal.aborted ? reject(new Error("aborted")) :
          init.signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true }));
      }
      if (fail) throw new Error('synthetic provider failure');
      if (httpError) return new Response(null, { status: 429 });
      return Response.json(body ?? {
        usage: { input_tokens: 42, output_tokens: 5 },
        content: [{ type: 'text', text: fakeReply }],
      });
    },
  });
  return {
    request: ({ messages = [{ role: 'user', content: 'fixture question' }],
      raw, from = origin, ip = '192.0.2.1' } = {}) => handler(
      new Request('http://localhost/api/zentra-chat', {
        method: 'POST', headers: { origin: from, 'content-type': 'application/json' },
        body: raw ?? JSON.stringify({ messages }),
      }), { ip }),
    ledger: () => records.get(ledgerKey)?.data,
    writes, logs, config, SYSTEM, expectedReserve: () => expectedReserve,
    settlementAttempts: () => settlementAttempts, fakeReply, calls: () => calls, advance: ms => { now += ms; },
  };
}
