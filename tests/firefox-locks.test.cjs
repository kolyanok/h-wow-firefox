'use strict';

// Firefox content scripts run in a different compartment from Web Locks' WebIDL
// callback conversion. Native Firefox requires a page-exported callback as well
// as a page-owned lifetime Promise; changing the return value alone is insufficient.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const model = require('../custom-locations.js');
const source = fs.readFileSync(path.resolve(__dirname, '../custom-location-store.js'), 'utf8');
const KEY = 'hwowLocations.lasthavens';
const tick = () => new Promise(resolve => setImmediate(resolve));

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function point(index) {
  return model.createPoint({ name: 'Firefox point ' + index, map: 0, x: index, y: -index, z: 3 },
    'custom-00000000-0000-4000-8000-' + String(index).padStart(12, '0'));
}

function firefoxBoundary() {
  const pagePromises = new WeakSet();
  const pageCallbacks = new WeakSet();
  const queued = new Map();
  const state = { requests: [], active: 0, maximum: 0, released: 0, payloads: [],
    foreignThenReads: 0, unexportedCallbacks: 0, exports: [], rejectNext: null, rejectExportNext: null };
  class PagePromise extends Promise {
    constructor(executor) { super(executor); pagePromises.add(this); }
  }
  const window = { Promise: PagePromise };
  function exportFunction(callback, target) {
    assert.equal(arguments.length, 2, 'export no global name or additional access options');
    assert.equal(target, window, 'the callback must be exported into the exact page window');
    assert.equal(typeof callback, 'function');
    if (state.rejectExportNext) {
      const error = state.rejectExportNext; state.rejectExportNext = null;
      throw error;
    }
    const exported = function (...args) { return Reflect.apply(callback, this, args); };
    pageCallbacks.add(exported);
    state.exports.push({ callback, target, exported });
    return exported;
  }
  const locks = {
    request(name, options, callback) {
      state.requests.push({ name, options });
      if (state.rejectNext) {
        const error = state.rejectNext; state.rejectNext = null;
        return Promise.reject(error);
      }
      const previous = queued.get(name) || Promise.resolve();
      const requested = previous.catch(() => {}).then(async () => {
        state.active++; state.maximum = Math.max(state.maximum, state.active);
        try {
          const returned = callback({ name, mode: options.mode });
          // Firefox's native callback conversion creates an inaccessible Promise
          // even for primitive or page-Promise return values when the callback
          // itself is still owned by the content-script compartment.
          if (!pageCallbacks.has(callback)) {
            state.unexportedCallbacks++;
            throw new Error('Permission denied to access property "then"');
          }
          if (returned != null && (typeof returned === 'object' || typeof returned === 'function') && !pagePromises.has(returned)) {
            state.foreignThenReads++;
            throw new Error('Permission denied to access property "then"');
          }
          const payload = await returned;
          state.payloads.push(payload);
          return payload;
        } finally { state.active--; state.released++; }
      });
      queued.set(name, requested.then(() => {}, () => {}));
      return requested;
    }
  };
  return { PagePromise, locks, state, window, exportFunction };
}

function loadStores(boundary, storage) {
  const context = vm.createContext({ HWoWCustomLocations: model,
    navigator: { locks: boundary.locks }, window: boundary.window, exportFunction: boundary.exportFunction });
  vm.runInContext(source, context, { filename: 'custom-location-store.js' });
  return {
    context,
    create: () => context.HWoWCustomLocationStore.create(storage, KEY)
  };
}

function storageFixture(initial = {}) {
  const values = structuredClone(initial);
  const state = { gets: 0, sets: 0, failGet: null, failSet: null, beforeGet: null, beforeSet: null };
  const storage = {
    async get(key) {
      state.gets++;
      await state.beforeGet?.(key);
      if (state.failGet) { const error = state.failGet; state.failGet = null; throw error; }
      return Object.hasOwn(values, key) ? { [key]: structuredClone(values[key]) } : {};
    },
    async set(update) {
      state.sets++;
      await state.beforeSet?.(update);
      if (state.failSet) { const error = state.failSet; state.failSet = null; throw error; }
      Object.assign(values, structuredClone(update));
    }
  };
  return { storage, state, values };
}

