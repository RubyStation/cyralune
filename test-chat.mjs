// Offline smoke test against the real handler source, with synthetic Blobs and
// provider responses. Never reads local environment variables or calls a provider.
import { setTimeout as delay } from "node:timers/promises";
import { fixture } from "./netlify-backend/tests/fixtures/native-chat.mjs";

const f = fixture();
const send = async (text) => {
  const r = await f.request({ messages: [{ role: "user", content: text }] });
  console.log(r.status, await r.json());
  return r.status;
};
const pair = await Promise.all([
  send("Say hello in five words."),
  send("Second message right away."),
]);
await delay(4000);
f.advance(4000);
const third = await send("Third message after cooldown.");
if (pair.sort().join(",") !== "200,429" || third !== 200) process.exitCode = 1;
