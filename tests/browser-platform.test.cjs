'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const run = (context, name) => vm.runInContext(source(name), context, { filename: name });
const plain = value => JSON.parse(JSON.stringify(value));
const flush = () => new Promise(resolve => setImmediate(resolve));
const SHADO = 'https://play.shadopan.com/';
const LAST = 'https://lasthavens.com/play';
const GUID = '0x1122334455667788';
const GUARD_TOKEN = '11111111-1111-4111-8111-111111111111';
const OTHER_GUARD_TOKEN = '22222222-2222-4222-8222-222222222222';
const GUARD_TOKEN_KEY = 'hwowClientGuardToken';

function storageFixture(initial = {}) {
  const values = { ...initial };
  const calls = [];
  const local = {
    async get(keys) {
      calls.push(['get', plain(keys)]);
      const names = typeof keys === 'string' ? [keys] : keys;
      return Object.fromEntries(names.filter(key => Object.hasOwn(values, key)).map(key => [key, values[key]]));
    },
    async set(input) {
      calls.push(['set', plain(input)]);
      Object.assign(values, input);
    },
    async remove(keys) {
      calls.push(['remove', plain(keys)]);
      for (const key of typeof keys === 'string' ? [keys] : keys) delete values[key];
    }
  };
  return { values, calls, local };
}

function pageWorld(url, extension = null) {
  const location = new URL(url);
  const listeners = new Map();
  const window = {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    }
  };
  const context = vm.createContext({
    URL, location, window, setTimeout, clearTimeout, TextEncoder,
    ...(extension ? { browser: extension } : {})
  });
  run(context, 'sites.js');
  return { context, window, location, listeners };
}

function bridgeFixture(url = SHADO, initial = {}) {
  const storage = storageFixture(initial);
  const isolated = pageWorld(url, { runtime: { id: 'test-extension' }, storage: { local: storage.local } });
  const main = pageWorld(url);
  const worlds = [isolated, main];
  for (const world of worlds) {
    world.window.postMessage = (message, targetOrigin) => {
      assert.equal(targetOrigin, world.location.origin);
      queueMicrotask(() => {
        for (const recipient of worlds) {
          for (const listener of recipient.listeners.get('message') || []) {
            listener({ source: recipient.window, origin: recipient.location.origin, data: structuredClone(message) });
          }
        }
      });
    };
  }
  for (const file of ['locations.js', 'custom-locations.js', 'chrome-storage.js']) run(isolated.context, file);
  run(main.context, 'chrome-bootstrap.js');
  run(main.context, 'platform.js');
  return { storage, isolated, main, local: main.context.BlockMeIfYouAreANazi.storage.local };
}

test('Firefox platform keeps preference access in its extension world', async () => {
  const storage = storageFixture();
  const world = pageWorld(LAST, { runtime: { id: 'firefox-id' }, storage: { local: storage.local } });
  run(world.context, 'platform.js');
  const platform = world.context.BlockMeIfYouAreANazi;
  assert.equal(platform.browserName, 'Firefox');
  assert.equal(platform.mainWorld, false);
  assert.equal(platform.storage.local, storage.local);
  await platform.storage.local.set({ hwowLanguage: 'en' });
  assert.equal(storage.values.hwowLanguage, 'en');
  assert.ok(Object.isFrozen(platform));
});

test('Chrome MAIN runtime round-trips current-site GUID and language without extension APIs', async () => {
  for (const [url, guidKey] of [[LAST, 'lastVerifiedPlayerGuid'], [SHADO, 'lastVerifiedPlayerGuid.shadopan']]) {
    const fixture = bridgeFixture(url);
    assert.equal(fixture.main.context.browser, undefined);
    assert.equal(fixture.main.context.chrome, undefined);
    assert.equal(fixture.main.context.BlockMeIfYouAreANazi.browserName, 'Chrome');
    assert.equal(fixture.main.context.BlockMeIfYouAreANazi.mainWorld, true);
    await fixture.local.set({ [guidKey]: GUID, hwowLanguage: 'en' });
    assert.deepEqual(plain(await fixture.local.get([guidKey, 'hwowLanguage'])), { [guidKey]: GUID, hwowLanguage: 'en' });
    await fixture.local.remove(guidKey);
    assert.deepEqual(plain(await fixture.local.get(guidKey)), {});
    assert.equal(fixture.storage.values.hwowLanguage, 'en');
  }
});

function personalCatalog(name = 'My camp') {
  return { schemaVersion: 1,
    points: [{ id: 'custom-12345678-1234-4234-8234-123456789abc', name,
      map: 0, x: -8900.125, y: 650, z: 95.25 }],
    hiddenBuiltins: ['stormwind'] };
}

