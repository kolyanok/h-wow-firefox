'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../background.js'), 'utf8');
const SHADO = 'https://play.shadopan.com/';
const TOKEN = '11111111-1111-4111-8111-111111111111';
const OTHER_TOKEN = '22222222-2222-4222-8222-222222222222';

function fixture(mainWorld, { url = SHADO, exportFailure = null, wrappedExport = false } = {}) {
  const page = {};
  const window = mainWorld ? page : { wrappedJSObject: page };
  const state = { originalCalls: [], exports: [], storageCalls: [] };
  const savedReports = '[{"tag":"previous-report","p_":true}]';
  const savedValues = new Map([['nfq', savedReports], ['other-setting', 'keep']]);
  const localStorage = {
    getItem(key) { state.storageCalls.push(['getItem', key]); return savedValues.get(key) ?? null; },
    setItem(key, value) { state.storageCalls.push(['setItem', key]); savedValues.set(key, String(value)); },
    removeItem(key) { state.storageCalls.push(['removeItem', key]); savedValues.delete(key); },
    clear() { state.storageCalls.push(['clear']); savedValues.clear(); }
  };
  page.localStorage = localStorage;
  const original = function (...args) { state.originalCalls.push(args); return 'original report'; };
  const pageFunctions = new WeakMap();
  const targetModule = { untouched: Object.freeze({ marker: true }) };
  // A waived Firefox namespace stores/reports the page-side function identity,
  // even when its caller hands defineProperty an exported Xray wrapper.
  const module = wrappedExport ? new Proxy(targetModule, {
    defineProperty(target, key, descriptor) {
      const pageFunction = Object.hasOwn(descriptor, 'value') && pageFunctions.get(descriptor.value);
      return Reflect.defineProperty(target, key, pageFunction ? { ...descriptor, value: pageFunction } : descriptor);
    }
  }) : targetModule;
  Object.defineProperty(module, 'nfTakeCheatAlert', { value: original, writable: true, enumerable: true, configurable: true });
  page.Module = module;
  page.untouched = Object.freeze({ pageMarker: true });
  const context = vm.createContext({ URL, location: new URL(url), window, localStorage,
    exportFunction(callback, target) {
      assert.equal(arguments.length, 2, 'do not export a global name or widen access with options');
      assert.equal(target, page, 'Firefox exports into the exact wrapped page window');
      if (exportFailure) throw exportFailure;
      const pageFunction = function (...args) { return Reflect.apply(callback, this, args); };
      const exported = wrappedExport ? function (...args) { return Reflect.apply(pageFunction, this, args); } : pageFunction;
      if (wrappedExport) {
        Object.defineProperty(exported, 'wrappedJSObject', { value: pageFunction });
        pageFunctions.set(exported, pageFunction);
      }
      state.exports.push({ callback, target, exported, pageFunction });
      return exported;
    },
    browser: { runtime: { getManifest: () => ({ background: { scripts: [] } }) },
      action: { onClicked: { addListener() {} } } }
  });
  vm.runInContext(source, context, { filename: 'background.js' });
  assert.equal(typeof context.neutralizeShadoPanGuard, 'function');
  const originalDescriptor = Object.getOwnPropertyDescriptor(module, 'nfTakeCheatAlert');
  return { context, window, page, module, original, originalDescriptor, state, savedValues, savedReports,
    patch: (token = TOKEN) => context.neutralizeShadoPanGuard(mainWorld, token) };
}

function assertUnchanged(fixture, previous = fixture.originalDescriptor) {
  assert.deepEqual(Object.getOwnPropertyDescriptor(fixture.module, 'nfTakeCheatAlert'), previous);
  assert.deepEqual(fixture.state.originalCalls, []);
}

