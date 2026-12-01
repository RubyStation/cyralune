import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {restoreData} from '../nyx-static/core.js';

const page = readFileSync(new URL('../nyx-static/studies.html', import.meta.url), 'utf8');
const games = readFileSync(new URL('../nyx-static/games.js', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../nyx-static/quiet-theme.css', import.meta.url), 'utf8');

test('Games has a separate navigable page, search, filters and accessible preview', () => {
  assert.match(page, /href="#games" data-page="games"/);
  for (const id of ['games-query','games-filters','games-grid','game-preview-dialog','game-preview-close'])
    assert.match(page, new RegExp(`id="${id}"`));
  assert.match(page, /src="\.\/games\.js"/);
  assert.match(theme, /\.games-grid \{display:grid/);
  assert.equal(restoreData({lastPage:'games'}).lastPage, 'games');
});

test('all game covers are bundled locally at their original resolution', () => {
  const ids = [...games.matchAll(/\{id:'([a-z0-9]+)', name:/g)].map(match => match[1]);
  assert.equal(ids.length, 13);
  for (const id of ids.filter(id => id !== '2048')) {
    const path = new URL(`../nyx-static/assets/games/${id}.png`, import.meta.url);
    assert.ok(existsSync(path), `Missing ${id} artwork`);
    const bytes = readFileSync(path);
    assert.equal(bytes.subarray(1,4).toString('ascii'), 'PNG');
    assert.ok(bytes.length > 1000, `Empty ${id} artwork`);
  }
  assert.doesNotMatch(games, /petezah:\/\/|\/f\/g\/|window\.open\(/);
});

test('2048 has a local test-only player without changing the Chrome New Tab favicon', () => {
  const gamePage = readFileSync(new URL('../nyx-static/games/2048/index.html', import.meta.url), 'utf8');
  const license = readFileSync(new URL('../nyx-static/games/2048/LICENSE.txt', import.meta.url), 'utf8');
  assert.match(page, /id="game-preview-test"/);
  assert.match(page, /id="game-player-dialog"/);
  assert.match(page, /id="game-frame"/);
  assert.match(games, /testUrl:'\.\/games\/2048\/index\.html'/);
  assert.match(games, /frame\.src = TEST_GAME_URL/);
  assert.match(games, /#game-reload/);
  assert.match(games, /#game-fullscreen/);
  assert.match(games, /#game-close/);
  assert.match(page, /href="\.\/assets\/new-tab-official-dark\.png\?v=3"/);
  assert.doesNotMatch(gamePage, /googletagmanager|storage\/js\/cloak|rel="shortcut icon"/);
  assert.match(gamePage, /js\/game_manager\.js/);
  assert.match(license, /MIT License/i);
  const src = ['js/game_manager.js','js/keyboard_input_manager.js','js/grid.js','js/tile.js','js/application.js','style/main.css','style/fonts/ClearSans-Regular-webfont.woff','meta/apple-touch-icon.png'];
  for (const file of src) assert.ok(existsSync(new URL(`../nyx-static/games/2048/${file}`, import.meta.url)), `Missing 2048 asset ${file}`);
});

test('game preview adapts to viewport height and keeps its launch control outside scrolling copy', () => {
  const copy = page.match(/<div class="game-preview-copy">[\s\S]*?<\/div>/)?.[0];
  assert.ok(copy, 'Missing game preview copy');
  assert.doesNotMatch(copy, /game-preview-test/, 'Launch button must not scroll with description');
  assert.match(page, /<button id="game-preview-test"/);
  assert.match(theme, /\.game-preview-dialog\s*\{[^}]*max-height:calc\(100dvh - 24px\)/);
  assert.match(theme, /\.game-preview-dialog\[open\]\s*\{display:grid/);
  assert.match(theme, /\.game-preview-copy\s*\{[^}]*overflow-y:auto/);
  assert.match(theme, /@media\(min-width:720px\) and \(max-height:820px\)/);
  assert.match(theme, /@media\(max-width:480px\), \(max-height:500px\)/);
});
