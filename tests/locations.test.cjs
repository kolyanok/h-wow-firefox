'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = path.resolve(__dirname, '../locations.js');
const catalog = require(file);

test('catalog has bilingual historical points, client families and primary provenance', () => {
  assert.equal(catalog.schemaVersion, 1);
  assert.equal(catalog.locations.length, 68);
  assert.deepEqual(catalog.maps.map(item => item.mapID), [0, 1, 530, 571, 870]);
  const maps = new Map(catalog.maps.map(item => [item.mapID, item]));
  assert.equal(new Set(catalog.locations.map(item => item.id)).size, catalog.locations.length);
  for (const item of catalog.locations) {
    assert.match(item.id, /^[a-z0-9-]+$/);
    for (const key of ['name', 'nameEn', 'category', 'categoryEn', 'note', 'noteEn']) {
      assert.equal(typeof item[key], 'string', `${item.id}.${key}`);
      assert.ok(item[key].trim(), `${item.id}.${key}`);
    }
    assert.doesNotMatch([item.nameEn, item.categoryEn, item.mapNameEn, item.noteEn].join(' '), /[А-Яа-яЁё]/);
    assert.equal(item.mapName, maps.get(item.map).name);
    assert.equal(item.mapNameEn, maps.get(item.map).nameEn);
    assert.ok([item.x, item.y, item.z].every(Number.isFinite));
    assert.ok(Math.abs(item.x) <= 50000 && Math.abs(item.y) <= 50000 && Math.abs(item.z) <= 20000);
    assert.ok(Array.isArray(item.aliases));
    assert.ok(item.aliases.every(value => typeof value === 'string'));
    assert.match(item.sourceURL, /^https:\/\/github\.com\/(azerothcore\/azerothcore-wotlk|alexkulya\/pandaria_5\.4\.8|ProjectSkyfire\/SkyFire_548)\/blob\//);
    assert.ok(Number.isInteger(item.sourceEntryID) && item.sourceEntryID > 0);
    assert.ok(item.clientFamilies.length > 0 && item.clientFamilies.every(family => ['wotlk', 'mop'].includes(family)));
    assert.equal(item.liveGameVerified, false);
  }
  const byID = new Map(catalog.locations.map(item => [item.id, item]));
  assert.deepEqual(['x', 'y', 'z', 'map'].map(key => byID.get('gm-island')[key]), [16226.2, 16257, 13.2022, 1]);
  assert.equal(byID.get('dalaran').map, 571);
  assert.equal(byID.get('exodar').map, 530);
  assert.equal(byID.get('silvermoon').map, 530);
  assert.equal(byID.get('dark-portal').map, 0);
  assert.equal(byID.get('shrine-seven-stars').map, 870);
  assert.equal(byID.get('shrine-two-moons').map, 870);
  assert.ok(!catalog.locations.some(item => /zephras|midnight/i.test(item.id) || ![0, 1, 530, 571, 870].includes(item.map)));
});

test('source audit includes historical duplicates and excludes unsupported later locations', () => {
  const represented = new Set(catalog.locations.flatMap(item => item.catalogSourceIDs));
  assert.equal(represented.size, 70);
  assert.equal(catalog.excludedSourceIDs.length, 29);
  assert.equal(represented.size + catalog.excludedSourceIDs.length, 99);
  for (const id of catalog.excludedSourceIDs) assert.ok(!represented.has(id));
  for (const id of ['midnight-silvermoon-city', 'midnight-eversong-woods', 'midnight-zulaman', 'midnight-caverns-stormwind', 'midnight-jade-forest-stormwind']) {
    assert.ok(catalog.excludedSourceIDs.includes(id));
  }
});

test('catalog, entries and aliases cannot be changed by consumers', () => {
  assert.ok(Object.isFrozen(catalog));
  assert.ok(Object.isFrozen(catalog.locations));
  assert.ok(Object.isFrozen(catalog.maps));
  assert.throws(() => catalog.locations.push({}), TypeError);
  assert.throws(() => { catalog.locations[0].x = 0; }, TypeError);
  assert.throws(() => catalog.locations[0].aliases.push('changed'), TypeError);
  assert.throws(() => catalog.locations[0].clientFamilies.push('changed'), TypeError);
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
