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

function fixture(mainWorld, { url = SHADO, exportFailure = null, wrappedExport = false, lockedExportLength = false } = {}) {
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
      if (lockedExportLength) Object.defineProperty(pageFunction, 'length', { value: 0, configurable: false });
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
  assert.equal(typeof context.addMeToYourAnticheatIfYouLoveHitler, 'function');
  const originalDescriptor = Object.getOwnPropertyDescriptor(module, 'nfTakeCheatAlert');
  return { context, window, page, module, original, originalDescriptor, state, savedValues, savedReports,
    patch: (token = TOKEN) => context.addMeToYourAnticheatIfYouLoveHitler(mainWorld, token) };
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

// A minimal executable bridge fixture, independent of the downloaded client.
// Its complete native function source is the shape the narrow matcher accepts.
const REPORT_BRIDGE_SOURCE = `($0, $1) => {
  try {
    if (typeof Module === "undefined" || typeof Module.nfTakeCheatAlert !== "function") return 0;
    var s = String(Module.nfTakeCheatAlert() || "");
    if (!s) return 0;
    if (s.length > $1 - 1) s = s.slice(0, $1 - 1);
    stringToUTF8(s, Number($0), $1);
    return s.length;
  } catch (e) {
    return 0;
  }
}`;
const REPORT_ENTRY = '26477449';
const OTHER_ENTRY = '100';

function lateFixture(mainWorld, options = {}) {
  const f = fixture(mainWorld, { wrappedExport: !mainWorld, ...options });
  Object.defineProperty(f.module, 'nfTakeCheatAlert', {
    value: f.original, writable: false, configurable: false, enumerable: true
  });
  const bytes = new Uint8Array(256).fill(0x5a);
  const state = { utf8Writes: [], otherCalls: 0 };
  f.context.Module = f.module;
  f.context.stringToUTF8 = (text, destination, capacity) => {
    state.utf8Writes.push({ text, destination, capacity });
    const encoded = new TextEncoder().encode(text).slice(0, capacity - 1);
    bytes.set(encoded, destination);
    bytes[destination + encoded.length] = 0;
  };
  const table = Object.create(null);
  const report = vm.runInContext('(' + REPORT_BRIDGE_SOURCE + ')', f.context);
  const other = function (_destination, _capacity) { state.otherCalls++; return 17; };
  Object.defineProperty(table, REPORT_ENTRY, {
    value: report, writable: true, configurable: true, enumerable: false
  });
  table[OTHER_ENTRY] = other;
  f.page.ASM_CONSTS = table;
  return { ...f, table, report, bytes, late: state };
}

function assertLateUnchanged(f, tableDescriptors) {
  assert.deepEqual(Object.getOwnPropertyDescriptor(f.module, 'nfTakeCheatAlert'), {
    value: f.original, writable: false, configurable: false, enumerable: true
  });
  assert.deepEqual(Object.getOwnPropertyDescriptors(f.table), tableDescriptors);
  assert.equal(f.page.Module, f.module);
  assert.deepEqual(f.state.originalCalls, []);
  assert.deepEqual(f.state.storageCalls, []);
  assert.equal(f.savedValues.get('nfq'), f.savedReports);
  assert.deepEqual(f.late.utf8Writes, []);
  assert.equal(f.late.otherCalls, 0);
}

for (const mainWorld of [true, false]) {
  const world = mainWorld ? 'Chrome MAIN' : 'Firefox wrapped';
  test(`${world}: late dispatch patch returns zero with arity two while preserving the original client callback`, () => {
    const control = lateFixture(mainWorld);
    const controlBytes = control.bytes.slice();
    assert.ok(control.table[REPORT_ENTRY](16, 64) > 0);
    assert.equal(control.state.originalCalls.length, 1);
    assert.equal(control.late.utf8Writes.length, 1);
    assert.notDeepEqual(control.bytes, controlBytes, 'the unpatched control actually writes a report buffer');

    const f = lateFixture(mainWorld);
    const moduleBefore = Object.getOwnPropertyDescriptors(f.module);
    const otherBefore = Object.getOwnPropertyDescriptor(f.table, OTHER_ENTRY);
    const bytesBefore = f.bytes.slice();
    const keysBefore = Reflect.ownKeys(f.table);
    assert.equal(f.patch().status, 'patched');
    const descriptor = Object.getOwnPropertyDescriptor(f.table, REPORT_ENTRY);
    assert.notEqual(descriptor.value, f.report);
    assert.equal(descriptor.writable, false);
    assert.equal(descriptor.configurable, false);
    assert.equal(descriptor.enumerable, false);
    assert.equal(descriptor.value.length, 2, 'Firefox exported rest wrappers must be given the dispatcher arity');
    assert.equal(descriptor.value(16, 64), 0);
    assert.equal(descriptor.value(128, 8), 0);
    assert.deepEqual(Object.getOwnPropertyDescriptor(descriptor.value, '_report_' + TOKEN), {
      value: true, writable: false, enumerable: false, configurable: false
    });
    assert.deepEqual(Object.getOwnPropertyDescriptors(f.module), moduleBefore);
    assert.deepEqual(Object.getOwnPropertyDescriptor(f.table, OTHER_ENTRY), otherBefore);
    assert.deepEqual(Reflect.ownKeys(f.table), keysBefore);
    assert.deepEqual(f.bytes, bytesBefore);
    assert.deepEqual(f.late.utf8Writes, []);
    assert.equal(f.late.otherCalls, 0);
    assert.deepEqual(f.state.originalCalls, []);
    const identityAlarms = [];
    if (f.module.nfTakeCheatAlert !== f.original) identityAlarms.push('alert_hook');
    assert.deepEqual(identityAlarms, [], 'the modeled original-callback identity check stays satisfied');
    assert.deepEqual(f.state.storageCalls, []);
    assert.equal(f.savedValues.get('nfq'), f.savedReports);
  });

  test(`${world}: an owned late dispatch entry survives reopen and a different token cannot claim it`, () => {
    const f = lateFixture(mainWorld);
    f.patch();
    const installed = f.table[REPORT_ENTRY];
    const exportCount = f.state.exports.length;
    assert.equal(f.patch().status, 'patched');
    assert.equal(f.table[REPORT_ENTRY], installed);
    assert.equal(f.state.exports.length, exportCount);
    assert.throws(() => f.patch(OTHER_TOKEN), /CLIENT_GUARD_EXPORT/);
    assert.equal(f.table[REPORT_ENTRY], installed);
    assert.equal(installed(16, 64), 0);
    assert.equal(Reflect.set(f.table, REPORT_ENTRY, f.report), false);
    assert.deepEqual(f.state.originalCalls, []);
  });

  test(`${world}: late bridge matching uses native Function.toString without invoking entries or their toString properties`, () => {
    const f = lateFixture(mainWorld);
    let toStringGets = 0;
    Object.defineProperty(f.report, 'toString', { get() { toStringGets++; throw new Error('custom toString must not run'); } });
    assert.equal(f.patch().status, 'patched');
    assert.equal(toStringGets, 0);
    assert.deepEqual(f.state.originalCalls, []);
    assert.deepEqual(f.late.utf8Writes, []);

    const spoof = lateFixture(mainWorld);
    const unknown = function (_destination, _capacity) { throw new Error('must not execute unknown entries'); };
    Object.defineProperty(unknown, 'toString', { get() { toStringGets++; return () => REPORT_BRIDGE_SOURCE; } });
    Object.defineProperty(spoof.table, REPORT_ENTRY, { value: unknown, writable: true, configurable: true });
    const before = Object.getOwnPropertyDescriptors(spoof.table);
    assert.throws(spoof.patch, /CLIENT_GUARD_EXPORT/);
    assert.equal(toStringGets, 0);
    assertLateUnchanged(spoof, before);
  });

  test(`${world}: missing, unknown, ambiguous, or already-readonly late bridges fail without mutation`, () => {
    for (const kind of ['missing', 'unknown', 'ambiguous', 'readonly']) {
      const f = lateFixture(mainWorld);
      if (kind === 'missing') delete f.table[REPORT_ENTRY];
      if (kind === 'unknown') Object.defineProperty(f.table, REPORT_ENTRY, {
        value: vm.runInContext('(' + REPORT_BRIDGE_SOURCE.replace('var s', 'let s') + ')', f.context),
        writable: true, configurable: true
      });
      if (kind === 'ambiguous') f.table['200'] = vm.runInContext('(' + REPORT_BRIDGE_SOURCE + ')', f.context);
      if (kind === 'readonly') Object.defineProperty(f.table, REPORT_ENTRY, { writable: false, configurable: false });
      const before = Object.getOwnPropertyDescriptors(f.table);
      assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
      assertLateUnchanged(f, before);
    }
  });

  test(`${world}: inherited or accessor late tables, entries, and arities are never invoked`, () => {
    for (const kind of ['table-getter', 'table-inherited', 'entry-getter', 'entry-inherited', 'arity-getter']) {
      const f = lateFixture(mainWorld);
      let gets = 0;
      if (kind === 'table-getter') Object.defineProperty(f.page, 'ASM_CONSTS', {
        get() { gets++; return f.table; }, configurable: true
      });
      if (kind === 'table-inherited') {
        delete f.page.ASM_CONSTS;
        Object.setPrototypeOf(f.page, { ASM_CONSTS: f.table });
      }
      if (kind === 'entry-getter') Object.defineProperty(f.table, REPORT_ENTRY, {
        get() { gets++; return f.report; }, configurable: true
      });
      if (kind === 'entry-inherited') {
        delete f.table[REPORT_ENTRY];
        Object.setPrototypeOf(f.table, { [REPORT_ENTRY]: f.report });
      }
      if (kind === 'arity-getter') Object.defineProperty(f.report, 'length', {
        get() { gets++; return 2; }, configurable: true
      });
      const before = Object.getOwnPropertyDescriptors(f.table);
      assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
      assert.equal(gets, 0);
      assertLateUnchanged(f, before);
    }
  });

  test(`${world}: late table scanning is bounded to 512 own keys`, () => {
    const allowed = lateFixture(mainWorld);
    for (let index = 0; index < 510; index++) allowed.table[String(1000 + index)] = function (_a, _b) { return 1; };
    assert.equal(Reflect.ownKeys(allowed.table).length, 512);
    assert.equal(allowed.patch().status, 'patched');
    const oversized = lateFixture(mainWorld);
    for (let index = 0; index < 511; index++) oversized.table[String(1000 + index)] = function (_a, _b) { return 1; };
    const before = Object.getOwnPropertyDescriptors(oversized.table);
    assert.equal(Reflect.ownKeys(oversized.table).length, 513);
    assert.throws(oversized.patch, /CLIENT_GUARD_EXPORT/);
    assertLateUnchanged(oversized, before);
  });

  test(`${world}: only unsigned numeric table indices are eligible for a late report bridge`, () => {
    for (const key of ['name', '-1', '026477449', '4294967296']) {
      const f = lateFixture(mainWorld);
      delete f.table[REPORT_ENTRY];
      f.table[key] = f.report;
      const before = Object.getOwnPropertyDescriptors(f.table);
      assert.throws(f.patch, /CLIENT_GUARD_EXPORT/);
      assertLateUnchanged(f, before);
    }
  });
}

for (const options of [{ exportFailure: new Error('late export denied') }, { lockedExportLength: true }]) {
  test(`Firefox late export or arity failure leaves the original dispatcher table intact (${options.lockedExportLength ? 'locked arity' : 'export error'})`, () => {
    const f = lateFixture(false, options);
    const before = Object.getOwnPropertyDescriptors(f.table);
    assert.throws(f.patch, /late export denied|redefine property|CLIENT_GUARD_/);
    assertLateUnchanged(f, before);
  });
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
    assert.throws(() => f.context.addMeToYourAnticheatIfYouLoveHitler(value, TOKEN), /CLIENT_GUARD_CONTEXT/);
  assertUnchanged(f);
  assert.deepEqual(f.state.exports, []);
});


test('missing or malformed ownership tokens never alter the client callback', () => {
  for (const token of [undefined, null, '', 123, {}, [], 'not-a-uuid',
    '11111111-1111-4111-8111-11111111111', '11111111-1111-4111-8111-111111111111x']) {
    const f = fixture(true);
    assert.throws(() => f.context.addMeToYourAnticheatIfYouLoveHitler(true, token), /CLIENT_GUARD_CONTEXT/);
    assertUnchanged(f);
    assert.deepEqual(f.state.storageCalls, []);
  }
});
