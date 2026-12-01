'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../locations.js');
const WOTLK = 'lasthavens-wotlk-layout-v1';
const MOP = 'shadopan-mop-layout-v1';

test('profiles select historical families with readonly results', () => {
  assert.equal(catalog.forClient(WOTLK).length, 58);
  assert.equal(catalog.forClient(MOP).length, 57);
  assert.equal(catalog.forClient('wotlk'), catalog.forClient(WOTLK));
  assert.equal(catalog.forClient('mop'), catalog.forClient(MOP));
  assert.deepEqual(catalog.forClient('unknown'), []);
  assert.deepEqual(catalog.forClient(undefined), []);
  assert.ok(Object.isFrozen(catalog.forClient(MOP)));
  assert.throws(() => catalog.forClient(MOP).pop(), TypeError);
});

test('rebuilt cities and moved transport or portal locations never mix client families', () => {
  const old = new Map(catalog.forClient(WOTLK).map(item => [item.id, item]));
  const modern = new Map(catalog.forClient(MOP).map(item => [item.id, item]));
  assert.ok(old.has('orgrimmar') && !old.has('orgrimmar-mop'));
  assert.ok(modern.has('orgrimmar-mop') && !modern.has('orgrimmar'));
  for (const id of ['auberdine', 'durotar-zeppelin', 'theramore']) {
    assert.ok(old.has(id) && !modern.has(id));
  }
  for (const id of ['orgrimmar-borean-zeppelin', 'orgrimmar-gromgol-zeppelin',
    'orgrimmar-thunderbluff-zeppelin', 'orgrimmar-tirisfal-platform',
    'menethil-valgarde-dock', 'shattrath-stormwind', 'shattrath-orgrimmar']) {
    assert.ok(old.has(`${id}-wotlk`) && !old.has(id));
    assert.ok(modern.has(id) && !modern.has(`${id}-wotlk`));
    assert.notDeepEqual(['x', 'y', 'z'].map(key => old.get(`${id}-wotlk`)[key]),
      ['x', 'y', 'z'].map(key => modern.get(id)[key]));
  }
  assert.equal(old.get('orgrimmar-borean-zeppelin-wotlk').z, 51.746);
  assert.equal(modern.get('orgrimmar-borean-zeppelin').z, 133.191);
  assert.ok(!old.has('shrine-seven-stars') && modern.has('shrine-seven-stars'));
});

test('current map filter handles map zero and excludes points on other maps', () => {
  const eastern = catalog.filter(WOTLK, 0);
  assert.ok(eastern.length > 0);
  assert.ok(eastern.every(item => item.map === 0));
  assert.deepEqual(catalog.filter(WOTLK, '0'), eastern);
  assert.ok(Object.isFrozen(eastern));
  assert.ok(catalog.filter(MOP, 870).length === 2);
  assert.deepEqual(catalog.filter(WOTLK, 870), []);
  for (const invalid of [null, undefined, '', ' ', NaN, Infinity, -1, 0.5, false, true, {}, [], '0x0', '1e0']) {
    assert.deepEqual(catalog.filter(MOP, invalid), [], String(invalid));
  }
  assert.deepEqual(catalog.filter('unknown', 0), []);
  assert.deepEqual(catalog.filter(MOP, 2991), []);
});

test('search matches Russian, English, category, map and aliases within the current map', () => {
  assert.deepEqual(catalog.filter(WOTLK, 0, 'златоземье').map(item => item.id), ['goldshire']);
  assert.deepEqual(catalog.filter(WOTLK, 0, 'Goldshire').map(item => item.id), ['goldshire']);
  assert.ok(catalog.filter(WOTLK, 0, 'Eastern Kingdoms').length > 0);
  assert.ok(catalog.filter(WOTLK, 0, 'столицы').length > 0);
  assert.ok(catalog.filter(WOTLK, 1, 'Capitals').length > 0);
  assert.ok(catalog.filter(WOTLK, 1, 'TB').some(item => item.id === 'thunder-bluff'));
  assert.deepEqual(catalog.filter(MOP, 870, 'seven stars').map(item => item.id), ['shrine-seven-stars']);
  assert.deepEqual(catalog.filter(MOP, 0, 'seven stars'), []);
  assert.deepEqual(catalog.filter(MOP, 870, 'unmatched location'), []);
});
