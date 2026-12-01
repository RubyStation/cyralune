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
  assert.match(page, /src="\.\/games\.js(?:\?v=[^"]+)?"/);
  assert.match(theme, /\.games-grid \{display:grid/);
  assert.equal(restoreData({lastPage:'games'}).lastPage, 'games');
});

test('all game covers are bundled locally at their original resolution', () => {
  const ids = [...games.matchAll(/\{id:'([a-z0-9]+)', name:/g)].map(match => match[1]);
  assert.equal(ids.length, 21);
  for (const id of ids.filter(id => id !== '2048' && !["lunarpairs","circuitbloom","orbitshift","wordnebula","sumforge","cometcatch","chromatic","starsequence"].includes(id))) {
    const path = new URL(`../nyx-static/assets/games/${id}.png`, import.meta.url);
    assert.ok(existsSync(path), `Missing ${id} artwork`);
    const bytes = readFileSync(path);
    assert.equal(bytes.subarray(1,4).toString('ascii'), 'PNG');
    assert.ok(bytes.length > 1000, `Empty ${id} artwork`);
  }
  assert.doesNotMatch(games, /petezah:\/\/|\/f\/g\/|window\.open\(/);
});

test('2048 has a local game player without changing the Chrome New Tab favicon', () => {
  const gamePage = readFileSync(new URL('../nyx-static/games/2048/index.html', import.meta.url), 'utf8');
  const license = readFileSync(new URL('../nyx-static/games/2048/LICENSE.txt', import.meta.url), 'utf8');
  assert.match(page, /id="game-preview-test"/);
  assert.match(page, /id="game-player-dialog"/);
  assert.match(page, /id="game-frame"/);
  assert.match(games, /playUrl:'\.\/games\/2048\/index\.html'/);
  assert.match(games, /frame\.src = selectedGame\.playUrl/);
  assert.match(games, /#game-close/);
  assert.match(page, /id="game-preview-test"[^>]*>Play<\/button>/);
  assert.match(page, /href="\.\/assets\/new-tab-official-dark\.png\?v=3"/);
  assert.doesNotMatch(gamePage, /googletagmanager|storage\/js\/cloak|rel="shortcut icon"/);
  assert.match(gamePage, /js\/game_manager\.js/);
  assert.match(license, /MIT License/i);
  const src = ['js/game_manager.js','js/keyboard_input_manager.js','js/grid.js','js/tile.js','js/application.js','style/main.css','style/fonts/ClearSans-Regular-webfont.woff','meta/apple-touch-icon.png'];
  for (const file of src) assert.ok(existsSync(new URL(`../nyx-static/games/2048/${file}`, import.meta.url)), `Missing 2048 asset ${file}`);
});

test('Snow Rider is a standard playable game using the shared full-tab player', () => {
  const snowPage = readFileSync(new URL('../nyx-static/games/snowrider3d/index.html', import.meta.url), 'utf8');
  const boot = readFileSync(new URL('../nyx-static/games/snowrider3d/boot.js', import.meta.url), 'utf8');
  const snowBuild = '../nyx-static/games/snowrider3d/build/';
  for (const file of ['UnityLoader.js', 'config.json', 'code.unityweb', 'data.unityweb', 'framework.unityweb', 'LICENSE.md']) {
    assert.ok(existsSync(new URL(`${snowBuild}${file}`, import.meta.url)), `Missing bundled Snow Rider file ${file}`);
  }
  assert.match(boot, /loadScript\(`\$\{gameRoot\}UnityLoader\.js`\)/);
  assert.match(boot, /instantiate\('gameContainer', `\$\{gameRoot\}config\.json`/);
  assert.doesNotMatch(boot, /cdn\.jsdelivr\.net|https?:\/\//);
  assert.match(games, /id:'snowrider3d'[^\n]*playUrl:'\.\/games\/snowrider3d\/index\.html(?:\?v=[^']+)?'/);
  assert.doesNotMatch(games, /testMode:true|GAMEPLAY TEST|Test Snow Rider 3D/);
  assert.match(games, /\$\('#game-preview-test'\)\.textContent = 'Play'/);
  assert.match(page, /18 PLAYABLE GAMES/);
  assert.match(games, /window\.addEventListener\('message'/);
  assert.match(games, /event\.origin !== location\.origin \|\| event\.source !== frame\.contentWindow/);
  assert.match(snowPage, /id="gameContainer"/);
  assert.match(snowPage, /id="retry"/);
  const config = JSON.parse(readFileSync(new URL(`${snowBuild}config.json`, import.meta.url), 'utf8'));
  for (const property of ['dataUrl','wasmCodeUrl','wasmFrameworkUrl']) {
    assert.ok(existsSync(new URL(`${snowBuild}${config[property]}`, import.meta.url)), `Missing configured Unity resource ${property}`);
  }
  assert.match(boot, /const gameRoot = '\.\/build\/'/);
  assert.match(boot, /cryalune-game-status/);
  assert.match(boot, /getContext\('webgl2'\)/);
  assert.match(boot, /getContext\('webgl'\)/);
  assert.match(boot, /which are unavailable in this browser/);
  assert.doesNotMatch(snowPage, /googletagmanager|storage\/js\/cloak/);
});

test('Basket Random, Soccer Random, and Stickman Hook use bundled PeteZah game files', () => {
  const packages = {
    basketrandom: ['index.html', 'box2d.wasm', 'box2d.wasm.js', 'data.json', 'scripts/main.js', 'scripts/c3runtime.js', 'scripts/supportcheck.js'],
    soccerrandom: ['index.html', 'box2d.wasm', 'box2d.wasm.js', 'data.json', 'scripts/main.js', 'scripts/c3runtime.js', 'scripts/supportcheck.js'],
    stickmanhook: ['index.html', 'bundle.js', 'poki3.js']
  };
  for (const [id, files] of Object.entries(packages)) {
    assert.match(games, new RegExp(`id:'${id}'[^\\n]*playUrl:'\\.\\/games\\/${id}\\/index\\.html'`));
    const root = `../nyx-static/games/${id}/`;
    for (const file of files) {
      const path = new URL(root + file, import.meta.url);
      assert.ok(existsSync(path), `Missing ${id} game asset: ${file}`);
      assert.ok(readFileSync(path).length > 0, `Empty ${id} game asset: ${file}`);
    }
    const html = readFileSync(new URL(root + 'index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /sitelock\.js|\/js\/all\.js|cloudflareinsights\.com/);
    for (const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g)) {
      if (/^https?:\/\//.test(match[1])) continue;
      const assetUrl = new URL(match[1], new URL(root + 'index.html', import.meta.url));
      assert.ok(existsSync(assetUrl), `Missing ${id} referenced file: ${match[1]}`);
    }
  }
  assert.match(page, /18 PLAYABLE GAMES/);
});

test('Play fills the browser tab and exit returns to the same game preview', () => {
  assert.match(theme, /\.game-player-dialog\s*\{[^}]*position:fixed;inset:0/);
  assert.match(theme, /\.game-player-dialog\s*\{[^}]*width:100vw;height:100dvh/);
  assert.match(theme, /#game-frame\s*\{[^}]*width:100%;height:100%/);
  assert.match(theme, /\.game-exit-button\s*\{[^}]*position:absolute;z-index:10/);
  assert.match(page, /id="game-close"[^>]*aria-label="Exit game and return to Play"/);
  assert.match(games, /player\.showModal\(\)/);
  assert.match(games, /player\.addEventListener\('close',[\s\S]*modal\.showModal\(\)/);
  assert.doesNotMatch(games, /requestFullscreen\(/);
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


test('Eight original games use the shared local player', () => {
  const originalIds = ["lunarpairs","circuitbloom","orbitshift","wordnebula","sumforge","cometcatch","chromatic","starsequence"];
  const source = readFileSync(new URL('../nyx-static/games/originals/games.js', import.meta.url), 'utf8');
  for (const id of originalIds) {
    assert.ok(games.includes('index.html?game=' + id));
    assert.ok(source.includes(id + '(){'));
  }
  assert.ok(existsSync(new URL('../nyx-static/games/originals/index.html', import.meta.url)));
});
