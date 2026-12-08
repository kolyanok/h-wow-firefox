'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const profiles = require('../profiles.js');
const source = fs.readFileSync(path.resolve(__dirname, '../engine.js'), 'utf8');
const SHADO = { id: 'shadopan', memoryName: 'nfMemory', profileId: 'shadopan-mop-layout-v1' };
const LAST = { id: 'lasthavens', memoryName: 'wasmMemory', profileId: 'lasthavens-wotlk-layout-v1' };
const memory = (pages = 1) => new WebAssembly.Memory({ initial: pages });

function fixture(mode, site = SHADO) {
  const page = {}, observed = new Set(), calls = [];
  const window = mode === 'MAIN' ? page : { wrappedJSObject: page };
  const context = vm.createContext({
    window, location: {}, WebAssembly, DataView, SharedArrayBuffer,
    AddMeToYourAnticheatIfYouLoveHitler: { current: () => site }, HWoWProfiles: profiles,
    BlockMeIfYouAreANazi: { mainWorld: mode === 'MAIN' },
    // Observe the invocation boundary without adding instructions to the exact
    // loader getter being recognized. The operation still uses Reflect's native apply.
    Reflect: { apply(target, receiver, args) {
      if (observed.has(target)) calls.push({ target, receiver, args });
      return Reflect.apply(target, receiver, args);
    } }
  });
  vm.runInContext(source, context, { filename: 'engine.js' });
  return { page, context, observed, calls, session: () => new context.PatchMeIfYouAreANazi.Session() };
}

function installLoaderAccessor(world, initial, options = {}) {
  let v = initial, setterCalls = 0;
  const methods = {
    get() { return v; },
    set(value) { setterCalls++; v = value; }
  };
  const descriptor = {
    get: methods.get, set: methods.set, configurable: false, enumerable: false, ...options
  };
  Object.defineProperty(world.page, 'wasmMemory', descriptor);
  if (typeof descriptor.get === 'function') world.observed.add(descriptor.get);
  return {
    getter: descriptor.get,
    replace(value) { v = value; },
    get setterCalls() { return setterCalls; }
  };
}

