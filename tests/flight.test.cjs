'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { Session } = require(path.resolve(__dirname, '../engine.js'));
const flightPath = path.resolve(__dirname, '../flight.js');
const flight = require(flightPath);
const api = flight.createForTests(-88);
const BUILD = 'a22f80cc8c';
const GUID = '0x1122334455667788';
const ROW = 8192;
const DESCRIPTOR = ROW + 4320;
const FLAGS = ROW - 88;
const CAN_FLY = 0x01000000;
const FLYING = 0x02000000;
const MASK = CAN_FLY | FLYING;
const TRANSPORT = 0x200;
const bytes = mem => Buffer.from(new Uint8Array(mem.buffer));
const flags = mem => new DataView(mem.buffer).getUint32(FLAGS, true);
const setFlags = (mem, value) => new DataView(mem.buffer).setUint32(FLAGS, value >>> 0, true);

function makeMemory(shared = false, initialFlags = 1) {
  const mem = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(mem.buffer);
  [2.5, 14, 4.5, 4.722222, 2.5, 14, 4.5, Math.PI, 3.14].forEach((value, index) =>
    view.setFloat32(ROW + index * 4, value, true));
  view.setUint32(ROW - 2064, DESCRIPTOR, true);
  view.setUint32(ROW - 104, DESCRIPTOR, true);
  view.setBigUint64(ROW - 2024, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + 8, 25, true);
  view.setFloat32(DESCRIPTOR + 16, 1, true);
  for (const offset of [-128, -68])
    [-4844.125, -868.5, 501.75].forEach((value, index) =>
      view.setFloat32(ROW + offset + index * 4, value, true));
  view.setFloat32(ROW - 56, 1.5, true);
  view.setFloat32(ROW - 112, 1.5, true);
  view.setUint32(ROW - 76, 0x80000000, true);
  setFlags(mem, initialFlags);
  return mem;
}

async function fixture(shared = false, initialFlags = 1) {
  const mem = makeMemory(shared, initialFlags);
  let current = mem;
  const session = new Session(() => current);
  session.connect();
  await session.scan({ guid: GUID });
  return { mem, session, replace: next => { current = next; } };
}

test('verified runtime reads R-76; null profiles fail closed and browser API exposes no override', async () => {
  const { mem, session } = await fixture();
  new DataView(mem.buffer).setUint32(ROW - 76, 0x80000000, true);
  const before = bytes(mem);
  const controller = flight.prepare(session, GUID, BUILD);
  assert.equal(controller.readFlags(), 0x80000000);
  assert.equal(controller.active, false);
  assert.throws(() => flight.createForTests(null).prepare(session, GUID, BUILD), /ещё не проверено/);
  assert.deepEqual(bytes(mem), before);
  const browser = vm.createContext({ URL, location: { href: 'https://lasthavens.com/play', origin: 'https://lasthavens.com', pathname: '/play' } });
  for (const file of ['sites.js', 'profiles.js', 'profile-diagnostics.js', 'compatibility.js'])
    vm.runInContext(fs.readFileSync(path.join(path.dirname(flightPath), file), 'utf8'), browser);
  vm.runInContext(fs.readFileSync(flightPath, 'utf8'), browser);
  assert.deepEqual(Object.keys(browser.HWoWFlight), ['prepare']);
  assert.equal(browser.HWoWFlight.createForTests, undefined);
  assert.equal(browser.HWoWFlight.prepare(session, GUID, BUILD).readFlags(), 0x80000000);
  assert.deepEqual(bytes(mem), before);
});

for (const shared of [false, true]) {
  test(`runtime R-76 preserves unsigned high bit through W/S, landing and disable (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { mem, session } = await fixture(shared);
    const view = new DataView(mem.buffer);
    view.setUint32(ROW - 76, 0x80000000, true);
    const before = bytes(mem);
    const controller = flight.prepare(session, GUID, BUILD);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
      assert.equal(controller.enable().stage, 'active');
      assert.equal(controller.readFlags(), 0x83000000);
      for (const value of [0x83000001, 0x83000002, 0x81000002]) {
        view.setUint32(ROW - 76, value, true);
        t.mock.timers.tick(500);
        assert.equal(controller.active, true);
        assert.equal(controller.readFlags(), value);
      }
      assert.equal(controller.disable().stage, 'disabled');
      assert.equal(controller.readFlags(), 0x80000002);
      assert.equal(controller.active, false);
      const expected = Buffer.from(before);
      expected.writeUInt32LE(0x80000002, ROW - 76);
      assert.deepEqual(bytes(mem), expected);
      t.mock.timers.tick(5000);
      assert.equal(controller.readFlags(), 0x80000002);
    } finally { controller.disable(); }
  });
}

for (const shared of [false, true]) {
  test(`prepare/read only read; enable and disable preserve unrelated movement bits (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { mem, session } = await fixture(shared, 1 | 0x400);
    const before = bytes(mem);
    const controller = api.prepare(session, GUID, BUILD);
    assert.equal(controller.readFlags(), 1 | 0x400);
    assert.equal(controller.active, false);
    assert.deepEqual(bytes(mem), before);
    try {
      assert.equal(controller.enable().stage, 'active');
      assert.equal(flags(mem), MASK | 1 | 0x400);
      setFlags(mem, MASK | 2 | 0x400); // Normal forward/back movement update.
      assert.equal(controller.disable().stage, 'disabled');
      assert.equal(flags(mem), 2 | 0x400);
      assert.equal(new DataView(mem.buffer).getFloat32(ROW + 4, true), 14);
      assert.equal(controller.active, false);
      const after = bytes(mem);
      assert.equal(controller.disable().stage, 'disabled');
      assert.deepEqual(bytes(mem), after);
    } finally { controller.disable(); }
  });
}