test('Chrome bridge persists only the current site catalog and round-trips custom points and deletions', async () => {
  for (const [url, site, other] of [[LAST, 'lasthavens', 'shadopan'], [SHADO, 'shadopan', 'lasthavens']]) {
    const key = `hwowLocations.${site}`, foreign = `hwowLocations.${other}`;
    const fixture = bridgeFixture(url, { [foreign]: personalCatalog('Other server'), hwowLanguage: 'ru' });
    const saved = personalCatalog('Моя точка');
    await fixture.local.set({ [key]: saved });
    assert.deepEqual(plain(await fixture.local.get(key)), { [key]: saved });
    assert.deepEqual(plain(fixture.storage.values[foreign]), personalCatalog('Other server'));
    await assert.rejects(fixture.local.get(foreign), /preference/i);
    await assert.rejects(fixture.local.set({ [foreign]: saved }), /preference/i);
    await assert.rejects(fixture.local.remove(foreign), /preference/i);
    assert.equal(fixture.storage.values.hwowLanguage, 'ru');
    const guidKey = site === 'lasthavens' ? 'lastVerifiedPlayerGuid' : 'lastVerifiedPlayerGuid.shadopan';
    await fixture.local.set({ [key]: saved, [guidKey]: GUID, hwowLanguage: 'en' });
    assert.deepEqual(plain(await fixture.local.get([key, guidKey, 'hwowLanguage'])),
      { [key]: saved, [guidKey]: GUID, hwowLanguage: 'en' });

    // Deleting a custom point and restoring built-ins remain ordinary bounded catalog updates.
    const deleted = { schemaVersion: 1, points: [], hiddenBuiltins: ['stormwind'] };
    await fixture.local.set({ [key]: deleted });
    assert.deepEqual(plain(await fixture.local.get(key)), { [key]: deleted });
    const restored = { schemaVersion: 1, points: [], hiddenBuiltins: [] };
    await fixture.local.set({ [key]: restored });
    assert.deepEqual(plain(await fixture.local.get(key)), { [key]: restored });
    await fixture.local.remove(key);
    assert.deepEqual(plain(await fixture.local.get(key)), {});
    assert.equal(fixture.storage.values[guidKey], GUID);
    assert.equal(fixture.storage.values.hwowLanguage, 'en');
    assert.deepEqual(plain(fixture.storage.values[foreign]), personalCatalog('Other server'));
  }
});

test('Chrome bridge rejects malformed or oversized catalog writes before touching storage', async () => {
  const key = 'hwowLocations.shadopan';
  const fixture = bridgeFixture();
  const point = personalCatalog().points[0];
  const invalid = [null, [], {}, { schemaVersion: 2, points: [], hiddenBuiltins: [] },
    { ...personalCatalog(), unexpected: true },
    { ...personalCatalog(), points: [{ ...point, unexpected: 'field' }] },
    { ...personalCatalog(), points: [{ ...point, name: 'x'.repeat(81) }] },
    { ...personalCatalog(), points: [{ ...point, map: -1 }] },
    { ...personalCatalog(), points: [{ ...point, x: Infinity }] },
    { ...personalCatalog(), points: [{ ...point, z: 20001 }] },
    { ...personalCatalog(), points: [{ ...point, id: 'stormwind' }] },
    { ...personalCatalog(), hiddenBuiltins: ['unknown-built-in'] },
    { ...personalCatalog(), points: Array.from({ length: 201 }, () => ({ ...point })) }];
  for (const value of invalid) await assert.rejects(fixture.local.set({ [key]: value }));
  // An invalid catalog also prevents a mixed update from partially saving another preference.
  await assert.rejects(fixture.local.set({ hwowLanguage: 'en', [key]: invalid[0] }));
  assert.deepEqual(fixture.storage.calls, []);
});

test('Chrome bridge reports a corrupt saved catalog without discarding or replacing it', async () => {
  const key = 'hwowLocations.shadopan';
  const corrupt = { schemaVersion: 2, points: [{ name: 'old point' }], hiddenBuiltins: [] };
  const fixture = bridgeFixture(SHADO, { [key]: corrupt, hwowLanguage: 'ru' });
  await assert.rejects(fixture.local.get(key));
  assert.deepEqual(plain(fixture.storage.values[key]), corrupt);
  assert.deepEqual(fixture.storage.calls, [['get', [key]]]);
  // Failed catalog validation does not poison the serialized preferences queue.
  await fixture.local.set({ hwowLanguage: 'en' });
  assert.deepEqual(plain(await fixture.local.get('hwowLanguage')), { hwowLanguage: 'en' });
  assert.deepEqual(plain(fixture.storage.values[key]), corrupt);
});

test('Chrome bridge rejects foreign keys, arbitrary operations and malformed values before storage', async () => {
  const fixture = bridgeFixture();
  const invalid = [
    () => fixture.local.get('secret'),
    () => fixture.local.get(GUARD_TOKEN_KEY),
    () => fixture.local.set({ [GUARD_TOKEN_KEY]: GUARD_TOKEN }),
    () => fixture.local.remove(GUARD_TOKEN_KEY),
    () => fixture.local.get('lastVerifiedPlayerGuid'),
    () => fixture.local.get(null),
    () => fixture.local.get({ secret: null }),
    () => fixture.local.set({ hwowLanguage: 'de' }),
    () => fixture.local.set({ 'lastVerifiedPlayerGuid.shadopan': '0x0' }),
    () => fixture.local.set({ 'lastVerifiedPlayerGuid.shadopan': '0x0000000000000000' }),
    () => fixture.local.set({ 'lastVerifiedPlayerGuid.shadopan': 1234 }),
    () => fixture.local.set({ secret: 'value', hwowLanguage: 'en' }),
    () => fixture.local.remove(['hwowLanguage', 'secret'])
  ];
  for (const operation of invalid) await assert.rejects(operation(), /preference/i);
  assert.deepEqual(fixture.storage.calls, []);

  const replies = [];
  fixture.main.window.addEventListener('message', event => {
    if (event.data?.direction === 'response') replies.push(event.data);
  });
  fixture.main.window.postMessage({ channel: 'hwow-preferences-v1', direction: 'request', id: 99,
    method: 'clear', value: 'hwowLanguage' }, fixture.main.location.origin);
  await flush();
  assert.match(replies.find(reply => reply.id === 99).error, /operation/i);
  assert.deepEqual(fixture.storage.calls, []);
});

