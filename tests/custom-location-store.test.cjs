'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const model = require('../custom-locations.js');
const { create } = require('../custom-location-store.js');
const KEY = 'hwowLocations.lasthavens';
const OTHER_KEY = 'hwowLocations.shadopan';
const clone = value => structuredClone(value);
const tick = () => new Promise(resolve => setImmediate(resolve));
const destination = (index = 1, extra = {}) => model.createPoint({
  name: 'Point ' + index, map: 0, x: index, y: -index, z: 3, ...extra
}, 'custom-00000000-0000-4000-8000-' + index.toString(16).padStart(12, '0'));

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function storageFixture(initial = {}) {
  const values = clone(initial);
  const calls = [];
  const state = { values, calls, failSets: 0, failGets: 0, beforeSet: null };
  const local = {
    async get(key) {
      calls.push(['get', key]);
      if (state.failGets) { state.failGets--; throw new Error('fixture get failure'); }
      await tick();
      return Object.hasOwn(values, key) ? { [key]: clone(values[key]) } : {};
    },
    async set(input) {
      calls.push(['set', clone(input)]);
      await state.beforeSet?.(input);
      if (state.failSets) { state.failSets--; throw new Error('fixture set failure'); }
      Object.assign(values, clone(input));
    }
  };
  return { ...state, state, local };
}
function lockFixture() {
  const pending = new Map();
  const state = { active: 0, maximum: 0, calls: [] };
  return {
    state,
    request(name, options, operation) {
      state.calls.push({ name, options });
      const previous = pending.get(name) || Promise.resolve();
      const result = previous.catch(() => {}).then(async () => {
        state.active++; state.maximum = Math.max(state.maximum, state.active);
        try { return await operation(); } finally { state.active--; }
      });
      pending.set(name, result.catch(() => {}));
      return result;
    }
  };
}

// A model state and two independent storage operations are deliberately used rather
// than a cached Store snapshot, so these cases catch real lost-update regressions.
test('missing state loads an immutable empty catalog without writing a default', async () => {
  const storage = storageFixture();
  const store = create(storage.local, KEY, { locks: null });
  const result = await store.load();
  assert.deepEqual(result, model.empty);
  assert.ok(Object.isFrozen(result));
  assert.equal(storage.calls.filter(([method]) => method === 'set').length, 0);
  assert.equal(Object.hasOwn(storage.values, KEY), false);
});

test('the saved state becomes observable only after the write succeeds', async () => {
  const storage = storageFixture();
  const started = deferred(), finish = deferred();
  storage.state.beforeSet = async () => { started.resolve(); await finish.promise; };
  const store = create(storage.local, KEY, { locks: null });
  let published = false, loaded = false;
  const save = store.add(destination()).then(value => { published = true; return value; });
  await started.promise;
  const load = store.load().then(value => { loaded = true; return value; });
  await tick();
  assert.equal(published, false);
  assert.equal(loaded, false, 'same-store reads wait for the earlier write');
  assert.equal(Object.hasOwn(storage.values, KEY), false);
  finish.resolve();
  const saved = await save;
  assert.equal(saved.points.length, 1);
  assert.deepEqual(await load, saved);
  assert.deepEqual(storage.values[KEY], saved);
  assert.ok(Object.isFrozen(saved.points[0]));
});

test('a failed save publishes nothing and later queued work retries from stored data', async () => {
  const first = destination(1), failed = destination(2), third = destination(3);
  const initial = model.add(model.empty, first);
  const storage = storageFixture({ [KEY]: initial });
  storage.state.failSets = 1;
  const store = create(storage.local, KEY, { locks: null });
  const rejected = store.add(failed);
  const accepted = store.add(third);
  await assert.rejects(rejected, /set failure/);
  const result = await accepted;
  assert.deepEqual(result.points.map(point => point.id), [first.id, third.id]);
  assert.deepEqual(await store.load(), result);
  assert.deepEqual(storage.values[KEY], result);
});

test('failed reads and lock acquisition failures do not poison later work', async () => {
  const storage = storageFixture();
  storage.state.failGets = 1;
  let lockFailures = 1;
  const locks = { request(name, options, operation) {
    if (lockFailures > 0) { lockFailures--; return Promise.reject(new Error('fixture lock failure')); }
    return operation();
  } };
  const store = create(storage.local, KEY, { locks });
  await assert.rejects(store.add(destination(1)), /lock failure/);
  await assert.rejects(store.add(destination(2)), /get failure/);
  assert.equal(Object.hasOwn(storage.values, KEY), false);
  const accepted = await store.add(destination(3));
  assert.deepEqual(accepted.points.map(point => point.name), ['Point 3']);
});

