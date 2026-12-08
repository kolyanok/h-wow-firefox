'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../locations.js');
const custom = require('../custom-locations.js');
const PROFILE = 'lasthavens-wotlk-layout-v1';
const MOP = 'shadopan-mop-layout-v1';
const id = n => `custom-12345678-1234-4234-8234-${n.toString(16).padStart(12, '0')}`;
const point = (n = 1, extra = {}) => custom.createPoint({ name: 'Моя точка', map: 0, x: 1, y: 2, z: 3, ...extra }, id(n));
const rawState = (extra = {}) => ({ schemaVersion: 1, points: [], hiddenBuiltins: [], ...extra });
const json = value => JSON.parse(JSON.stringify(value));

test('creates immutable canonical destinations and survives a JSON storage round trip', () => {
  const destination = point(1, { name: '  Дом <b>  ', x: 50000, y: -50000, z: -20000 });
  assert.deepEqual(destination, { id: id(1), name: 'Дом <b>', map: 0, x: 50000, y: -50000, z: -20000 });
  const state = custom.add(custom.empty, destination);
  const restored = custom.validateState(json(state));
  assert.deepEqual(restored, state);
  assert.ok(Object.isFrozen(restored));
  assert.ok(Object.isFrozen(restored.points));
  assert.ok(Object.isFrozen(restored.points[0]));
  assert.ok(Object.isFrozen(restored.hiddenBuiltins));
  assert.throws(() => restored.points.push(point(2)), TypeError);
  assert.throws(() => { restored.points[0].name = 'changed'; }, TypeError);
  assert.equal(custom.empty.points.length, 0);
  assert.ok(Object.isFrozen(custom));
  assert.equal(custom.normalize, custom.validateState);
});

test('strict validation rejects malformed storage without mutating its contents', () => {
  const validPoint = json(point());
  const cases = [null, undefined, [], 'data', {}, rawState({ schemaVersion: 2 }),
    { ...rawState(), extra: 1 }, rawState({ points: {} }), rawState({ hiddenBuiltins: {} }),
    rawState({ points: [null] }), rawState({ points: [{ ...validPoint, extra: 1 }] }),
    rawState({ points: [{ ...validPoint, id: 'stormwind' }] }),
    rawState({ points: [{ ...validPoint, id: 'custom-a' }] }),
    rawState({ points: [validPoint, { ...validPoint }] }),
    rawState({ hiddenBuiltins: ['does-not-exist'] }), rawState({ hiddenBuiltins: ['stormwind', 'stormwind'] }),
    rawState({ hiddenBuiltins: [id(1)] }), rawState({ hiddenBuiltins: [1] })];
  for (const value of cases) {
    const before = value === undefined ? undefined : JSON.stringify(value);
    assert.throws(() => custom.validateState(value), undefined, String(before));
    assert.equal(value === undefined ? undefined : JSON.stringify(value), before);
  }
});

test('names, maps and coordinate ranges match current-map teleport limits', () => {
  for (const name of ['', ' ', 'a'.repeat(81), 'a\nb', '\nName', 'Name\t', 'a\u0000b', 'a\u007fb', 'a\u0085b', 'a\u2028b', 12, null])
    assert.throws(() => point(1, { name }), undefined, JSON.stringify(name));
  for (const map of [null, undefined, NaN, Infinity, -1, 1.5, '0', false, 65536])
    assert.throws(() => point(1, { map }), undefined, String(map));
  for (const [axis, value] of [['x', 50000.001], ['y', -50000.001], ['z', 20000.001], ['z', -20000.001],
    ['x', NaN], ['y', Infinity], ['z', '3'], ['x', null]])
    assert.throws(() => point(1, { [axis]: value }), undefined, axis + '=' + value);
  assert.equal(point(1, { map: 65535 }).map, 65535);
  assert.equal(point(1, { name: '🧭 Portal / Портал' }).name, '🧭 Portal / Портал');
});