test('Chrome bridge filters existing invalid preferences and does not leak other site settings', async () => {
  const fixture = bridgeFixture(SHADO, {
    hwowLanguage: 'de', 'lastVerifiedPlayerGuid.shadopan': 'broken',
    lastVerifiedPlayerGuid: GUID, secret: 'private'
  });
  assert.deepEqual(plain(await fixture.local.get(['hwowLanguage', 'lastVerifiedPlayerGuid.shadopan'])), {});
  assert.deepEqual(fixture.storage.calls, [['get', ['hwowLanguage', 'lastVerifiedPlayerGuid.shadopan']]]);
});

test('Chrome preference messages require the same page source, origin and supported route', async () => {
  const fixture = bridgeFixture();
  const listeners = fixture.isolated.listeners.get('message');
  const message = { channel: 'hwow-preferences-v1', direction: 'request', id: 1,
    method: 'set', value: { hwowLanguage: 'en' } };
  const send = overrides => listeners.forEach(listener => listener({
    source: fixture.isolated.window, origin: fixture.isolated.location.origin,
    data: message, ...overrides
  }));
  send({ source: {} });
  send({ origin: 'https://evil.example' });
  send({ data: { ...message, channel: 'another-channel' } });
  send({ data: { ...message, direction: 'response' } });
  send({ data: { ...message, id: -1 } });
  fixture.isolated.location.pathname = '/unrelated';
  send({});
  await flush();
  assert.deepEqual(fixture.storage.calls, []);
});

test('unsupported pages install neither the Chrome marker nor preference bridge', () => {
  const storage = storageFixture();
  const world = pageWorld('https://play.shadopan.com/other', {
    runtime: { id: 'test-extension' }, storage: { local: storage.local }
  });
  for (const file of ['chrome-storage.js', 'chrome-bootstrap.js', 'platform.js']) run(world.context, file);
  assert.equal(world.context.HWoWChromeMain, undefined);
  assert.equal(world.context.BlockMeIfYouAreANazi, undefined);
  assert.equal(world.listeners.get('message'), undefined);
});

test('MAIN memory access is explicit, branded and never invokes a game memory getter', () => {
  function engineWorld(options = {}) {
    const world = pageWorld(SHADO);
    Object.assign(world.context, {
      WebAssembly, DataView, SharedArrayBuffer,
      HWoWProfiles: require('../profiles.js'), HWoWLocalPlayer: require('../local-player.js'),
      ...options
    });
    run(world.context, 'engine.js');
    return world;
  }
  const memory = new WebAssembly.Memory({ initial: 1 });
  const main = engineWorld({ BlockMeIfYouAreANazi: { mainWorld: true } });
  main.window.nfMemory = memory;
  let waiverGetters = 0;
  Object.defineProperty(main.window, 'wrappedJSObject', { get() { waiverGetters++; throw new Error('page getter'); } });
  assert.equal(new main.context.PatchMeIfYouAreANazi.Session().connect().bytes, memory.buffer.byteLength);
  assert.equal(waiverGetters, 0);

  const isolated = engineWorld();
  isolated.window.nfMemory = memory;
  assert.throws(() => new isolated.context.PatchMeIfYouAreANazi.Session().connect());
  isolated.window.wrappedJSObject = { nfMemory: memory };
  assert.equal(new isolated.context.PatchMeIfYouAreANazi.Session().connect().bytes, memory.buffer.byteLength);

  let getters = 0;
  Object.defineProperty(main.window, 'nfMemory', { configurable: true, get() { getters++; return memory; } });
  assert.throws(() => new main.context.PatchMeIfYouAreANazi.Session().connect());
  assert.equal(getters, 0);
  Object.defineProperty(main.window, 'nfMemory', { configurable: true, value: { buffer: memory.buffer } });
  assert.throws(() => new main.context.PatchMeIfYouAreANazi.Session().connect());
});

function moduleMemoryWorld(mode, url = SHADO) {
  const world = pageWorld(url);
  Object.assign(world.context, {
    WebAssembly, DataView, SharedArrayBuffer,
    HWoWProfiles: require('../profiles.js'), HWoWLocalPlayer: require('../local-player.js'),
    ...(mode === 'MAIN' ? { BlockMeIfYouAreANazi: { mainWorld: true } } : {})
  });
  const page = mode === 'MAIN' ? world.window : {};
  if (mode !== 'MAIN') world.window.wrappedJSObject = page;
  run(world.context, 'engine.js');
  return { ...world, page, session: () => new world.context.PatchMeIfYouAreANazi.Session() };
}