test('two stores use an exclusive shared Web Lock and preserve concurrent additions', async () => {
  const storage = storageFixture(), locks = lockFixture();
  const first = create(storage.local, KEY, { locks });
  const second = create(storage.local, KEY, { locks });
  const [a, b] = await Promise.all([first.add(destination(1)), second.add(destination(2))]);
  assert.equal(a.points.length, 1);
  assert.equal(b.points.length, 2);
  assert.equal(locks.state.maximum, 1);
  assert.ok(locks.state.calls.every(call => call.name === 'hwow-catalog:' + KEY && call.options.mode === 'exclusive'));
  assert.deepEqual(storage.values[KEY].points.map(point => point.name), ['Point 1', 'Point 2']);
  assert.equal(storage.calls.filter(([method]) => method === 'get').length, 2, 'each mutation reads fresh state');
});

test('same-realm fallback serializes independent stores and recovers after a failed write', async () => {
  const storage = storageFixture();
  storage.state.failSets = 1;
  const first = create(storage.local, KEY, { locks: null });
  const second = create(storage.local, KEY, { locks: null });
  const rejected = first.add(destination(1));
  const accepted = second.add(destination(2));
  await assert.rejects(rejected, /set failure/);
  assert.deepEqual((await accepted).points.map(point => point.name), ['Point 2']);
  const results = await Promise.all([first.add(destination(3)), second.add(destination(4))]);
  assert.equal(results[1].points.length, 3);
  assert.deepEqual(storage.values[KEY].points.map(point => point.name), ['Point 2', 'Point 3', 'Point 4']);
});

test('every mutation incorporates fresh external changes instead of overwriting a loaded snapshot', async () => {
  const storage = storageFixture();
  const store = create(storage.local, KEY, { locks: null });
  await store.load();
  storage.values[KEY] = clone(model.remove(model.add(model.empty, destination(1)), 'stormwind'));
  const saved = await store.add(destination(2));
  assert.deepEqual(saved.points.map(point => point.name), ['Point 1', 'Point 2']);
  assert.deepEqual(saved.hiddenBuiltins, ['stormwind']);
});

test('delete returns the actual canonical point removed inside the transaction for undo', async () => {
  const stale = destination(1);
  const fresh = destination(1, { name: 'Changed in another tab', map: 571, x: 6000 });
  const storage = storageFixture({ [KEY]: model.add(model.empty, stale) });
  const store = create(storage.local, KEY, { locks: null });
  await store.load();
  storage.values[KEY] = clone(model.add(model.empty, fresh));
  const deletion = await store.remove(stale.id);
  assert.deepEqual(deletion.state.points, []);
  assert.deepEqual(deletion.removed, fresh);
  assert.ok(Object.isFrozen(deletion));
  assert.ok(Object.isFrozen(deletion.removed));
  assert.deepEqual(Object.keys(deletion.removed).sort(), ['id', 'map', 'name', 'x', 'y', 'z']);
  const restored = await store.restore(deletion.removed);
  assert.deepEqual(restored.points, [fresh]);
});

test('built-in deletion, undo and restoring defaults preserve personal locations', async () => {
  const custom = destination(1);
  const storage = storageFixture({ [KEY]: model.add(model.empty, custom) });
  const store = create(storage.local, KEY, { locks: null });
  const deleted = await store.remove('stormwind');
  assert.equal(deleted.removed, 'stormwind');
  assert.deepEqual(deleted.state.hiddenBuiltins, ['stormwind']);
  assert.deepEqual(deleted.state.points, [custom]);
  const repeated = await store.remove('stormwind');
  assert.equal(repeated.removed, null, 'an already-removed preset must not replace the last undo record');
  const undo = await store.restore(deleted.removed);
  assert.deepEqual(undo.hiddenBuiltins, []);
  await store.remove('stormwind');
  await store.remove('orgrimmar');
  const restored = await store.restoreBuiltins();
  assert.deepEqual(restored.hiddenBuiltins, []);
  assert.deepEqual(restored.points, [custom]);
});

test('undo never overwrites a point changed by another tab', async () => {
  const original = destination(1), changed = destination(1, { name: 'Newer value' });
  const storage = storageFixture({ [KEY]: model.add(model.empty, original) });
  const store = create(storage.local, KEY, { locks: null });
  const deleted = await store.remove(original.id);
  storage.values[KEY] = clone(model.add(model.empty, changed));
  await assert.rejects(store.restore(deleted.removed), /существует|изменена|перезапис/);
  assert.deepEqual(storage.values[KEY].points, [changed]);
});