test('accessor properties are rejected without invoking page or stored getters', () => {
  let calls = 0;
  const state = rawState();
  Object.defineProperty(state, 'points', { enumerable: true, get() { calls++; return []; } });
  assert.throws(() => custom.validateState(state));
  const destination = json(point());
  Object.defineProperty(destination, 'name', { enumerable: true, get() { calls++; return 'name'; } });
  assert.throws(() => custom.validateState(rawState({ points: [destination] })));
  const points = [point()];
  Object.defineProperty(points, '0', { enumerable: true, get() { calls++; return point(); } });
  assert.throws(() => custom.validateState(rawState({ points })));
  const malformed = rawState();
  Object.defineProperty(malformed, Symbol.toStringTag, { get() { calls++; return 'Object'; } });
  assert.throws(() => custom.validateState(malformed));
  assert.equal(calls, 0);
});

test('accepts plain JSON objects from other realms and rejects unexpected prototypes and array properties', () => {
  const foreign = vm.runInNewContext(`(${JSON.stringify(rawState({ points: [point()] }))})`);
  assert.deepEqual(custom.validateState(foreign), rawState({ points: [point()] }));
  const nullRecord = Object.assign(Object.create(null), rawState());
  assert.deepEqual(custom.validateState(nullRecord), custom.empty);
  class StoredState { constructor() { Object.assign(this, rawState()); } }
  assert.throws(() => custom.validateState(new StoredState()));
  assert.throws(() => custom.validateState(Object.assign(Object.create({ schemaVersion: 1 }), { points: [], hiddenBuiltins: [] })));
  const points = [point()]; points.extra = 'not schema';
  assert.throws(() => custom.validateState(rawState({ points })));
  const sparse = new Array(1);
  assert.throws(() => custom.validateState(rawState({ points: sparse })));
});

test('enforces both point count and UTF-8 byte limits before storage writes', () => {
  const points = Array.from({ length: 200 }, (_, index) => point(index));
  assert.equal(custom.validateState(rawState({ points })).points.length, 200);
  assert.throws(() => custom.add(rawState({ points }), point(201)), /200/);
  assert.throws(() => custom.validateState(rawState({ points: [...points, point(201)] })));
  const large = points.map(item => ({ ...item, name: '界'.repeat(80) }));
  assert.ok(Buffer.byteLength(JSON.stringify(rawState({ points: large })), 'utf8') > custom.limits.maxBytes);
  assert.throws(() => custom.validateState(rawState({ points: large })), /размер/);
  const current = custom.add(custom.empty, point(1));
  assert.throws(() => custom.add(current, point(1)), /идентификатор/);
  assert.equal(current.points.length, 1);
});

test('custom deletion and reversible built-in deletion preserve other saved records', () => {
  let state = custom.add(custom.add(custom.empty, point(1)), point(2, { name: 'Second', map: 1 }));
  const before = json(state);
  state = custom.remove(state, 'stormwind');
  assert.deepEqual(state.hiddenBuiltins, ['stormwind']);
  assert.equal(state.points.length, 2);
  assert.ok(!custom.filter(state, PROFILE, 0).some(item => item.id === 'stormwind'));
  assert.ok(catalog.filter(PROFILE, 0).some(item => item.id === 'stormwind'), 'bundled catalog remains untouched');
  assert.deepEqual(custom.remove(state, 'stormwind'), state);
  state = custom.remove(state, id(1));
  assert.deepEqual(state.points.map(item => item.id), [id(2)]);
  const restored = custom.restoreBuiltins(state);
  assert.deepEqual(restored.hiddenBuiltins, []);
  assert.deepEqual(restored.points, state.points);
  assert.ok(custom.filter(restored, PROFILE, 0).some(item => item.id === 'stormwind'));
  assert.deepEqual(before.points.map(item => item.id), [id(1), id(2)]);
  assert.throws(() => custom.remove(restored, 'unknown'), /не найдена/);
  assert.equal(restored.points.length, 1);
});

