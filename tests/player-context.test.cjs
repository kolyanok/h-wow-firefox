'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const api = require('../player-context.js');
const PROFILE = 'lasthavens-wotlk-layout-v1';
const source = fs.readFileSync(path.resolve(__dirname, '../player-context.js'), 'utf8');
const sitesSource = fs.readFileSync(path.resolve(__dirname, '../sites.js'), 'utf8');

function pageFixture() {
  return { PThread: { pthreads: { 4096: {}, 8192: {} } }, wowDebugRing: [0x300000, 4096] };
}
function browser(extra = {}, url = 'https://lasthavens.com/play') {
  const context = vm.createContext({ URL, location: { href: url }, ...extra });
  vm.runInContext(sitesSource, context);
  vm.runInContext(source, context);
  return context;
}
function accessor(object, name, callback) {
  Object.defineProperty(object, name, { configurable: true, get: callback });
}

test('reads a bounded immutable copy of the published addresses without inspecting workers', () => {
  const page = pageFixture();
  let workerReads = 0;
  accessor(page.PThread.pthreads[4096], 'pthread_ptr', () => { workerReads++; throw new Error('worker read'); });
  const beforeRing = [...page.wowDebugRing];
  const result = api.read(PROFILE, page);
  assert.deepEqual(result, { threadPointers: [4096, 8192], debugRingAddress: 0x300000, debugRingSize: 4096 });
  assert.equal(workerReads, 0);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.threadPointers), true);
  assert.throws(() => result.threadPointers.push(12288), TypeError);
  assert.throws(() => { result.debugRingAddress = 0; }, TypeError);
  assert.deepEqual(page.wowDebugRing, beforeRing);
  assert.equal(Object.isFrozen(page.wowDebugRing), false);
  assert.equal(Object.isFrozen(page.PThread.pthreads), false);
});

test('missing loader metadata and unrelated profiles provide no context', () => {
  for (const page of [null, {}, { PThread: {} }, { wowDebugRing: [4096, 1] },
    { PThread: {}, wowDebugRing: [4096, 1] }])
    assert.equal(api.read(PROFILE, page), null);
  assert.equal(api.read('shadopan-mop-layout-v1', pageFixture()), null);
  assert.equal(api.read('unknown', pageFixture()), null);
  assert.equal(api.read({}, pageFixture()), null);
  assert.equal(api.read(PROFILE), null, 'Node has no browser page');
});

test('metadata accessors at every traversed level are rejected without invocation', () => {
  const mutations = [
    page => accessor(page, 'PThread', () => { throw new Error('invoked'); }),
    page => accessor(page, 'wowDebugRing', () => { throw new Error('invoked'); }),
    page => accessor(page.PThread, 'pthreads', () => { throw new Error('invoked'); }),
    page => accessor(page.PThread.pthreads, '4096', () => { throw new Error('invoked'); }),
    page => accessor(page.wowDebugRing, '0', () => { throw new Error('invoked'); }),
    page => accessor(page.wowDebugRing, '1', () => { throw new Error('invoked'); })
  ];
  for (const change of mutations) {
    const page = pageFixture();
    change(page);
    assert.throws(() => api.read(PROFILE, page), /Список потоков клиента не подтверждён/);
  }
});

test('inherited metadata and inherited worker entries are not discovery authority', () => {
  const actual = pageFixture();
  assert.equal(api.read(PROFILE, Object.create(actual)), null);
  actual.PThread.pthreads = Object.assign(Object.create({ 12288: {} }), { 4096: {} });
  assert.deepEqual(api.read(PROFILE, actual).threadPointers, [4096]);
  delete actual.PThread.pthreads[4096];
  assert.deepEqual(api.read(PROFILE, actual).threadPointers, []);
  actual.PThread = Object.create({ pthreads: {} });
  assert.equal(api.read(PROFILE, actual), null);
});

test('noncanonical, out-of-range, unaligned or excessive worker pointer keys are rejected', () => {
  for (const key of ['0', '-4', '4097', '04096', '4.0', '1e4', '4294967296', '999999999999', 'other', Symbol('thread')]) {
    const page = pageFixture();
    page.PThread.pthreads = { [key]: {} };
    assert.throws(() => api.read(PROFILE, page), /Список потоков/);
  }
  const page = pageFixture();
  page.PThread.pthreads = Object.fromEntries(Array.from({ length: 257 }, (_, index) => [(index + 1) * 4, {}]));
  assert.throws(() => api.read(PROFILE, page), /допустимый размер/);
  delete page.PThread.pthreads[1028];
  assert.equal(api.read(PROFILE, page).threadPointers.length, 256);
});

test('malformed containers and debug ring sizes or address arithmetic are rejected', () => {
  for (const value of [null, undefined, 3, 'object', [], () => {}]) {
    const page = pageFixture(); page.PThread = value;
    assert.throws(() => api.read(PROFILE, page), /Список потоков/);
    const nested = pageFixture(); nested.PThread.pthreads = value;
    assert.throws(() => api.read(PROFILE, nested), /Список потоков/);
  }
  for (const ring of [null, {}, [4096], [4096, 1, 2], [0, 1], [4097, 1],
    [-4, 1], [Infinity, 1], [4096, 0], [4096, -1], [4096, 1.5],
    [4096, NaN], [4096, 65537], [0xfffffffc, 1], ['4096', 1], [4096, '1']]) {
    const page = pageFixture(); page.wowDebugRing = ring;
    assert.throws(() => api.read(PROFILE, page), /Список потоков/);
  }
  const page = pageFixture(); page.wowDebugRing = [4096, 65536];
  assert.equal(api.read(PROFILE, page).debugRingSize, 65536);
});

test('Firefox reads waived page metadata and Chrome MAIN uses its explicitly marked page', () => {
  const page = pageFixture();
  const firefox = browser({ window: { wrappedJSObject: page }, BlockMeIfYouAreANazi: { mainWorld: false } });
  assert.deepEqual(JSON.parse(JSON.stringify(firefox.HWoWPlayerContext.read(PROFILE))), api.read(PROFILE, page));
  const chrome = pageFixture();
  accessor(chrome, 'wrappedJSObject', () => { throw new Error('page waiver getter'); });
  const main = browser({ window: chrome, BlockMeIfYouAreANazi: { mainWorld: true } });
  assert.deepEqual(JSON.parse(JSON.stringify(main.HWoWPlayerContext.read(PROFILE))), api.read(PROFILE, page));
  const unmarked = browser({ window: pageFixture() });
  assert.equal(unmarked.HWoWPlayerContext.read(PROFILE), null);
  const irrelevant = browser({ window: Object.defineProperty({}, 'wrappedJSObject', {
    get() { throw new Error('unrelated page access'); }
  }) });
  assert.equal(irrelevant.HWoWPlayerContext.read('shadopan-mop-layout-v1'), null);
});

test('unsupported pages install no helper and route changes stop existing metadata access', () => {
  const unsupported = browser({ window: { wrappedJSObject: pageFixture() } }, 'https://example.com/play');
  assert.equal(unsupported.HWoWPlayerContext, undefined);
  const context = browser({ window: { wrappedJSObject: pageFixture() } });
  const first = context.HWoWPlayerContext;
  vm.runInContext(source, context);
  assert.equal(context.HWoWPlayerContext, first);
  context.location.href = 'https://lasthavens.com/account';
  assert.equal(first.read(PROFILE), null);
});