test('shared prepare probes atomic reads without CAS and a failed probe cannot write', async () => {
  const { mem, session } = await fixture(true);
  const load = Atomics.load;
  const cas = Atomics.compareExchange;
  let reads = 0, writes = 0;
  Atomics.load = function (...args) {
    if (args[0].buffer === mem.buffer && args[0].byteOffset + args[1] * 4 === FLAGS) reads++;
    return Reflect.apply(load, Atomics, args);
  };
  Atomics.compareExchange = function (...args) { writes++; return Reflect.apply(cas, Atomics, args); };
  try {
    const before = bytes(mem);
    const controller = api.prepare(session, GUID, BUILD);
    assert.equal(reads, 1);
    assert.equal(writes, 0);
    assert.equal(controller.readFlags(), 1);
    assert.equal(reads, 2);
    assert.equal(writes, 0);
    Atomics.load = () => { throw new Error('Denied'); };
    assert.throws(() => api.prepare(session, GUID, BUILD), /чтение флагов|Denied/);
    assert.deepEqual(bytes(mem), before);
  } finally { Atomics.load = load; Atomics.compareExchange = cas; }
});

test('original flight-mask bits are restored without stripping existing permission', async () => {
  for (const originalMask of [0, CAN_FLY]) {
    const { mem, session } = await fixture(true, originalMask | 1);
    const controller = api.prepare(session, GUID, BUILD);
    try {
      assert.equal(controller.enable().stage, 'active');
      setFlags(mem, MASK | 2);
      assert.equal(controller.disable().stage, 'disabled');
      assert.equal(flags(mem), originalMask | 2);
    } finally { controller.disable(); }
  }
});

test('already-native flight is unchanged, unowned and never restored after landing', async t => {
  const { mem, session } = await fixture(true, MASK | 1);
  const controller = api.prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let writes = 0;
  Atomics.compareExchange = function (...args) { writes++; return Reflect.apply(native, Atomics, args); };
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.equal(controller.enable().stage, 'unchanged');
    assert.equal(controller.active, false);
    setFlags(mem, CAN_FLY | 2);
    t.mock.timers.tick(5000);
    assert.equal(controller.disable().stage, 'unchanged');
    assert.equal(flags(mem), CAN_FLY | 2);
    assert.equal(writes, 0);
  } finally { Atomics.compareExchange = native; }
});

test('FLYING without CAN_FLY is rejected so an old landing flag cannot be reinstated', async () => {
  const { mem, session } = await fixture(true, FLYING | 1);
  const before = bytes(mem);
  const controller = api.prepare(session, GUID, BUILD);
  const result = controller.enable();
  assert.equal(result.stage, 'error');
  assert.equal(controller.active, false);
  assert.deepEqual(bytes(mem), before);
});

test('transport prevents enabling and no gravity flag is substituted', async () => {
  const { mem, session } = await fixture(true, TRANSPORT | 1);
  const before = bytes(mem);
  const controller = api.prepare(session, GUID, BUILD);
  const result = controller.enable();
  assert.equal(result.stage, 'error');
  assert.match(result.message, /транспорта/);
  assert.equal(controller.active, false);
  assert.deepEqual(bytes(mem), before);
});

test('enable is one CAS attempt and does not overwrite concurrent movement updates', async () => {
  const { mem, session } = await fixture(true);
  const controller = api.prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let attempts = 0;
  Atomics.compareExchange = function (...args) {
    attempts++;
    setFlags(mem, 2 | TRANSPORT);
    return Reflect.apply(native, Atomics, args);
  };
  try {
    assert.equal(controller.enable().stage, 'server_changed');
    assert.equal(attempts, 1);
    assert.equal(flags(mem), 2 | TRANSPORT);
    assert.equal(controller.active, false);
  } finally { Atomics.compareExchange = native; }
});