function installReportingPipeline(fixture) {
  const state = { calls: [], overlays: [], trapTouches: 0 };
  const memory = new WebAssembly.Memory({ initial: 1 });
  fixture.module.wasmMemory = memory;
  function setMemTraps() {
    state.calls.push('setMemTraps');
    Object.defineProperty(fixture.module, 'wasmMemory', {
      configurable: true, get() { state.trapTouches++; return memory; }
    });
  }
  function cheatScan(tag) { state.calls.push('cheatScan:' + tag); return true; }
  function cheatTake(code) {
    state.calls.push('cheatTake:' + code);
    state.overlays.push({ name: 'fixture-anti-hwow-overlay', code });
  }
  fixture.module.nfTakeCheatAlert = function (tag) {
    setMemTraps();
    if (cheatScan(tag)) cheatTake(96);
    return 'fixture alert';
  };
  return { state, memory };
}

for (const mainWorld of [true, false]) {
  const world = mainWorld ? 'Chrome MAIN' : 'Firefox wrapped';
  test(`${world}: the exported guard becomes an empty no-op without calling the original or queued tags`, () => {
    const f = fixture(mainWorld);
    const pageKeys = Reflect.ownKeys(f.page);
    const moduleKeys = Reflect.ownKeys(f.module);
    const globals = Reflect.ownKeys(f.context);
    const pagePrototype = Object.getPrototypeOf(f.page);
    const modulePrototype = Object.getPrototypeOf(f.module);
    const untouched = f.module.untouched;
    const queued = ['speed', 'flight', 'teleport', 'already-queued-tag'].map(tag => () => f.module.nfTakeCheatAlert(tag));
    assert.equal(f.patch().status, 'patched');
    assert.notEqual(f.module.nfTakeCheatAlert, f.original);
    assert.equal(f.module.nfTakeCheatAlert(), '');
    assert.equal(f.module.nfTakeCheatAlert('new-tag', 123, {}), '');
    assert.deepEqual(queued.map(callback => callback()), ['', '', '', '']);
    assert.deepEqual(f.state.originalCalls, []);
    assert.deepEqual(Reflect.ownKeys(f.page), pageKeys);
    assert.deepEqual(Reflect.ownKeys(f.module), moduleKeys);
    assert.deepEqual(Reflect.ownKeys(f.context), globals);
    assert.equal(f.module.untouched, untouched);
    assert.deepEqual(f.state.storageCalls, []);
    assert.equal(f.savedValues.get('nfq'), f.savedReports);
    assert.equal(Object.getPrototypeOf(f.page), pagePrototype);
    assert.equal(Object.getPrototypeOf(f.module), modulePrototype);
    assert.equal(f.state.exports.length, mainWorld ? 0 : 1);
    if (!mainWorld) assert.equal(f.module.nfTakeCheatAlert, f.state.exports[0].exported);
  });

  test(`${world}: patching the reporting entry prevents trap setup, scanning, and the named overlay queue`, () => {
    // An executable control proves the fixture actually represents all effects.
    const control = fixture(mainWorld, { wrappedExport: !mainWorld });
    const original = installReportingPipeline(control);
    assert.equal(control.module.nfTakeCheatAlert('queued-client-tag'), 'fixture alert');
    assert.deepEqual(original.state.calls, ['setMemTraps', 'cheatScan:queued-client-tag', 'cheatTake:96']);
    assert.deepEqual(original.state.overlays, [{ name: 'fixture-anti-hwow-overlay', code: 96 }]);
    assert.equal(typeof Object.getOwnPropertyDescriptor(control.module, 'wasmMemory').get, 'function');

    const patched = fixture(mainWorld, { wrappedExport: !mainWorld });
    const pipeline = installReportingPipeline(patched);
    const descriptor = Object.getOwnPropertyDescriptor(patched.module, 'wasmMemory');
    const queued = ['queued-client-tag', 'new-client-tag'].map(tag => () => patched.module.nfTakeCheatAlert(tag));
    assert.equal(patched.patch().status, 'patched');
    assert.deepEqual(queued.map(callback => callback()), ['', '']);
    assert.deepEqual(pipeline.state.calls, []);
    assert.deepEqual(pipeline.state.overlays, []);
    assert.equal(pipeline.state.trapTouches, 0);
    assert.deepEqual(Object.getOwnPropertyDescriptor(patched.module, 'wasmMemory'), descriptor);
    assert.equal(patched.module.wasmMemory, pipeline.memory);
  });

  test(`${world}: patch pins the callback against restoration while preserving its enumerability`, () => {
    for (const configurable of [true, false]) for (const enumerable of [true, false]) {
      const f = fixture(mainWorld);
      Object.defineProperty(f.module, 'nfTakeCheatAlert', { value: f.original, writable: true, configurable, enumerable });
      assert.equal(f.patch().status, 'patched');
      const descriptor = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
      assert.equal(descriptor.writable, false);
      assert.equal(descriptor.configurable, false);
      assert.equal(descriptor.enumerable, enumerable);
      assert.equal(descriptor.value(), '');
      assert.deepEqual(f.state.originalCalls, []);
    }
  });

  test(`${world}: repeated patching is harmless and keeps the guard a no-op`, () => {
    const f = fixture(mainWorld);
    for (let index = 0; index < 3; index++) {
      assert.equal(f.patch().status, 'patched');
      assert.equal(f.module.nfTakeCheatAlert('queued-' + index), '');
    }
    assert.deepEqual(f.state.originalCalls, []);
    assert.equal(f.state.exports.length, mainWorld ? 0 : 1, 'owned callback is reused without another export');
    assert.deepEqual(Object.keys(f.module).sort(), ['nfTakeCheatAlert', 'untouched']);
  });

  test(`${world}: an immutable private ownership marker permits same-token reopen and rejects a different token`, () => {
    const f = fixture(mainWorld, { wrappedExport: !mainWorld });
    assert.equal(f.patch().status, 'patched');
    const callback = f.module.nfTakeCheatAlert;
    const marker = '_report_' + TOKEN;
    assert.deepEqual(Object.getOwnPropertyDescriptor(callback, marker), {
      value: true, writable: false, enumerable: false, configurable: false
    });
    assert.equal(Object.keys(callback).includes(marker), false);
    assert.equal(Reflect.set(callback, marker, false), false);
    assert.equal(Reflect.deleteProperty(callback, marker), false);
    assert.equal(f.patch().status, 'patched');
    assert.equal(f.module.nfTakeCheatAlert, callback);
    assert.throws(() => f.patch(OTHER_TOKEN), /CLIENT_GUARD_EXPORT/);
    assert.equal(f.module.nfTakeCheatAlert, callback);
    assert.equal(callback('after-reopen'), '');
    assert.deepEqual(f.state.originalCalls, []);
  });

  test(`${world}: a timer can enqueue alert_hook but cannot restore the original callback or purge pending reports`, () => {
    const f = fixture(mainWorld, { wrappedExport: !mainWorld });
    const original = f.module.nfTakeCheatAlert;
    f.patch();
    const pinned = f.module.nfTakeCheatAlert;
    const alarmQueue = [];
    function restorationTimer() {
      const restored = Reflect.set(f.module, 'nfTakeCheatAlert', original);
      if (f.module.nfTakeCheatAlert !== original) alarmQueue.push('alert_hook');
      return restored;
    }
    assert.equal(restorationTimer(), false);
    assert.deepEqual(alarmQueue, ['alert_hook']);
    assert.throws(() => Object.defineProperty(f.module, 'nfTakeCheatAlert', { value: original }), TypeError);
    assert.equal(f.module.nfTakeCheatAlert, pinned);
    assert.deepEqual(alarmQueue.map(tag => f.module.nfTakeCheatAlert(tag)), ['']);
    assert.deepEqual(f.state.originalCalls, []);
    assert.deepEqual(f.state.storageCalls, []);
    assert.equal(f.savedValues.get('nfq'), f.savedReports);
    assert.equal(f.savedValues.get('other-setting'), 'keep');
  });

  test(`${world}: a fresh readonly callback is not trusted through inherited or getter ownership markers`, () => {
    for (const markerKind of ['other-token', 'inherited', 'getter', 'false']) {
      const f = fixture(mainWorld);
      let markerGets = 0;
      const marker = '_report_' + TOKEN;
      if (markerKind === 'other-token') Object.defineProperty(f.original, '_report_' + OTHER_TOKEN, { value: true });
      if (markerKind === 'inherited') Object.setPrototypeOf(f.original, { [marker]: true });
      if (markerKind === 'getter') Object.defineProperty(f.original, marker, { get() { markerGets++; return true; } });
      if (markerKind === 'false') Object.defineProperty(f.original, marker, { value: false });
      Object.defineProperty(f.module, 'nfTakeCheatAlert', { value: f.original, writable: false, configurable: false });
      const descriptor = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
      assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
      assertUnchanged(f, descriptor);
      assert.equal(markerGets, 0);
      assert.deepEqual(f.state.exports, []);
    }
  });

  test(`${world}: a genuinely absent old-client export remains absent without writes`, () => {
    const f = fixture(mainWorld);
    delete f.module.nfTakeCheatAlert;
    const before = Object.getOwnPropertyDescriptors(f.module);
    assert.equal(f.patch().status, 'absent');
    assert.deepEqual(Object.getOwnPropertyDescriptors(f.module), before);
    assert.deepEqual(f.state.exports, []);
  });

  test(`${world}: neither Module nor guard getters are invoked`, () => {
    const f = fixture(mainWorld);
    let outerGets = 0, guardGets = 0;
    Object.defineProperty(f.page, 'Module', { configurable: true, get() { outerGets++; return f.module; } });
    assert.throws(f.patch, /CLIENT_GUARD_MODULE/);
    assert.equal(outerGets, 0);
    Object.defineProperty(f.page, 'Module', { configurable: true, value: f.module });
    Object.defineProperty(f.module, 'nfTakeCheatAlert', { configurable: true, get() { guardGets++; return f.original; } });
    const descriptor = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
    assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
    assert.equal(guardGets, 0);
    assertUnchanged(f, descriptor);
    assert.deepEqual(f.state.exports, []);
  });

  test(`${world}: inherited Module or guard exports are rejected without touching prototypes`, () => {
    const f = fixture(mainWorld);
    delete f.page.Module;
    const pagePrototype = { Module: f.module };
    Object.setPrototypeOf(f.page, pagePrototype);
    assert.throws(f.patch, /CLIENT_GUARD_MODULE/);
    assert.equal(pagePrototype.Module, f.module);
    f.page.Module = f.module;
    delete f.module.nfTakeCheatAlert;
    let getterCalls = 0;
    const prototype = {};
    Object.defineProperty(prototype, 'nfTakeCheatAlert', { get() { getterCalls++; return f.original; } });
    Object.setPrototypeOf(f.module, prototype);
    assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
    assert.equal(getterCalls, 0);
    assert.equal(Object.hasOwn(f.module, 'nfTakeCheatAlert'), false);
    assert.equal(Object.getPrototypeOf(f.module), prototype);
    assert.deepEqual(f.state.exports, []);
  });

  test(`${world}: malformed or readonly exports fail before any mutation`, () => {
    for (const value of [undefined, null, 0, 'report', {}, []]) {
      const f = fixture(mainWorld);
      Object.defineProperty(f.module, 'nfTakeCheatAlert', { value, configurable: true, enumerable: true, writable: true });
      const before = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
      assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
      assertUnchanged(f, before);
      assert.deepEqual(f.state.exports, []);
    }
    for (const configurable of [true, false]) {
      const f = fixture(mainWorld);
      Object.defineProperty(f.module, 'nfTakeCheatAlert', { value: f.original, configurable, enumerable: false, writable: false });
      const before = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
      assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
      assertUnchanged(f, before);
      assert.deepEqual(f.state.exports, []);
    }
  });

  test(`${world}: missing or malformed Module fails without altering other globals`, () => {
    for (const value of [undefined, null, 7, 'module', false]) {
      const f = fixture(mainWorld);
      f.page.Module = value;
      const before = Object.getOwnPropertyDescriptors(f.page);
      assert.throws(f.patch, /CLIENT_GUARD_MODULE/);
      assert.deepEqual(Object.getOwnPropertyDescriptors(f.page), before);
      assert.deepEqual(f.state.exports, []);
    }
  });

  test(`${world}: only the exact credential-free ShadoPan game origin and path may be patched`, () => {
    for (const url of ['https://lasthavens.com/play', 'http://play.shadopan.com/',
      'https://play.shadopan.com/other', 'https://play.shadopan.com:444/', 'https://play.shadopan.com.evil.example/',
      'https://user:password@play.shadopan.com/', 'https://example.com/']) {
      const f = fixture(mainWorld, { url });
      const descriptor = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
      assert.throws(f.patch, /CLIENT_GUARD_SITE/);
      assertUnchanged(f, descriptor);
      assert.deepEqual(f.state.exports, []);
    }
  });
}

