'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = path.resolve(__dirname, '../locations.js');
const catalog = require(file);

test('location catalog has unique bounded points with WotLK maps and primary provenance', () => {
  assert.equal(catalog.schemaVersion, 1);
  assert.ok(catalog.locations.length >= 25 && catalog.locations.length <= 35);
  assert.deepEqual(catalog.maps.map(item => item.mapID), [0, 1, 530, 571]);
  const maps = new Map(catalog.maps.map(item => [item.mapID, item.name]));
  assert.equal(new Set(catalog.locations.map(item => item.id)).size, catalog.locations.length);
  for (const item of catalog.locations) {
    assert.match(item.id, /^[a-z0-9-]+$/);
    assert.ok(item.name && item.category && item.note);
    assert.equal(item.mapName, maps.get(item.map));
    assert.ok([item.x, item.y, item.z].every(Number.isFinite));
    assert.ok(Math.abs(item.x) <= 50000 && Math.abs(item.y) <= 50000 && Math.abs(item.z) <= 20000);
    assert.ok(Array.isArray(item.aliases));
    assert.ok(item.aliases.every(value => typeof value === 'string'));
    assert.match(item.sourceURL, /^https:\/\/github\.com\/azerothcore\/azerothcore-wotlk\/blob\/master\/data\/sql\/base\/db_world\/game_tele\.sql#L\d+$/);
    assert.ok(Number.isInteger(item.sourceEntryID) && item.sourceEntryID > 0);
    assert.equal(item.liveGameVerified, false);
  }
  const byID = new Map(catalog.locations.map(item => [item.id, item]));
  assert.deepEqual(['x', 'y', 'z', 'map'].map(key => byID.get('gm-island')[key]), [16226.2, 16257, 13.2022, 1]);
  assert.equal(byID.get('dalaran').map, 571);
  assert.equal(byID.get('exodar').map, 530);
  assert.equal(byID.get('silvermoon').map, 530);
  assert.equal(byID.get('dark-portal').map, 0);
  assert.ok(!catalog.locations.some(item => /zephras/i.test(item.id) || item.map === 2991));
});

test('catalog, entries and aliases cannot be changed by consumers', () => {
  assert.ok(Object.isFrozen(catalog));
  assert.ok(Object.isFrozen(catalog.locations));
  assert.ok(Object.isFrozen(catalog.maps));
  assert.throws(() => catalog.locations.push({}), TypeError);
  assert.throws(() => { catalog.locations[0].x = 0; }, TypeError);
  assert.throws(() => catalog.locations[0].aliases.push('changed'), TypeError);
  assert.throws(() => { catalog.maps[0].name = 'changed'; }, TypeError);
});

test('browser receives readonly data only on the game page and reinjection is idempotent', () => {
  const code = fs.readFileSync(file, 'utf8');
  const browser = vm.createContext({ URL, location: { href: 'https://lasthavens.com/play', origin: 'https://lasthavens.com', pathname: '/play' } });
  vm.runInContext(fs.readFileSync(path.join(path.dirname(file), 'sites.js'), 'utf8'), browser);
  vm.runInContext(code, browser);
  assert.equal(browser.HWoWLocations.locations.length, catalog.locations.length);
  assert.ok(Object.isFrozen(browser.HWoWLocations.locations[0]));
  const first = browser.HWoWLocations;
  vm.runInContext(code, browser);
  assert.equal(browser.HWoWLocations, first);
  const other = vm.createContext({ URL, location: { href: 'https://example.com/play', origin: 'https://example.com', pathname: '/play' } });
  vm.runInContext(fs.readFileSync(path.join(path.dirname(file), 'sites.js'), 'utf8'), other);
  vm.runInContext(code, other);
  assert.equal(other.HWoWLocations, undefined);
});
