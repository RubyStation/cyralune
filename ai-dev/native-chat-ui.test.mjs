import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderChatText } from '../nyx-static/zentra-ai-preview.mjs';

const ui = await readFile(new URL('../nyx-static/zentra-ai.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../nyx-static/studies.html', import.meta.url), 'utf8');

test('Zentra chat renders HTML-shaped output literally through textContent', () => {
  const payload = '<img src=x onerror=alert(1)><script>alert(2)</script>';
  let value;
  const element = {
    set textContent(text) { value = text; },
    set innerHTML(_) { assert.fail('HTML must not be interpreted'); },
  };
  renderChatText(element, payload);
  assert.equal(value, payload);
  assert.match(ui, /renderChatText\(p,m\.text/);
  assert.doesNotMatch(ui, /\.innerHTML\s*=/);
});

test('Zentra chat only keeps session history, has a visible notice and disables pending send', () => {
  assert.doesNotMatch(ui, /localStorage|sessionStorage|indexedDB/);
  assert.match(ui, /let chats=\[\]/);
  assert.match(ui, /\$\('#zai-send'\)\.disabled=!!job\|\|!input\.value\.trim\(\)/);
  assert.match(html, /<p class="zai-disclaimer">AI-generated and can be wrong\. Please don't share personal information\./);
  assert.doesNotMatch(html, /id="zai-save-history"/);
});
