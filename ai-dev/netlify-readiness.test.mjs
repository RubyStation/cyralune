import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import readiness from '../netlify-backend/functions/readiness.mjs';
test('Netlify readiness route reports hosting status only without reading sensitive input',async()=>{
 const r=await readiness(new Request('https://example.invalid/.netlify/functions/readiness?secret=not-a-real-secret',{headers:{authorization:'Bearer fixture'}}));
 assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('access-control-allow-origin'),null);
 assert.deepEqual(await r.json(),{status:'hosting-readiness-only',backend:'netlify',liveProvider:false,paidRequestsAllowed:false});
});
test('Netlify readiness rejects non-read-only methods and provides safe HEAD',async()=>{
 for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal((await readiness(new Request('https://example.invalid/probe',{method}))).status,405);
 const head=await readiness(new Request('https://example.invalid/probe',{method:'HEAD'}));assert.equal(head.status,200);assert.equal(await head.text(),'');
});
test('Netlify publishes an isolated directory and functions remain outside it',async()=>{
 const config=await readFile(new URL('../netlify.toml',import.meta.url),'utf8');
 assert.match(config,/publish = "netlify-backend\/public"/);assert.match(config,/directory = "netlify-backend\/functions"/);
 assert.doesNotMatch(config,/nyx-static/);
});