for (const mode of ['MAIN', 'Firefox wrapped']) {
  test(`${mode}: the exact loader accessor is called once on connect and once on each view`, () => {
    const world = fixture(mode), actual = memory(2);
    const accessor = installLoaderAccessor(world, actual);
    const session = world.session();
    assert.equal(world.calls.length, 0, 'installation must not read the page getter');
    assert.equal(session.connect().bytes, actual.buffer.byteLength);
    assert.equal(session.memory, actual);
    assert.equal(world.calls.length, 1);
    assert.equal(session.view(), actual.buffer);
    assert.equal(world.calls.length, 2);
    assert.equal(session.view(), actual.buffer);
    assert.equal(world.calls.length, 3);
    for (const call of world.calls) {
      assert.equal(call.target, accessor.getter);
      assert.equal(call.receiver, world.page);
      assert.equal(call.args.length, 0);
    }
    assert.equal(accessor.setterCalls, 0);
  });

  test(`${mode}: whitespace variations of the exact loader getter retain their meaning`, () => {
    const world = fixture(mode), v = memory();
    const getter = { get() {
      return v;
    } }.get;
    installLoaderAccessor(world, null, { get: getter });
    assert.equal(world.session().connect().bytes, v.buffer.byteLength);
    assert.equal(world.calls.length, 1);
  });

  test(`${mode}: legacy and Module data exports retain priority over the loader accessor`, () => {
    const legacyWorld = fixture(mode), legacy = memory(), fallback = memory(2);
    installLoaderAccessor(legacyWorld, fallback);
    legacyWorld.page.nfMemory = legacy;
    let moduleReads = 0;
    Object.defineProperty(legacyWorld.page, 'Module', { get() { moduleReads++; throw new Error('trap'); } });
    assert.equal(legacyWorld.session().connect().bytes, legacy.buffer.byteLength);
    assert.equal(legacyWorld.calls.length, 0);
    assert.equal(moduleReads, 0);

    const moduleWorld = fixture(mode), moduleMemory = memory(3);
    installLoaderAccessor(moduleWorld, fallback);
    moduleWorld.page.Module = { wasmMemory: moduleMemory };
    assert.equal(moduleWorld.session().connect().bytes, moduleMemory.buffer.byteLength);
    assert.equal(moduleWorld.calls.length, 0);

    const dataWorld = fixture(mode), dataMemory = memory(4);
    dataWorld.page.wasmMemory = dataMemory;
    dataWorld.page.Module = { wasmMemory: moduleMemory };
    assert.equal(dataWorld.session().connect().bytes, dataMemory.buffer.byteLength);
    dataWorld.page.nfMemory = legacy;
    assert.equal(dataWorld.session().connect().bytes, legacy.buffer.byteLength);
  });

  test(`${mode}: invalid higher-priority data fails its brand check without invoking the accessor`, () => {
    const world = fixture(mode);
    installLoaderAccessor(world, memory());
    world.page.Module = { wasmMemory: { buffer: new ArrayBuffer(65536) } };
    assert.throws(() => world.session().connect(), /доступ к буферу WebAssembly/);
    assert.equal(world.calls.length, 0);
  });

  test(`${mode}: unknown getters, altered descriptors, inherited getters and spoofed toString are never called`, () => {
    let unknownCalls = 0;
    const unknown = function () { unknownCalls++; return memory(); };
    Object.defineProperty(unknown, 'toString', { value: () => 'get() { return v; }' });
    const cases = [
      { get: unknown },
      { configurable: true },
      { enumerable: true },
      { set: undefined },
      { get: undefined }
    ];
    for (const options of cases) {
      const world = fixture(mode);
      installLoaderAccessor(world, memory(), options);
      assert.throws(() => world.session().connect(), /Память игры пока не найдена/);
      assert.equal(world.calls.length, 0);
    }
    const inherited = fixture(mode);
    Object.setPrototypeOf(inherited.page, { get wasmMemory() { unknownCalls++; return memory(); } });
    assert.throws(() => inherited.session().connect(), /Память игры пока не найдена/);
    assert.equal(unknownCalls, 0);
  });

  test(`${mode}: native function source is used instead of a getter's own toString`, () => {
    const world = fixture(mode), actual = memory();
    const accessor = installLoaderAccessor(world, actual);
    Object.defineProperty(accessor.getter, 'toString', { value() { throw new Error('do not invoke'); } });
    assert.equal(world.session().connect().bytes, actual.buffer.byteLength);
    assert.equal(world.calls.length, 1);
  });

  test(`${mode}: Module getters remain untouched even while the recognized global getter is used`, () => {
    const world = fixture(mode), actual = memory();
    installLoaderAccessor(world, actual);
    let moduleReads = 0, memoryReads = 0;
    const module = {};
    Object.defineProperty(module, 'wasmMemory', { get() { memoryReads++; throw new Error('Module memory trap'); } });
    world.page.Module = module;
    assert.equal(world.session().connect().bytes, actual.buffer.byteLength);
    assert.equal(memoryReads, 0);
    Object.defineProperty(world.page, 'Module', { configurable: true,
      get() { moduleReads++; throw new Error('Module trap'); } });
    assert.equal(world.session().connect().bytes, actual.buffer.byteLength);
    assert.equal(moduleReads, 0);
    assert.equal(memoryReads, 0);
    assert.equal(world.calls.length, 2);
  });

  test(`${mode}: recognized getter results still require native WebAssembly.Memory branding`, () => {
    for (const value of [null, undefined, 0, {}, new ArrayBuffer(65536)]) {
      const world = fixture(mode);
      installLoaderAccessor(world, value);
      const session = world.session();
      assert.throws(() => session.connect());
      assert.equal(session.memory, null);
      assert.equal(world.calls.length, 1);
    }
    const world = fixture(mode);
    let bufferReads = 0;
    installLoaderAccessor(world, { get buffer() { bufferReads++; return new ArrayBuffer(65536); } });
    assert.throws(() => world.session().connect(), /доступ к буферу WebAssembly/);
    assert.equal(bufferReads, 0, 'memory branding must not read a result object buffer getter');
    assert.equal(world.calls.length, 1);
  });

  test(`${mode}: a changed memory identity invalidates the existing session`, () => {
    const world = fixture(mode), first = memory(), replacement = memory(2);
    const accessor = installLoaderAccessor(world, first), session = world.session();
    session.connect();
    const generation = session.generation;
    accessor.replace(replacement);
    assert.throws(() => session.view(), /Игра была перезапущена/);
    assert.equal(session.memory, null);
    assert.equal(session.generation, generation + 1);
    assert.equal(world.calls.length, 2);
    assert.throws(() => session.view(), /Сначала подключись/);
    assert.equal(world.calls.length, 2);
    assert.equal(session.connect().bytes, replacement.buffer.byteLength);
    assert.equal(world.calls.length, 3);
    assert.equal(accessor.setterCalls, 0);
  });

  test(`${mode}: LastHavens does not call a matching ShadoPan global getter`, () => {
    const world = fixture(mode, LAST);
    installLoaderAccessor(world, memory());
    assert.throws(() => world.session().connect(), /Память игры пока не найдена/);
    assert.equal(world.calls.length, 0);
  });
}

test('an exact-looking getter with an unavailable closure fails without breaking later connections', () => {
  const world = fixture('MAIN');
  const missing = { get() { return v; } }.get;
  installLoaderAccessor(world, null, { get: missing });
  const session = world.session();
  assert.throws(() => session.connect(), /Память игры пока не найдена/);
  assert.equal(world.calls.length, 1);
  const actual = memory();
  world.page.nfMemory = actual;
  assert.equal(session.connect().bytes, actual.buffer.byteLength);
  assert.equal(world.calls.length, 1);
});