for (const mode of ['MAIN', 'Firefox wrapped']) {
  test(`${mode}: ShadoPan connects through its own-data Module.wasmMemory export`, () => {
    const world = moduleMemoryWorld(mode);
    const memory = new WebAssembly.Memory({ initial: 2 });
    world.page.Module = Object.assign(Object.create(null), { wasmMemory: memory });
    const session = world.session();
    assert.equal(session.connect().bytes, memory.buffer.byteLength);
    assert.equal(session.memory, memory);
    assert.equal(session.view(), memory.buffer);
  });

  test(`${mode}: the legacy nfMemory export keeps priority over Module.wasmMemory`, () => {
    const world = moduleMemoryWorld(mode);
    const legacy = new WebAssembly.Memory({ initial: 1 });
    const current = new WebAssembly.Memory({ initial: 2 });
    world.page.nfMemory = legacy;
    world.page.Module = { wasmMemory: current };
    const session = world.session();
    assert.equal(session.connect().bytes, legacy.buffer.byteLength);
    assert.equal(session.memory, legacy);
    let moduleGets = 0;
    Object.defineProperty(world.page, 'Module', { configurable: true, get() { moduleGets++; throw new Error('page getter'); } });
    assert.equal(world.session().connect().bytes, legacy.buffer.byteLength);
    assert.equal(moduleGets, 0);
  });

  test(`${mode}: LastHavens never adopts the ShadoPan Module memory fallback`, () => {
    const world = moduleMemoryWorld(mode, LAST);
    const memory = new WebAssembly.Memory({ initial: 1 });
    world.page.Module = { wasmMemory: memory };
    assert.throws(() => world.session().connect(), /Память игры пока не найдена/);
    world.page.wasmMemory = memory;
    const session = world.session();
    assert.equal(session.connect().bytes, memory.buffer.byteLength);
    assert.equal(session.memory, memory);
  });

  test(`${mode}: reading Module memory invokes neither page nor module accessors`, () => {
    const world = moduleMemoryWorld(mode);
    const memory = new WebAssembly.Memory({ initial: 1 });
    let outerGets = 0, innerGets = 0;
    Object.defineProperty(world.page, 'Module', { configurable: true, get() { outerGets++; return { wasmMemory: memory }; } });
    assert.throws(() => world.session().connect());
    assert.equal(outerGets, 0);
    const module = {};
    Object.defineProperty(module, 'wasmMemory', { get() { innerGets++; return memory; } });
    Object.defineProperty(world.page, 'Module', { configurable: true, value: module });
    assert.throws(() => world.session().connect());
    assert.equal(innerGets, 0);
    assert.equal(outerGets, 0);
  });

  test(`${mode}: Module and wasmMemory must both be own data properties`, () => {
    const world = moduleMemoryWorld(mode);
    const memory = new WebAssembly.Memory({ initial: 1 });
    Object.setPrototypeOf(world.page, { Module: { wasmMemory: memory } });
    assert.throws(() => world.session().connect());
    world.page.Module = Object.create({ wasmMemory: memory });
    assert.throws(() => world.session().connect());
    world.page.Module = { wasmMemory: memory };
    assert.equal(world.session().connect().bytes, memory.buffer.byteLength);
  });

  test(`${mode}: Module fallback still requires a branded WebAssembly.Memory and never reads a fake buffer`, () => {
    const world = moduleMemoryWorld(mode);
    const memory = new WebAssembly.Memory({ initial: 1 });
    let bufferGets = 0;
    const fake = { get buffer() { bufferGets++; return memory.buffer; } };
    world.page.Module = { wasmMemory: fake };
    const session = world.session();
    assert.throws(() => session.connect(), /WebAssembly/);
    assert.equal(session.memory, null);
    assert.equal(bufferGets, 0);
    // A malformed legacy export must also fail its brand check rather than
    // silently switching ownership to another memory visible through Module.
    world.page.nfMemory = fake;
    world.page.Module = { wasmMemory: memory };
    assert.throws(() => world.session().connect(), /WebAssembly/);
    assert.equal(bufferGets, 0);
  });

  test(`${mode}: Module wrapper replacement preserves binding but a new memory invalidates it`, () => {
    const world = moduleMemoryWorld(mode);
    const first = new WebAssembly.Memory({ initial: 1 });
    const replacement = new WebAssembly.Memory({ initial: 2 });
    world.page.Module = { wasmMemory: first };
    const session = world.session();
    session.connect();
    const generation = session.generation;
    world.page.Module = { wasmMemory: first };
    assert.equal(session.view(), first.buffer);
    assert.equal(session.generation, generation);
    world.page.Module.wasmMemory = replacement;
    assert.throws(() => session.view(), /перезапущена|заново/i);
    assert.equal(session.memory, null);
    assert.ok(session.generation > generation);
    assert.equal(session.connect().bytes, replacement.buffer.byteLength);
    assert.equal(session.memory, replacement);
  });
}

