import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const boot = readFileSync(new URL('../nyx-static/games/snowrider3d/boot.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../nyx-static/games/snowrider3d/index.html', import.meta.url), 'utf8');

function harness({webgl = true, scriptError = false, autoReady = true} = {}) {
  const elements = new Map();
  const requests = [];
  let copied = '';
  class FakeElement {
    constructor() {
      this.hidden = false;
      this.value = '';
      this.textContent = '';
      this.handlers = {};
    }
    addEventListener(type, fn) { this.handlers[type] = fn; }
    focus() {}
    select() {}
    getContext() { return webgl ? {} : null; }
  }
  class FakeScript extends FakeElement {}
  const element = id => {
    if (!elements.has(id)) elements.set(id, new FakeElement());
    return elements.get(id);
  };
  const window = {
    innerWidth: 1024,
    innerHeight: 600,
    handlers: {},
    addEventListener(type, fn) { this.handlers[type] = fn; },
    postMessage() {}
  };
  window.parent = window;
  const document = {
    querySelector: element,
    createElement(tag) { return tag === 'script' ? new FakeScript() : new FakeElement(); },
    head: {
      append(script) {
        queueMicrotask(() => {
          if (scriptError) return script.onerror();
          window.UnityLoader = {
            Error: {handler() {}},
            instantiate(container, config, options) {
              assert.equal(container, 'gameContainer');
              assert.equal(config, './build/config.json');
              if (autoReady) options.onProgress(null, 1);
            }
          };
          script.onload();
        });
      }
    }
  };
  const navigator = {
    userAgent: 'Chrome (CrOS)',
    clipboard: {async writeText(text) { copied = text; }}
  };
  vm.runInNewContext(boot, {
    document, window, navigator,
    location: {origin: 'https://cryalune.firebaseapp.com'},
    HTMLScriptElement: FakeScript,
    WebAssembly: {}, AbortController,
    setTimeout: () => 1, clearTimeout() {},
    fetch: async (url, options) => {
      requests.push({url, method: options.method});
      return {status: 200, headers: {get: () => '1234'}};
    }
  });
  return {elements, window, requests, get copied() {return copied;}};
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test('Snow Rider has selectable, developer-tools-free diagnostics', () => {
  assert.match(page, /id="diagnostics"/);
  assert.doesNotMatch(page, /id="diagnostics" hidden/);
  assert.match(page, /id="diagnostic-report" readonly/);
  assert.match(page, /id="check-files"/);
  assert.match(page, /id="copy-report"/);
  assert.match(page, /window\.__cryaluneSnowBootStarted = false/);
  assert.match(page, /boot\.js\?v=/);
  assert.match(boot, /window\.__cryaluneSnowBootStarted = true/);
});

test('the HTML fallback explains a missing boot.js and still permits copying the report', async () => {
  const inline = page.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(inline, 'Missing independent HTML fallback');
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      hidden: false, value: '', textContent: '', handlers: {},
      addEventListener(type, callback) { this.handlers[type] = callback; },
      focus() {}, select() {}
    });
    return elements.get(id);
  };
  let copied = '';
  const window = {handlers: {}, addEventListener(type, callback) { this.handlers[type] = callback; }};
  vm.runInNewContext(inline, {
    window,
    document: {querySelector: element},
    navigator: {clipboard: {async writeText(text) {copied = text;}}}
  });
  assert.equal(window.__cryaluneSnowBootStarted, false);
  window.handlers.load();
  assert.match(element('#message').textContent, /startup script did not run/);
  assert.match(element('#diagnostic-report').value, /boot\.js did not execute/);
  assert.equal(element('#check-files').hidden, true);
  await element('#copy-report').handlers.click();
  assert.match(copied, /Snow Rider startup report/);
});

test('a stalled game allows file checks before an error is raised', async () => {
  const h = harness({autoReady: false});
  await flush();
  await h.elements.get('#check-files').handlers.click();
  assert.equal(h.requests.length, 5);
  assert.match(h.elements.get('#diagnostic-report').value, /framework\.unityweb: HTTP 200/);
});

test('successful Snow Rider initialization hides the loading screen without extra downloads', async () => {
  const h = harness();
  await flush();
  assert.equal(h.elements.get('#loading').hidden, true);
  assert.deepEqual(h.requests, []);
});

test('a missing loader shows its real failure stage and checks local files', async () => {
  const h = harness({scriptError: true});
  await flush();
  assert.match(h.elements.get('#message').textContent, /could not load/i);
  assert.match(h.elements.get('#diagnostic-report').value, /Could not load \.\/build\/UnityLoader\.js/);
  assert.match(h.elements.get('#diagnostic-report').value, /code\.unityweb: HTTP 200/);
  assert.equal(h.elements.get('#diagnostics').hidden, false);
  assert.equal(h.requests.length, 5);
  assert.ok(h.requests.every(item => item.method === 'HEAD'));
  await h.elements.get('#copy-report').handlers.click();
  assert.match(h.copied, /Cryalune \/ Snow Rider 3D loading report/);
});

test('unsupported WebGL produces a readable error without requesting game files', async () => {
  const h = harness({webgl: false});
  await flush();
  assert.match(h.elements.get('#message').textContent, /WebGL graphics/);
  assert.equal(h.elements.get('#retry').hidden, true);
  assert.deepEqual(h.requests, []);
});

test('Unity engine errors remain visible even without a rejected script promise', async () => {
  const h = harness({autoReady: false});
  await flush();
  h.window.UnityLoader.Error.handler(new Error('WebAssembly memory allocation failed'));
  await flush();
  assert.match(h.elements.get('#message').textContent, /Unity engine error/);
  assert.match(h.elements.get('#diagnostic-report').value, /memory allocation failed/);
});