test('the Firefox boundary denies every unexported callback, including a primitive or page-owned Promise return', async () => {
  const boundary = firefoxBoundary();
  const isolated = vm.createContext({});
  const foreign = vm.runInContext('Promise.resolve(undefined)', isolated);
  for (const callback of [() => 1, () => undefined,
    () => new boundary.PagePromise(resolve => resolve()), () => foreign]) {
    await assert.rejects(boundary.locks.request('fixture', { mode: 'exclusive' }, callback),
      /Permission denied to access property "then"/);
  }
  assert.equal(boundary.state.unexportedCallbacks, 4);
  assert.equal(boundary.state.active, 0);

  // Exported primitive returns are valid, but settle immediately. The storage
  // regression below proves production keeps a pending lifetime signal instead.
  const exported = boundary.exportFunction(() => 1, boundary.window);
  assert.equal(await boundary.locks.request('primitive-return', { mode: 'exclusive' }, exported), 1);
  assert.deepEqual(boundary.state.payloads, [1]);
});

test('exportFunction delegates with the same receiver and arguments without installing page globals', () => {
  const boundary = firefoxBoundary();
  const receiver = {};
  const argument = {};
  const callback = boundary.exportFunction(function (...args) {
    assert.equal(this, receiver);
    assert.deepEqual(args, [argument, 42]);
    return argument;
  }, boundary.window);
  assert.equal(callback.call(receiver, argument, 42), argument);
  assert.deepEqual(Reflect.ownKeys(boundary.window), ['Promise']);
});

test('a page-owned return Promise without exportFunction still reproduces the native catalog-load failure', async () => {
  const boundary = firefoxBoundary(), fixture = storageFixture();
  const stores = loadStores(boundary, fixture.storage);
  delete stores.context.exportFunction;
  await assert.rejects(stores.create().load(), /Permission denied to access property "then"/);
  assert.equal(boundary.state.unexportedCallbacks, 1);
  assert.deepEqual(boundary.state.exports, []);
});

test('Firefox catalog load hands WebIDL a page-owned empty promise while returning the local catalog', async () => {
  const boundary = firefoxBoundary(), fixture = storageFixture();
  const store = loadStores(boundary, fixture.storage).create();
  const loaded = await store.load();
  assert.equal(loaded, model.empty);
  assert.equal(boundary.state.foreignThenReads, 0);
  assert.deepEqual(boundary.state.payloads, [undefined]);
  assert.equal(boundary.state.active, 0);
  assert.equal(fixture.state.sets, 0);
  assert.equal(boundary.state.exports.length, 1);
  assert.equal(boundary.state.unexportedCallbacks, 0);
  assert.deepEqual(Reflect.ownKeys(boundary.window), ['Promise']);
});

test('a Firefox Web Lock remains held for the complete read/write transaction across stores', { timeout: 2000 }, async () => {
  const boundary = firefoxBoundary(), fixture = storageFixture();
  const started = deferred(), finish = deferred();
  fixture.state.beforeSet = async () => { started.resolve(); await finish.promise; };
  const stores = loadStores(boundary, fixture.storage);
  const first = stores.create(), second = stores.create();
  const saved = first.add(point(1));
  await started.promise;
  let secondLoaded = false;
  const loaded = second.load().then(value => { secondLoaded = true; return value; });
  await tick();
  assert.equal(boundary.state.active, 1);
  assert.equal(boundary.state.released, 0, 'the callback must not return/release before storage settles');
  assert.equal(fixture.state.gets, 1, 'a second store must not read the catalog during a pending write');
  assert.equal(secondLoaded, false);
  assert.equal(Object.hasOwn(fixture.values, KEY), false);
  finish.resolve();
  const result = await saved;
  assert.equal((await loaded).points[0].id, point(1).id);
  assert.deepEqual(result, fixture.values[KEY]);
  assert.equal(boundary.state.maximum, 1);
  assert.equal(boundary.state.active, 0);
  assert.equal(boundary.state.released, 2);
  assert.deepEqual(boundary.state.payloads, [undefined, undefined]);
});