for (const mode of ['MAIN', 'Firefox wrapped']) {
  test(`${mode}: ShadoPan global wasmMemory stays usable without touching trapped Module exports`, () => {
    const world = moduleMemoryWorld(mode);
    const memory = new WebAssembly.Memory({ initial: 1 });
    const bytes = new Uint8Array(memory.buffer);
    bytes.set([0x11, 0x25, 0x39, 0x4d]);
    const before = bytes.slice();
    let moduleTraps = 0;
    const module = {};
    for (const name of ['wasmMemory', 'HEAPU8', 'HEAPF32'])
      Object.defineProperty(module, name, { get() { moduleTraps++; throw new Error('trapped Module export'); } });
    world.page.Module = module;
    world.page.wasmMemory = memory;
    const session = world.session();
    assert.equal(session.connect().bytes, memory.buffer.byteLength);
    assert.equal(session.memory, memory);
    assert.equal(session.view(), memory.buffer);
    assert.equal(moduleTraps, 0);
    assert.deepEqual(bytes, before, 'connecting and validating memory only read the native buffer');

    Object.defineProperty(world.page, 'Module', { configurable: true, get() { moduleTraps++; throw new Error('trapped Module namespace'); } });
    assert.equal(world.session().connect().bytes, memory.buffer.byteLength);
    assert.equal(moduleTraps, 0);
  });

  test(`${mode}: ShadoPan memory selection retains nfMemory, global wasmMemory, then Module priority`, () => {
    const world = moduleMemoryWorld(mode);
    const legacy = new WebAssembly.Memory({ initial: 1 });
    const global = new WebAssembly.Memory({ initial: 2 });
    const module = new WebAssembly.Memory({ initial: 3 });
    world.page.nfMemory = legacy;
    world.page.wasmMemory = global;
    world.page.Module = { wasmMemory: module };
    const first = world.session();
    first.connect(); assert.equal(first.memory, legacy);
    delete world.page.nfMemory;
    const second = world.session();
    second.connect(); assert.equal(second.memory, global);
    delete world.page.wasmMemory;
    const third = world.session();
    third.connect(); assert.equal(third.memory, module);
  });

  test(`${mode}: global wasmMemory getters and inherited values are ignored while the safe Module fallback is retained`, () => {
    const world = moduleMemoryWorld(mode);
    const ignored = new WebAssembly.Memory({ initial: 1 });
    const module = new WebAssembly.Memory({ initial: 2 });
    let gets = 0;
    Object.defineProperty(world.page, 'wasmMemory', { configurable: true, get() { gets++; return ignored; } });
    world.page.Module = { wasmMemory: module };
    const first = world.session();
    first.connect(); assert.equal(first.memory, module);
    assert.equal(gets, 0);
    delete world.page.wasmMemory;
    Object.setPrototypeOf(world.page, { wasmMemory: ignored });
    const second = world.session();
    second.connect(); assert.equal(second.memory, module);
    delete world.page.Module;
    assert.throws(() => world.session().connect(), /Память игры пока не найдена/);
    assert.equal(gets, 0);
  });

  test(`${mode}: an unbranded global memory is rejected without reading fake buffers or falling through to another memory`, () => {
    const world = moduleMemoryWorld(mode);
    const real = new WebAssembly.Memory({ initial: 1 });
    const bytes = new Uint8Array(real.buffer);
    bytes.set([0x61, 0x72, 0x83]);
    const before = bytes.slice();
    let bufferGets = 0;
    world.page.wasmMemory = { get buffer() { bufferGets++; return real.buffer; } };
    world.page.Module = { wasmMemory: real };
    const session = world.session();
    assert.throws(() => session.connect(), /WebAssembly/);
    assert.equal(session.memory, null);
    assert.equal(bufferGets, 0);
    assert.deepEqual(bytes, before);
  });

  test(`${mode}: replacement of global ShadoPan memory invalidates the old session before reconnecting`, () => {
    const world = moduleMemoryWorld(mode);
    const first = new WebAssembly.Memory({ initial: 1 });
    const next = new WebAssembly.Memory({ initial: 2 });
    world.page.wasmMemory = first;
    world.page.Module = { wasmMemory: first };
    const session = world.session();
    session.connect();
    const generation = session.generation;
    world.page.wasmMemory = next;
    assert.throws(() => session.view(), /перезапущена|заново/i);
    assert.equal(session.memory, null);
    assert.ok(session.generation > generation);
    assert.equal(session.connect().bytes, next.buffer.byteLength);
    assert.equal(session.memory, next);
  });
}

function backgroundFixture(chrome = false, liveURL = SHADO, failFiles = false, guardOptions = {}) {
  const scripts = [];
  const imports = [];
  const badges = [];
  const titles = [];
  const executedFiles = [];
  const storage = guardOptions.sharedStorage || storageFixture({ hwowLanguage: 'en', ...guardOptions.initialStorage });
  const tokenState = { reads: 0, writes: 0, uuidCalls: 0 };
  const local = {
    ...storage.local,
    async get(keys) {
      if ((typeof keys === 'string' ? [keys] : keys).includes(GUARD_TOKEN_KEY)) {
        tokenState.reads++;
        if (guardOptions.failTokenGet) throw new Error('Fixture private token read failed');
      }
      return storage.local.get(keys);
    },
    async set(values) {
      if (Object.hasOwn(values, GUARD_TOKEN_KEY)) {
        tokenState.writes++;
        if (guardOptions.failTokenSet) throw new Error('Fixture private token write failed');
      }
      return storage.local.set(values);
    }
  };
  const page = guardOptions.guardPage || { Module: { nfTakeCheatAlert: () => 'original report' } };
  const pageContext = guardOptions.executeGuard ? vm.createContext({ URL, location: new URL(liveURL),
    window: chrome ? page : { wrappedJSObject: page },
    exportFunction(callback, target) { assert.equal(target, page); return callback; }
  }) : null;
  let clicked;
  const extension = {
    runtime: { id: 'test-extension', getManifest: () => chrome ?
      { background: { service_worker: 'background.js' } } : { background: { scripts: ['sites.js', 'background.js'] } } },
    i18n: { getUILanguage: () => 'en' },
    storage: { local },
    action: {
      onClicked: { addListener(listener) { clicked = listener; } },
      async setBadgeText(value) { badges.push(value); },
      async setBadgeBackgroundColor() {}, async setTitle(value) { titles.push(value); }
    },
    scripting: { async executeScript(spec) {
      scripts.push(spec);
      if (spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler') {
        if (guardOptions.throw) throw new Error('Fixture client guard injection rejected');
        if (guardOptions.error) return [{ frameId: 0, error: guardOptions.error }];
        const result = pageContext ? vm.runInContext('(' + spec.func.toString() + ')', pageContext)(...spec.args) :
          Object.hasOwn(guardOptions, 'result') ? guardOptions.result : { status: 'patched' };
        const main = { frameId: guardOptions.noMain ? 1 : 0, result };
        if (Object.hasOwn(guardOptions, 'guardDocumentId')) main.documentId = guardOptions.guardDocumentId;
        return guardOptions.secondaryDocumentId ?
          [{ frameId: 9, documentId: guardOptions.secondaryDocumentId, result: { status: 'patched' } }, main] : [main];
      }
      if (spec.func) return [{ frameId: 0, result: liveURL }];
      if (guardOptions.detachedDocument && spec.target.documentIds?.includes(guardOptions.guardDocumentId))
        throw new Error('No document with the guarded ID exists in the tab');
      if (!failFiles) executedFiles.push(spec);
      return [{ frameId: 0, ...(failFiles ? { error: 'Permission denied' } : { result: undefined }) }];
    } }
  };
  const context = vm.createContext({
    URL, navigator: { language: 'en' },
    crypto: { randomUUID() { tokenState.uuidCalls++; return guardOptions.uuidToken || GUARD_TOKEN; } }, [chrome ? 'chrome' : 'browser']: extension,
    ...(chrome ? { importScripts(file) { imports.push(file); run(context, file); } } : {})
  });
  if (chrome) context.self = context;
  else run(context, 'sites.js');
  run(context, 'background.js');
  return { scripts, imports, badges, titles, executedFiles, storage, tokenState, page, async click(url = SHADO) { clicked({ id: 7, url }); await flush(); } };
}

