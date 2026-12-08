import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, ledgerKey } from './fixtures/native-chat.mjs';

test('native fixture: normal reply settles usage', async () => {
  const f = fixture();
  const r = await f.request();
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { reply: f.fakeReply });
  assert.deepEqual(f.ledger(), { spent: 7, reserved: 0 });
  assert.equal(f.calls(), 1);
});

test('native fixture: immediate second message is rejected', async () => {
  const f = fixture();
  assert.equal((await f.request()).status, 200);
  assert.equal((await f.request()).status, 429);
  assert.equal(f.calls(), 1);
});

test('native fixture: daily limit rejects later requests', async () => {
  const f = fixture({ envOverrides: { ZENTRA_DAILY_LIMIT: '1' } });
  assert.equal((await f.request()).status, 200);
  f.advance(3001);
  assert.equal((await f.request()).status, 429);
  assert.equal(f.calls(), 1);
});

test('native fixture: malformed and oversized messages get 400', async () => {
  const f = fixture();
  for (const req of [
    { raw: '{' },
    { messages: [{ role: 'system', content: 'invalid' }] },
    { messages: [{ role: 'user', content: 'x'.repeat(2001) }] },
  ]) assert.equal((await f.request(req)).status, 400);
  assert.equal(f.calls(), 0);
});

test('native fixture: raw body larger than 40000 characters gets 413', async () => {
  const f = fixture();
  assert.equal((await f.request({ raw: 'x'.repeat(40001) })).status, 413);
  assert.equal(f.calls(), 0);
});

test('native fixture: disallowed origin gets 403', async () => {
  const f = fixture();
  assert.equal((await f.request({ from: 'https://example.invalid' })).status, 403);
  assert.equal(f.calls(), 0);
});

test('native fixture: missing required configuration gets 503', async () => {
  const f = fixture({ envOverrides: { ZENTRA_PRICE_IN_USD_PER_MTOK: undefined } });
  assert.equal((await f.request()).status, 503);
  assert.equal(f.calls(), 0);
});

test('native fixture: budget exhaustion gets 503 before provider request', async () => {
  const f = fixture({ state: { spent: 9_999_999, reserved: 0 } });
  assert.equal((await f.request()).status, 503);
  assert.equal(f.calls(), 0);
  assert.deepEqual(f.ledger(), { spent: 9_999_999, reserved: 0 });
});

test('native fixture: clean HTTP provider error releases reservation', async () => {
  const f = fixture({ httpError: true });
  assert.equal((await f.request()).status, 502);
  assert.equal(f.calls(), 1);
  assert.deepEqual(f.ledger(), { spent: 0, reserved: 0 });
});

test('native fixture: neither input nor reply text is ever written to store or logs', async () => {
  const f = fixture();
  const prompt = 'unique private fixture input';
  assert.equal((await f.request({ messages: [{ role: 'user', content: prompt }] })).status, 200);
  const all = JSON.stringify({ writes: f.writes, logs: f.logs });
  assert.ok(!all.includes(prompt));
  assert.ok(!all.includes(f.fakeReply));
  assert.ok(!all.includes('192.0.2.1'));
  assert.ok(f.writes.length >= 4);
  for (const write of f.writes) {
    if (write.key === ledgerKey) assert.deepEqual(Object.keys(write.data).sort(), ['reserved', 'spent']);
    else if (write.key.startsWith('cd-')) assert.deepEqual(Object.keys(write.data), ['t']);
    else if (write.key.startsWith('day-')) assert.deepEqual(Object.keys(write.data), ['n']);
    else assert.fail('unexpected write key');
  }
});

test('native fixture: route is active', () => {
  assert.equal(fixture().config.path, '/api/zentra-chat');
});

test('native fixture: simultaneous requests from the same IP admit only one', async () => {
  const f = fixture();
  const responses = await Promise.all([f.request(), f.request()]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 429]);
  assert.equal(f.calls(), 1);
});