test('invalid existing data is retained and prevents all writes', async () => {
  for (const corrupt of [null, [], {}, { schemaVersion: 99, points: [], hiddenBuiltins: [] },
    { schemaVersion: 1, points: [], hiddenBuiltins: ['unknown-preset'] }]) {
    const storage = storageFixture({ [KEY]: corrupt });
    const store = create(storage.local, KEY, { locks: null });
    await assert.rejects(store.load());
    await assert.rejects(store.add(destination()));
    await assert.rejects(store.remove('stormwind'));
    await assert.rejects(store.restoreBuiltins());
    assert.deepEqual(storage.values[KEY], corrupt);
    assert.equal(storage.calls.filter(([method]) => method === 'set').length, 0);
  }
});

test('validation rejects an invalid operation without changing the saved catalog', async () => {
  const original = model.add(model.empty, destination(1));
  const storage = storageFixture({ [KEY]: original });
  const store = create(storage.local, KEY, { locks: null });
  await assert.rejects(store.add({ ...destination(2), z: 20001 }));
  await assert.rejects(store.remove('missing-custom-id'));
  assert.deepEqual(storage.values[KEY], original);
  assert.equal(storage.calls.filter(([method]) => method === 'set').length, 0);
});

test('site keys remain independent and mutations never write unrelated preferences', async () => {
  const storage = storageFixture({ hwowLanguage: 'en', lastVerifiedPlayerGuid: '0x0000000000001234' });
  const first = create(storage.local, KEY, { locks: null });
  const second = create(storage.local, OTHER_KEY, { locks: null });
  await Promise.all([first.add(destination(1)), second.add(destination(2))]);
  assert.deepEqual((await first.load()).points.map(point => point.name), ['Point 1']);
  assert.deepEqual((await second.load()).points.map(point => point.name), ['Point 2']);
  assert.equal(storage.values.hwowLanguage, 'en');
  assert.equal(storage.values.lastVerifiedPlayerGuid, '0x0000000000001234');
  for (const [method, value] of storage.calls)
    if (method === 'set') assert.equal(Object.keys(value).length, 1);
});

test('invalid storage responses and accessor values are rejected without invocation', async () => {
  let getters = 0, sets = 0;
  const result = {};
  Object.defineProperty(result, KEY, { get() { getters++; return model.empty; } });
  const store = create({ async get() { return result; }, async set() { sets++; } }, KEY, { locks: null });
  await assert.rejects(store.load(), /недоступно/);
  await assert.rejects(store.add(destination()), /недоступно/);
  assert.equal(getters, 0);
  assert.equal(sets, 0);
  for (const value of [undefined, null, [], 'catalog']) {
    const malformed = create({ async get() { return value; }, async set() { sets++; } }, KEY, { locks: null });
    await assert.rejects(malformed.load(), /недоступно/);
  }
  assert.equal(sets, 0);
});

test('browser stores use the ambient navigator Web Locks manager by default', async () => {
  const code = fs.readFileSync(path.resolve(__dirname, '../custom-location-store.js'), 'utf8');
  const storage = storageFixture(), locks = lockFixture();
  const context = vm.createContext({ HWoWCustomLocations: model, navigator: { locks } });
  vm.runInContext(code, context);
  const store = context.HWoWCustomLocationStore.create(storage.local, KEY);
  const saved = await store.add(destination());
  assert.equal(saved.points.length, 1);
  assert.equal(locks.state.calls.length, 1);
  assert.equal(locks.state.calls[0].name, 'hwow-catalog:' + KEY);
  assert.equal(locks.state.calls[0].options.mode, 'exclusive');
});

test('constructor validation and browser installation are limited to supported catalog contexts', () => {
  for (const key of ['hwowLanguage', 'hwowLocations.other', '__proto__', '', null])
    assert.throws(() => create({ get() {}, set() {} }, key, { locks: null }), /не поддержан/);
  assert.throws(() => create({}, KEY, { locks: null }), /недоступно/);
  assert.throws(() => create({ get() {}, set() {} }, KEY, { locks: {} }), /Блокировка/);

  const code = fs.readFileSync(path.resolve(__dirname, '../custom-location-store.js'), 'utf8');
  const supported = vm.createContext({ HWoWCustomLocations: model, AddMeToYourAnticheatIfYouLoveHitler: { current: () => ({ id: 'lasthavens' }) }, location: {} });
  vm.runInContext(code, supported);
  const first = supported.HWoWCustomLocationStore;
  vm.runInContext(code, supported);
  assert.equal(supported.HWoWCustomLocationStore, first);
  assert.ok(Object.isFrozen(first));
  const other = vm.createContext({ HWoWCustomLocations: model, AddMeToYourAnticheatIfYouLoveHitler: { current: () => null }, location: {} });
  vm.runInContext(code, other);
  assert.equal(other.HWoWCustomLocationStore, undefined);
});