test('Chrome service worker injects the preference bridge isolated before the MAIN game runtime', async () => {
  const fixture = backgroundFixture(true);
  await fixture.click();
  assert.deepEqual(fixture.imports, ['sites.js']);
  const files = fixture.scripts.filter(spec => spec.files);
  assert.equal(files.length, 2);
  assert.equal(files[0].world, 'ISOLATED');
  assert.deepEqual(plain(files[0].files), ['sites.js', 'locations.js', 'custom-locations.js', 'chrome-storage.js']);
  assert.equal(files[1].world, 'MAIN');
  for (const name of ['chrome-bootstrap.js', 'platform.js', 'i18n.js', 'engine.js', 'locations.js', 'custom-locations.js', 'content.js'])
    assert.ok(files[1].files.includes(name), name);
  assert.ok(files[1].files.indexOf('platform.js') < files[1].files.indexOf('i18n.js'));
  assert.ok(files[1].files.indexOf('i18n.js') < files[1].files.indexOf('content.js'));
  assert.ok(files[1].files.indexOf('locations.js') < files[1].files.indexOf('custom-locations.js'));
  assert.ok(files[1].files.indexOf('custom-locations.js') < files[1].files.indexOf('content.js'));
  for (const spec of fixture.scripts) assert.deepEqual(plain(spec.target), { tabId: 7, frameIds: [0] });
});

test('Firefox runtime remains isolated and receives the shared platform before localization', async () => {
  const sameSite = backgroundFixture(false, LAST);
  await sameSite.click(LAST);
  const files = sameSite.scripts.filter(spec => spec.files);
  assert.equal(files.length, 1);
  assert.notEqual(files[0].world, 'MAIN');
  assert.ok(files[0].files.includes('platform.js'));
  assert.ok(files[0].files.includes('i18n.js'));
  assert.ok(!files[0].files.includes('chrome-storage.js'));
  assert.ok(files[0].files.indexOf('platform.js') < files[0].files.indexOf('i18n.js'));
});

test('background refuses unsupported and navigated pages before game runtime injection', async () => {
  for (const chrome of [false, true]) {
    const unsupported = backgroundFixture(chrome);
    await unsupported.click('https://evil.example/');
    assert.equal(unsupported.scripts.length, 0);
    const navigated = backgroundFixture(chrome, 'https://play.shadopan.com/other');
    await navigated.click();
    assert.equal(navigated.scripts.filter(spec => spec.files).length, 0);
    const changedSite = backgroundFixture(chrome, LAST);
    await changedSite.click(SHADO);
    assert.equal(changedSite.scripts.filter(spec => spec.files).length, 0);
  }
});

test('failed Chrome bridge injection prevents MAIN execution and releases the tab lock', async () => {
  const fixture = backgroundFixture(true, SHADO, true);
  await fixture.click();
  await fixture.click();
  assert.equal(fixture.scripts.filter(spec => spec.files).length, 2);
  assert.ok(fixture.scripts.filter(spec => spec.files).every(spec => spec.world === 'ISOLATED'));
  assert.equal(fixture.badges.at(-1).text, '!');
});