test('independent Firefox stores preserve concurrent additions without crossing catalog data through the page promise', async () => {
  const boundary = firefoxBoundary(), fixture = storageFixture();
  const stores = loadStores(boundary, fixture.storage);
  await Promise.all([stores.create().add(point(1)), stores.create().add(point(2))]);
  assert.deepEqual(fixture.values[KEY].points.map(value => value.id), [point(1).id, point(2).id]);
  assert.equal(boundary.state.maximum, 1);
  assert.equal(boundary.state.foreignThenReads, 0);
  assert.ok(boundary.state.requests.every(request => request.name === 'hwow-catalog:' + KEY && request.options.mode === 'exclusive'));
  assert.deepEqual(boundary.state.payloads, [undefined, undefined]);
});

for (const failure of ['failGet', 'failSet']) {
  test(`Firefox ${failure} is rethrown locally after lock release and does not poison later work`, async () => {
    const boundary = firefoxBoundary(), fixture = storageFixture();
    const error = new Error('Fixture isolated storage failure');
    fixture.state[failure] = error;
    const store = loadStores(boundary, fixture.storage).create();
    await assert.rejects(store.add(point(1)), thrown => thrown === error);
    assert.equal(boundary.state.active, 0);
    assert.equal(boundary.state.foreignThenReads, 0);
    assert.deepEqual(boundary.state.payloads, [undefined], 'the page-owned promise resolves empty even when local work failed');
    assert.equal(Object.hasOwn(fixture.values, KEY), false);
    const saved = await store.add(point(2));
    assert.deepEqual(saved.points.map(value => value.id), [point(2).id]);
    assert.equal(boundary.state.active, 0);
    assert.deepEqual(boundary.state.payloads, [undefined, undefined]);
  });
}

test('Firefox lock acquisition failure never starts storage and a later retry succeeds', async () => {
  const boundary = firefoxBoundary(), fixture = storageFixture();
  const error = new Error('Fixture lock acquisition denied');
  boundary.state.rejectNext = error;
  const store = loadStores(boundary, fixture.storage).create();
  await assert.rejects(store.add(point(1)), thrown => thrown === error);
  assert.equal(fixture.state.gets, 0);
  assert.equal(fixture.state.sets, 0);
  assert.equal(boundary.state.released, 0);
  assert.equal(boundary.state.active, 0);
  const result = await store.add(point(2));
  assert.deepEqual(result.points.map(value => value.id), [point(2).id]);
  assert.equal(boundary.state.active, 0);
});


test('Firefox callback-export failure starts no storage and does not poison retry', async () => {
  const boundary = firefoxBoundary(), fixture = storageFixture();
  const error = new Error('Fixture callback export denied');
  boundary.state.rejectExportNext = error;
  const store = loadStores(boundary, fixture.storage).create();
  await assert.rejects(store.add(point(1)), thrown => thrown === error);
  assert.equal(fixture.state.gets, 0);
  assert.equal(fixture.state.sets, 0);
  assert.equal(boundary.state.requests.length, 0);
  const saved = await store.add(point(2));
  assert.deepEqual(saved.points.map(value => value.id), [point(2).id]);
  assert.equal(boundary.state.active, 0);
  assert.deepEqual(boundary.state.payloads, [undefined]);
  assert.deepEqual(Reflect.ownKeys(boundary.window), ['Promise']);
});