test('undo restores only the last deleted item and refuses to overwrite concurrent custom data', () => {
  const original = point(1, { name: 'First' });
  let state = custom.add(custom.empty, original);
  state = custom.remove(custom.remove(state, 'stormwind'), 'ironforge');
  state = custom.remove(state, original.id);
  const hidden = [...state.hiddenBuiltins];
  state = custom.restore(state, original);
  assert.deepEqual(state.points, [original]);
  assert.deepEqual(state.hiddenBuiltins, hidden);
  assert.deepEqual(custom.restore(state, original), state, 'duplicate undo is idempotent');
  state = custom.restore(state, 'stormwind');
  assert.deepEqual(state.hiddenBuiltins, ['ironforge']);
  assert.deepEqual(custom.restore(state, 'stormwind'), state);
  assert.throws(() => custom.restore(state, { ...original, name: 'Conflicting' }), /идентификатор/);
  assert.throws(() => custom.restore(state, 'unknown'), /не найдена/);
  assert.deepEqual(state.points, [original]);
});

test('map and family filters keep user points separate from inappropriate built-ins and support bilingual search', () => {
  let state = custom.add(custom.empty, point(1, { name: 'Мой дом Home' }));
  state = custom.add(state, point(2, { name: 'Northrend custom', map: 571 }));
  const eastern = custom.filter(state, PROFILE, 0);
  assert.equal(eastern[0].id, id(1));
  assert.ok(eastern.every(item => item.map === 0));
  assert.ok(eastern[0].custom);
  assert.equal(eastern[0].name, eastern[0].nameEn);
  assert.equal(eastern[0].mapNameEn, 'Eastern Kingdoms');
  assert.equal(custom.filter(state, PROFILE, 0, 'мой HOME')[0].id, id(1));
  assert.ok(custom.filter(state, PROFILE, 0, 'My locations').every(item => item.custom));
  assert.ok(custom.filter(state, PROFILE, 1).some(item => item.id === 'orgrimmar'));
  assert.ok(!custom.filter(state, MOP, 1).some(item => item.id === 'orgrimmar'));
  assert.ok(custom.filter(state, MOP, 1).some(item => item.id === 'orgrimmar-mop'));
  assert.deepEqual(custom.filter(state, PROFILE, 870), []);
  for (const invalid of [null, undefined, NaN, Infinity, '', ' ', -1, 0.5, '0x0', false, {}, []])
    assert.deepEqual(custom.filter(state, PROFILE, invalid), [], String(invalid));
  assert.deepEqual(custom.filter(state, 'unknown', 0), []);
  assert.ok(Object.isFrozen(eastern));
  assert.ok(Object.isFrozen(eastern[0]));
});

test('custom points on maps without bundled presets remain usable and carry plain display metadata', () => {
  const state = custom.add(custom.empty, point(1, { name: '<script>text</script>', map: 9999 }));
  const entries = custom.filter(state, PROFILE, '9999');
  assert.equal(entries.length, 1);
  assert.equal(entries[0].name, '<script>text</script>');
  assert.equal(entries[0].mapName, 'Карта 9999');
  assert.equal(entries[0].mapNameEn, 'Map 9999');
  assert.equal(entries[0].noteEn, 'Custom location.');
});

test('browser installation is route-checked, readonly and idempotent', () => {
  const source = fs.readFileSync(path.join(__dirname, '../custom-locations.js'), 'utf8');
  const world = vm.createContext({ location: {}, AddMeToYourAnticheatIfYouLoveHitler: { current: () => ({ id: 'lasthavens' }) }, HWoWLocations: catalog });
  vm.runInContext(source, world);
  const first = world.HWoWCustomLocations;
  assert.ok(first);
  vm.runInContext(source, world);
  assert.equal(world.HWoWCustomLocations, first);
  assert.equal(Object.getOwnPropertyDescriptor(world, 'HWoWCustomLocations').writable, false);
  const other = vm.createContext({ location: {}, AddMeToYourAnticheatIfYouLoveHitler: { current: () => null }, HWoWLocations: catalog });
  vm.runInContext(source, other);
  assert.equal(other.HWoWCustomLocations, undefined);
});