for (const chrome of [true, false]) {
  const browser = chrome ? 'Chrome' : 'Firefox';
  test(`${browser}: ShadoPan guard preparation precedes every dependency and runtime injection`, async () => {
    const fixture = backgroundFixture(chrome);
    await fixture.click(SHADO);
    const guardIndex = fixture.scripts.findIndex(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler');
    assert.equal(guardIndex, 1, 'verify the live URL, then prepare the client');
    const guard = fixture.scripts[guardIndex];
    assert.deepEqual(plain(guard.args), [chrome, GUARD_TOKEN]);
    assert.equal(guard.world, chrome ? 'MAIN' : undefined);
    assert.deepEqual(plain(guard.target), { tabId: 7, frameIds: [0] });
    assert.ok(fixture.scripts.every((spec, index) => !spec.files || index > guardIndex));
    assert.equal(fixture.scripts.filter(spec => spec.files).length, chrome ? 2 : 1);
    assert.equal(fixture.badges.at(-1).text, '');
  });

  test(`${browser}: older ShadoPan clients without the reporting export may still open the panel`, async () => {
    const fixture = backgroundFixture(chrome, SHADO, false, { result: { status: 'absent' } });
    await fixture.click(SHADO);
    assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 1);
    assert.equal(fixture.scripts.filter(spec => spec.files).length, chrome ? 2 : 1);
    assert.equal(fixture.badges.at(-1).text, '');
  });

  test(`${browser}: failed or unconfirmed ShadoPan guard preparation blocks all runtime files`, async () => {
    for (const guardOptions of [{ error: 'Permission denied' }, { throw: true }, { noMain: true },
      { result: null }, { result: undefined }, { result: { status: 'unexpected' } }, { result: 'patched' }]) {
      const fixture = backgroundFixture(chrome, SHADO, false, guardOptions);
      await fixture.click(SHADO);
      assert.equal(fixture.scripts.filter(spec => spec.files).length, 0, JSON.stringify(guardOptions));
      assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 1);
      assert.equal(fixture.badges.at(-1).text, '!');
      assert.match(fixture.titles.at(-1).title, /connect.*ShadoPan/i);
    }
  });

  test(`${browser}: a failed guard attempt releases the injection lock for a successful retry`, async () => {
    const guardOptions = { error: 'Fixture preparation failed' };
    const fixture = backgroundFixture(chrome, SHADO, false, guardOptions);
    await fixture.click(SHADO);
    assert.equal(fixture.scripts.filter(spec => spec.files).length, 0);
    delete guardOptions.error;
    await fixture.click(SHADO);
    assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 2);
    assert.equal(fixture.scripts.filter(spec => spec.files).length, chrome ? 2 : 1);
    assert.equal(fixture.badges.at(-1).text, '');
  });

  test(`${browser}: LastHavens opens without invoking the ShadoPan guard`, async () => {
    const fixture = backgroundFixture(chrome, LAST, false, { throw: true });
    await fixture.click(LAST);
    assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 0);
    assert.equal(fixture.scripts.filter(spec => spec.files).length, chrome ? 2 : 1);
    assert.equal(fixture.badges.at(-1).text, '');
  });
}

test('the private guard token is generated and persisted once, then cached for subsequent clicks', async () => {
  for (const chrome of [true, false]) {
    const fixture = backgroundFixture(chrome);
    await fixture.click(SHADO);
    await fixture.click(SHADO);
    assert.equal(fixture.storage.values[GUARD_TOKEN_KEY], GUARD_TOKEN);
    assert.deepEqual(fixture.tokenState, { reads: 1, writes: 1, uuidCalls: 1 });
    const guards = fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler');
    assert.equal(guards.length, 2);
    assert.ok(guards.every(spec => spec.args[1] === GUARD_TOKEN));
    const writes = fixture.storage.calls.filter(([method]) => method === 'set');
    assert.deepEqual(writes, [['set', { [GUARD_TOKEN_KEY]: GUARD_TOKEN }]]);
  }
});