test('landing clears FLYING without disabling CAN_FLY or causing monitor writes', async t => {
  const { mem, session } = await fixture(true);
  const controller = api.prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let writes = 0;
  Atomics.compareExchange = function (...args) { writes++; return Reflect.apply(native, Atomics, args); };
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.equal(controller.enable().stage, 'active');
    assert.equal(writes, 1);
    setFlags(mem, CAN_FLY | 2);
    for (let i = 0; i < 12; i++) t.mock.timers.tick(500);
    assert.equal(controller.active, true);
    assert.equal(flags(mem), CAN_FLY | 2);
    assert.equal(writes, 1);
    assert.equal(controller.disable().stage, 'disabled');
    assert.equal(flags(mem), 2);
    assert.equal(writes, 2);
    t.mock.timers.tick(5000);
    assert.equal(writes, 2);
  } finally { controller.disable(); Atomics.compareExchange = native; }
});

test('monitor preserves game revocation and releases ownership without reapplication', async t => {
  const { mem, session } = await fixture();
  const controller = api.prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const statuses = [];
  let next;
  try {
    controller.enable({ onStatus: value => statuses.push(value.stage) });
    setFlags(mem, 2);
    t.mock.timers.tick(500);
    assert.equal(controller.active, false);
    assert.deepEqual(statuses, ['active', 'server_changed']);
    t.mock.timers.tick(5000);
    assert.equal(flags(mem), 2);
    assert.equal(controller.disable().stage, 'server_changed');
    next = api.prepare(session, GUID, BUILD);
    assert.equal(next.enable().stage, 'active');
    assert.equal(next.disable().stage, 'disabled');
    assert.equal(flags(mem), 2);
  } finally { controller.disable(); if (next) next.disable(); }
});

test('immediate disable cannot re-grant permission removed by the game before monitor tick', async () => {
  const { mem, session } = await fixture(true, CAN_FLY | 1);
  const controller = api.prepare(session, GUID, BUILD);
  try {
    controller.enable();
    setFlags(mem, FLYING | 2);
    assert.equal(controller.disable().stage, 'server_changed');
    assert.equal(flags(mem), FLYING | 2);
    assert.equal(controller.active, false);
  } finally { controller.disable(); }
});

test('disable retries use fresh unrelated bits and preserve a concurrent direction change', async () => {
  const { mem, session } = await fixture(true);
  const controller = api.prepare(session, GUID, BUILD);
  controller.enable();
  setFlags(mem, MASK | 2);
  const native = Atomics.compareExchange;
  let attempts = 0;
  Atomics.compareExchange = function (...args) {
    if (++attempts === 1) setFlags(mem, MASK | 4);
    return Reflect.apply(native, Atomics, args);
  };
  try {
    assert.equal(controller.disable().stage, 'disabled');
    assert.equal(attempts, 2);
    assert.equal(flags(mem), 4);
  } finally { Atomics.compareExchange = native; controller.disable(); }
});

test('bounded retry exhaustion retains control and lock until a later disable succeeds', async t => {
  const { mem, session } = await fixture(true);
  const controller = api.prepare(session, GUID, BUILD);
  const other = api.prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  controller.enable();
  const native = Atomics.compareExchange;
  let attempts = 0;
  Atomics.compareExchange = function (...args) {
    attempts++;
    setFlags(mem, flags(mem) ^ 1);
    return Reflect.apply(native, Atomics, args);
  };
  try {
    assert.equal(controller.disable().stage, 'unconfirmed');
    assert.equal(attempts, 4);
    assert.equal(controller.active, true);
    assert.equal(other.enable().stage, 'error');
    assert.equal(flags(mem) & MASK, MASK);
  } finally { Atomics.compareExchange = native; }
  try {
    t.mock.timers.tick(500);
    assert.equal(controller.active, true);
    assert.equal(controller.disable().stage, 'disabled');
    assert.equal(other.enable().stage, 'active');
    other.disable();
    t.mock.timers.tick(5000);
    assert.equal(controller.active, false);
    assert.equal(other.active, false);
  } finally { controller.disable(); other.disable(); }
});