for (const storageFailure of ['init', 'read', 'write']) {
  test(`native fixture: storage ${storageFailure} failure returns 503`, async () => {
    const f = fixture({ storageFailure });
    assert.equal((await f.request()).status, 503);
    assert.equal(f.calls(), 0);
  });
}

for (const fail of ['network', 'timeout']) {
  test(`native fixture: ${fail} error spends full reservation`, async () => {
    const f = fixture({ fail });
    assert.equal((await f.request()).status, 502);
    assert.equal(f.calls(), 1);
    assert.deepEqual(f.ledger(), { spent: f.expectedReserve(), reserved: 0 });
  });
}

test('native fixture: settlement retries and succeeds without logging', async () => {
  const f = fixture({ settleFailures: 2 });
  assert.equal((await f.request()).status, 200);
  assert.equal(f.settlementAttempts(), 3);
  assert.deepEqual(f.ledger(), { spent: 7, reserved: 0 });
  assert.deepEqual(f.logs, []);
});

test('native fixture: settlement exhaustion logs only the numeric amounts', async () => {
  const f = fixture({ settleFailures: 3 });
  const prompt = 'unique text on failed settlement';
  assert.equal((await f.request({ messages: [{ role: 'user', content: prompt }] })).status, 200);
  assert.equal(f.settlementAttempts(), 3);
  assert.deepEqual(f.ledger(), { spent: 0, reserved: f.expectedReserve() });
  assert.equal(f.logs.length, 1);
  assert.equal(f.logs[0].level, 'error');
  assert.equal(f.logs[0].args[0], 'ledger_settle_failed');
  assert.deepEqual(JSON.parse(JSON.stringify(f.logs[0].args[1])), { reserve: f.expectedReserve(), actual: 7 });
  const all = JSON.stringify({ writes: f.writes, logs: f.logs });
  assert.ok(!all.includes(prompt));
  assert.ok(!all.includes(f.fakeReply));
});

test('native fixture: non-Latin and emoji reserve by UTF-8 byte count', async () => {
  const f = fixture();
  const content = '你好🌙مرحبا'.repeat(30);
  assert.equal((await f.request({ messages: [{ role: 'user', content }] })).status, 200);
  const messages = [{ role: 'user', content }];
  const expected = Math.ceil((Buffer.byteLength(JSON.stringify(messages)) + Buffer.byteLength(f.SYSTEM) + 64) * 0.10 + 512 * 0.50) + 1;
  const charsOnly = Math.ceil((JSON.stringify(messages).length + f.SYSTEM.length + 64) * 0.10 + 512 * 0.50) + 1;
  assert.ok(expected > charsOnly);
  assert.deepEqual(f.writes.find(w => w.key === ledgerKey).data, { spent: 0, reserved: expected });
});

for (const [name, usage] of [
  ['missing', undefined], ['empty', {}], ['negative input', { input_tokens: -1, output_tokens: 5 }],
  ['negative output', { input_tokens: 42, output_tokens: -1 }],
  ['non-numeric input', { input_tokens: '42', output_tokens: 5 }],
  ['non-numeric output', { input_tokens: 42, output_tokens: null }],
]) {
  test(`native fixture: provider 200 with ${name} usage spends full reservation`, async () => {
    const f = fixture({ body: { usage, content: [{ type: 'text', text: 'fixture response' }] } });
    const r = await f.request();
    assert.equal(r.status, 502);
    assert.equal(f.calls(), 1);
    assert.deepEqual(f.ledger(), { spent: f.expectedReserve(), reserved: 0 });
  });
}

test('native fixture: two concurrent requests then a later third get 200, 429, 200', async () => {
  const f = fixture();
  const pair = await Promise.all([f.request(), f.request()]);
  assert.deepEqual(pair.map(r => r.status).sort(), [200, 429]);
  f.advance(4000);
  assert.equal((await f.request()).status, 200);
  assert.equal(f.calls(), 2);
});