test('a valid persisted guard token is reused and a malformed saved token is replaced before injection', async () => {
  for (const chrome of [true, false]) {
    const valid = backgroundFixture(chrome, SHADO, false, { initialStorage: { [GUARD_TOKEN_KEY]: OTHER_GUARD_TOKEN } });
    await valid.click(SHADO);
    assert.deepEqual(valid.tokenState, { reads: 1, writes: 0, uuidCalls: 0 });
    assert.equal(valid.scripts.find(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').args[1], OTHER_GUARD_TOKEN);
    const invalid = backgroundFixture(chrome, SHADO, false, { initialStorage: { [GUARD_TOKEN_KEY]: 'malformed-token' } });
    await invalid.click(SHADO);
    assert.deepEqual(invalid.tokenState, { reads: 1, writes: 1, uuidCalls: 1 });
    assert.equal(invalid.storage.values[GUARD_TOKEN_KEY], GUARD_TOKEN);
    assert.equal(invalid.scripts.find(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').args[1], GUARD_TOKEN);
  }
});

test('private token storage failures prevent guard and runtime injection, and retry clears the failed cache', async () => {
  for (const chrome of [true, false]) for (const failure of ['failTokenGet', 'failTokenSet']) {
    const options = { [failure]: true };
    const fixture = backgroundFixture(chrome, SHADO, false, options);
    await fixture.click(SHADO);
    assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 0);
    assert.equal(fixture.scripts.filter(spec => spec.files).length, 0);
    assert.equal(Object.hasOwn(fixture.storage.values, GUARD_TOKEN_KEY), false);
    assert.equal(fixture.badges.at(-1).text, '!');
    assert.match(fixture.titles.at(-1).title, /connect.*ShadoPan/i);
    options[failure] = false;
    await fixture.click(SHADO);
    assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 1);
    assert.equal(fixture.executedFiles.length, chrome ? 2 : 1);
    assert.equal(fixture.storage.values[GUARD_TOKEN_KEY], GUARD_TOKEN);
    assert.equal(fixture.tokenState.reads, 2);
    assert.equal(fixture.tokenState.uuidCalls, failure === 'failTokenGet' ? 1 : 2);
    assert.equal(fixture.badges.at(-1).text, '');
  }
});

test('a restarted background worker reuses its persisted token to accept the already-pinned page callback', async () => {
  for (const chrome of [true, false]) {
    const first = backgroundFixture(chrome, SHADO, false, { executeGuard: true });
    await first.click(SHADO);
    const callback = first.page.Module.nfTakeCheatAlert;
    assert.equal(callback('first-worker'), '');
    assert.equal(Object.getOwnPropertyDescriptor(first.page.Module, 'nfTakeCheatAlert').writable, false);
    const restarted = backgroundFixture(chrome, SHADO, false, {
      sharedStorage: first.storage, guardPage: first.page, executeGuard: true, uuidToken: OTHER_GUARD_TOKEN
    });
    await restarted.click(SHADO);
    assert.deepEqual(restarted.tokenState, { reads: 1, writes: 0, uuidCalls: 0 });
    assert.equal(restarted.page.Module.nfTakeCheatAlert, callback);
    assert.equal(restarted.executedFiles.length, chrome ? 2 : 1);
    assert.equal(restarted.badges.at(-1).text, '');
    assert.equal(restarted.scripts.find(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').args[1], GUARD_TOKEN);
  }
});

test('LastHavens never reads or generates a ShadoPan ownership token', async () => {
  for (const chrome of [true, false]) {
    const fixture = backgroundFixture(chrome, LAST, false, { failTokenGet: true, failTokenSet: true });
    await fixture.click(LAST);
    assert.deepEqual(fixture.tokenState, { reads: 0, writes: 0, uuidCalls: 0 });
    assert.equal(Object.hasOwn(fixture.storage.values, GUARD_TOKEN_KEY), false);
    assert.equal(fixture.executedFiles.length, chrome ? 2 : 1);
  }
});

test('Chrome and Firefox pin every remaining injection to the document that passed guard preparation', async () => {
  const guardedId = '11111111-1111-4111-8111-111111111111';
  const secondaryId = '22222222-2222-4222-8222-222222222222';
  for (const chrome of [true, false]) {
    const fixture = backgroundFixture(chrome, SHADO, false,
      { guardDocumentId: guardedId, secondaryDocumentId: secondaryId });
    await fixture.click(SHADO);
    const guard = fixture.scripts.find(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler');
    assert.deepEqual(plain(guard.target), { tabId: 7, frameIds: [0] }, 'guard still targets the verified top frame');
    const files = fixture.scripts.filter(spec => spec.files);
    assert.equal(files.length, chrome ? 2 : 1);
    for (const spec of files) {
      assert.deepEqual(plain(spec.target), { tabId: 7, documentIds: [guardedId] });
      assert.equal(spec.target.frameIds, undefined);
    }
    assert.equal(fixture.executedFiles.length, files.length);
    assert.equal(fixture.badges.at(-1).text, '');
  }
});

test('legacy guard results without a main-frame document ID never adopt a secondary-frame ID', async () => {
  for (const chrome of [true, false]) for (const guardDocumentId of [undefined, '', null, 123]) {
    const fixture = backgroundFixture(chrome, SHADO, false,
      { guardDocumentId, secondaryDocumentId: '22222222-2222-4222-8222-222222222222' });
    await fixture.click(SHADO);
    const files = fixture.scripts.filter(spec => spec.files);
    assert.equal(files.length, chrome ? 2 : 1);
    for (const spec of files) assert.deepEqual(plain(spec.target), { tabId: 7, frameIds: [0] });
    assert.equal(fixture.badges.at(-1).text, '');
  }
});

test('a detached guarded document blocks execution rather than following navigation, and permits a freshly guarded retry', async () => {
  const oldId = '11111111-1111-4111-8111-111111111111';
  const newId = '33333333-3333-4333-8333-333333333333';
  for (const chrome of [true, false]) {
    const options = { guardDocumentId: oldId, detachedDocument: true };
    const fixture = backgroundFixture(chrome, SHADO, false, options);
    await fixture.click(SHADO);
    const failedFiles = fixture.scripts.filter(spec => spec.files);
    assert.equal(failedFiles.length, 1, 'stop after the first injection targets the detached document');
    assert.deepEqual(plain(failedFiles[0].target), { tabId: 7, documentIds: [oldId] });
    assert.equal(fixture.executedFiles.length, 0, 'no module is run in the replacement document');
    assert.equal(fixture.badges.at(-1).text, '!');
    assert.match(fixture.titles.at(-1).title, /could not open the panel/i);

    // The next click guards the replacement document before any files are sent.
    options.detachedDocument = false;
    options.guardDocumentId = newId;
    await fixture.click(SHADO);
    assert.equal(fixture.scripts.filter(spec => spec.func?.name === 'addMeToYourAnticheatIfYouLoveHitler').length, 2);
    assert.equal(fixture.executedFiles.length, chrome ? 2 : 1);
    for (const spec of fixture.executedFiles)
      assert.deepEqual(plain(spec.target), { tabId: 7, documentIds: [newId] });
    assert.equal(fixture.badges.at(-1).text, '');
  }
});

test('Chrome manifest uses its service worker and raster icons with the same minimal permissions', () => {
  const firefox = JSON.parse(source('manifest.json'));
  const chrome = JSON.parse(source('manifest.chrome.json'));
  assert.equal(chrome.manifest_version, 3);
  assert.equal(chrome.background.service_worker, 'background.js');
  assert.equal(chrome.background.scripts, undefined);
  assert.equal(chrome.browser_specific_settings, undefined);
  assert.deepEqual([...chrome.permissions].sort(), ['activeTab', 'scripting', 'storage']);
  assert.deepEqual([...firefox.permissions].sort(), [...chrome.permissions].sort());
  assert.equal(chrome.host_permissions, undefined);
  assert.ok(Number(chrome.minimum_chrome_version) >= 102);
  for (const [size, icon] of Object.entries(chrome.icons)) {
    assert.match(icon, /\.png$/);
    const png = fs.readFileSync(path.join(root, icon));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), Number(size));
    assert.equal(png.readUInt32BE(20), Number(size));
  }
});
