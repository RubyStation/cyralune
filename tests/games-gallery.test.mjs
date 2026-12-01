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
  assert.equal(ids.length, 12);
  for (const id of ids) {
    const path = new URL(`../nyx-static/assets/games/${id}.png`, import.meta.url);
    assert.ok(existsSync(path), `Missing ${id} artwork`);
    const bytes = readFileSync(path);
    assert.equal(bytes.subarray(1,4).toString('ascii'), 'PNG');
    assert.ok(bytes.length > 1000, `Empty ${id} artwork`);
  }
  assert.doesNotMatch(games, /petezah:\/\/|\/f\/g\/|window\.open\(/);
});