test('identity loss stops the monitor without writing stale flags, then releases the lock', async t => {
  const { mem, session } = await fixture();
  const controller = api.prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const statuses = [];
  let next;
  try {
    controller.enable({ onStatus: value => statuses.push(value.stage) });
    new DataView(mem.buffer).setUint32(ROW - 2024, 1, true);
    const changed = bytes(mem);
    t.mock.timers.tick(500);
    assert.equal(controller.active, false);
    assert.deepEqual(statuses, ['active', 'unconfirmed']);
    assert.deepEqual(bytes(mem), changed);
    new DataView(mem.buffer).setBigUint64(ROW - 2024, BigInt(GUID), true);
    setFlags(mem, 1); // Simulate the game restoring a valid baseline later.
    next = api.prepare(session, GUID, BUILD);
    assert.equal(next.enable().stage, 'active');
    next.disable();
  } finally { controller.disable(); if (next) next.disable(); }
});

test('memory replacement stops flight without writes to either memory', async t => {
  const { mem, session, replace } = await fixture(true);
  const controller = api.prepare(session, GUID, BUILD);
  const replacement = makeMemory(true);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    controller.enable();
    const before = bytes(mem);
    const nextBefore = bytes(replacement);
    replace(replacement);
    t.mock.timers.tick(500);
    assert.equal(controller.active, false);
    assert.equal(controller.disable().stage, 'unconfirmed');
    assert.deepEqual(bytes(mem), before);
    assert.deepEqual(bytes(replacement), nextBefore);
  } finally { controller.disable(); }
});

test('flight ignores changing XYZ and run14 while preserving the flags profile', async t => {
  const { mem, session } = await fixture();
  const controller = api.prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    controller.enable();
    const view = new DataView(mem.buffer);
    view.setFloat32(ROW - 68, 1000, true);
    view.setFloat32(ROW - 64, -900, true);
    view.setFloat32(ROW - 60, 1500, true);
    view.setFloat32(ROW - 56, 3, true);
    t.mock.timers.tick(500);
    assert.equal(controller.active, true);
    assert.equal(view.getFloat32(ROW + 4, true), 14);
    assert.equal(controller.disable().stage, 'disabled');
    assert.equal(view.getFloat32(ROW - 60, true), 1500);
  } finally { controller.disable(); }
});

test('disable from the active callback returns the terminal outcome and leaves no timer', async t => {
  const { mem, session } = await fixture(true);
  const before = bytes(mem);
  const controller = api.prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const result = controller.enable({ onStatus: value => {
    if (value.stage === 'active') controller.disable();
  } });
  assert.equal(result.stage, 'disabled');
  assert.equal(controller.active, false);
  t.mock.timers.tick(5000);
  assert.deepEqual(bytes(mem), before);
});

test('throwing UI callback cannot block monitoring or disabling', async t => {
  const { mem, session } = await fixture();
  const controller = api.prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.equal(controller.enable({ onStatus: () => { throw new Error('UI error'); } }).stage, 'active');
    t.mock.timers.tick(500);
    assert.equal(controller.active, true);
    assert.equal(controller.disable().stage, 'disabled');
    assert.equal(flags(mem), 1);
  } finally { controller.disable(); }
});

test('callback disable then attempted re-enable cannot create a second monitor', async t => {
  const { mem, session } = await fixture(true);
  const before = bytes(mem);
  const controller = api.prepare(session, GUID, BUILD);
  const nativeLoad = Atomics.load;
  let reads = 0, nestedEnable, nestedDisable;
  Atomics.load = function (...args) { reads++; return Reflect.apply(nativeLoad, Atomics, args); };
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const handler = value => {
      if (value.stage === 'active') nestedDisable = controller.disable();
      if (value.stage === 'disabled') nestedEnable = controller.enable({ onStatus: handler });
    };
    const result = controller.enable({ onStatus: handler });
    assert.equal(result.stage, 'disabled');
    assert.equal(nestedDisable.stage, 'disabled');
    assert.equal(nestedEnable.stage, 'error');
    assert.equal(controller.active, false);
    const completedReads = reads;
    t.mock.timers.tick(5000);
    assert.equal(reads, completedReads, 'no orphan monitor should remain');
    assert.deepEqual(bytes(mem), before);
  } finally { controller.disable(); Atomics.load = nativeLoad; }
});

test('guards reject wrong build, GUID, descriptor bounds and stale discovery without writes', async () => {
  const { mem, session } = await fixture();
  const before = bytes(mem);
  assert.throws(() => api.prepare(session, GUID, 'wrong-build'), /идентификатор сборки/);
  assert.throws(() => api.prepare(session, '0x1122334455667799', BUILD), /GUID/);
  const controller = api.prepare(session, GUID, BUILD);
  session.cancel();
  assert.equal(controller.enable().stage, 'unconfirmed');
  assert.deepEqual(bytes(mem), before);
  session.report.descriptorCandidates[0].address = '0xfffffffc';
  for (const link of session.report.speedCandidates[0].descriptorLinks) link.descriptorAddress = '0xfffffffc';
  assert.throws(() => api.prepare(session, GUID, BUILD), /недоступна/);
});