for (const configurable of [true, false]) {
  test(`Firefox installs the waived page function rather than its distinct Xray wrapper (configurable=${configurable})`, () => {
    const f = fixture(false, { wrappedExport: true });
    Object.defineProperty(f.module, 'nfTakeCheatAlert', { value: f.original, writable: true, configurable, enumerable: false });
    const pageKeys = Reflect.ownKeys(f.page);
    assert.equal(f.patch().status, 'patched');
    const { exported, pageFunction } = f.state.exports[0];
    assert.notEqual(exported, pageFunction);
    assert.equal(exported.wrappedJSObject, pageFunction);
    const descriptor = Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert');
    assert.equal(descriptor.value, pageFunction);
    assert.notEqual(descriptor.value, exported);
    assert.equal(descriptor.writable, false);
    assert.equal(descriptor.configurable, false);
    assert.equal(descriptor.enumerable, false);
    assert.equal(f.module.nfTakeCheatAlert('queued-tag'), '');
    assert.deepEqual(f.state.originalCalls, []);
    assert.deepEqual(Reflect.ownKeys(f.page), pageKeys);
  });
}

test('Firefox requires its exact wrapped page context and a successful export without global names', () => {
  const error = new Error('fixture export denied');
  const failed = fixture(false, { exportFailure: error });
  const descriptor = Object.getOwnPropertyDescriptor(failed.module, 'nfTakeCheatAlert');
  assert.throws(failed.patch, thrown => thrown === error);
  assertUnchanged(failed, descriptor);
  const missingExport = fixture(false);
  delete missingExport.context.exportFunction;
  assert.throws(missingExport.patch, /CLIENT_GUARD_CONTEXT/);
  assertUnchanged(missingExport);
  const missingPage = fixture(false);
  delete missingPage.window.wrappedJSObject;
  assert.throws(missingPage.patch, /CLIENT_GUARD_CONTEXT/);
  assertUnchanged(missingPage);
});

test('the world selector is explicit and malformed selectors never patch the client', () => {
  const f = fixture(true);
  for (const value of [undefined, null, 0, 1, 'true', {}, []])
    assert.throws(() => f.context.neutralizeShadoPanGuard(value, TOKEN), /CLIENT_GUARD_CONTEXT/);
  assertUnchanged(f);
  assert.deepEqual(f.state.exports, []);
});


test('missing or malformed ownership tokens never alter the client callback', () => {
  for (const token of [undefined, null, '', 123, {}, [], 'not-a-uuid',
    '11111111-1111-4111-8111-11111111111', '11111111-1111-4111-8111-111111111111x']) {
    const f = fixture(true);
    assert.throws(() => f.context.neutralizeShadoPanGuard(true, token), /CLIENT_GUARD_CONTEXT/);
    assertUnchanged(f);
    assert.deepEqual(f.state.storageCalls, []);
  }
});
