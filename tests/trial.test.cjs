'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Session } = require(path.resolve(__dirname, '../engine.js'));
const { prepare } = require(path.resolve(__dirname, '../trial.js'));

const BUILD = 'a22f80cc8c';
const GUID = '0x1122334455667788';
const ROW = 8192;
const DESCRIPTOR = ROW + 4320;
const RUN = ROW + 4;
const FLIGHT = ROW + 20;
const BASELINE = [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14];
const hex = value => `0x${value.toString(16)}`;
const snapshot = mem => Buffer.from(new Uint8Array(mem.buffer));
const runBits = mem => new DataView(mem.buffer).getUint32(RUN, true);
const flightBits = mem => new DataView(mem.buffer).getUint32(FLIGHT, true);
const speedBits = mem => [runBits(mem), flightBits(mem)];

function makeMemory(shared = false) {
  const mem = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(mem.buffer);
  BASELINE.forEach((value, index) => view.setFloat32(ROW + index * 4, value, true));
  view.setUint32(ROW - 2064, DESCRIPTOR, true);
  view.setUint32(ROW - 104, DESCRIPTOR, true);
  view.setBigUint64(ROW - 2024, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + 8, 25, true);
  view.setUint32(DESCRIPTOR + 12, 0, true);
  view.setFloat32(DESCRIPTOR + 16, 1, true);
  for (const offset of [-128, -68])
    [-4844.11035, -868.42010, 501.91421].forEach((value, index) =>
      view.setFloat32(ROW + offset + index * 4, value, true));
  view.setFloat32(ROW - 56, 1.50606775, true);
  view.setFloat32(ROW - 112, 1.50606775, true);
  view.setUint32(ROW - 76, 0x80000000, true);
  return mem;
}

async function fixture(shared = false) {
  const mem = makeMemory(shared);
  let current = mem;
  const session = new Session(() => current);
  session.connect();
  await session.scan({ guid: GUID });
  return { mem, session, replace: next => { current = next; } };
}

// Simulate an independent game update immediately after a selected successful write.
function afterSuccessfulWrite(mem, shared, offset, expected, replacement, change) {
  let fired = false;
  if (shared) {
    const native = Atomics.compareExchange;
    Atomics.compareExchange = function (word, index, before, after) {
      const previous = Reflect.apply(native, Atomics, arguments);
      if (!fired && word.buffer === mem.buffer && word.byteOffset + index * 4 === offset &&
          before === expected && after === replacement && previous === expected) {
        fired = true;
        change();
      }
      return previous;
    };
    return () => { Atomics.compareExchange = native; };
  }
  const native = DataView.prototype.setUint32;
  DataView.prototype.setUint32 = function (at, value, little) {
    const matches = !fired && this.buffer === mem.buffer && at === offset &&
      value === replacement && this.getUint32(at, little) === expected;
    const result = Reflect.apply(native, this, arguments);
    if (matches) { fired = true; change(); }
    return result;
  };
  return () => { DataView.prototype.setUint32 = native; };
}

for (const shared of [false, true]) {
  test(`prepare only reads memory; short trial restores exact bits (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { mem, session } = await fixture(shared);
    const before = snapshot(mem);
    const controller = prepare(session, GUID, BUILD);
    assert.equal(controller.active, false);
    assert.deepEqual(snapshot(mem), before);
    const observations = [];
    const result = await controller.start({ delayMs: 0, durationMs: 15, onStatus: status => {
      observations.push({ stage: status.stage, active: controller.active, bits: speedBits(mem) });
    } });
    assert.equal(result.stage, 'restored');
    assert.deepEqual(observations, [
      { stage: 'waiting', active: true, bits: [0x40e00000, 0x40e00000] },
      { stage: 'active', active: true, bits: [0x41600000, 0x41600000] },
      { stage: 'restored', active: false, bits: [0x40e00000, 0x40e00000] }
    ]);
    assert.equal(controller.active, false);
    assert.equal(controller.stop(), result);
    assert.deepEqual(snapshot(mem), before);
  });

  test(`server overwrite is preserved bit-for-bit (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { mem, session } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    const changedBits = 0x7fc12345;
    const result = await controller.start({ delayMs: 0, durationMs: 15, onStatus: status => {
      if (status.stage === 'active') new DataView(mem.buffer).setUint32(RUN, changedBits, true);
    } });
    assert.equal(result.stage, 'server_changed');
    assert.equal(runBits(mem), changedBits);
    assert.equal(flightBits(mem), 0x40e00000, 'the untouched counterpart is restored');
    assert.equal(controller.active, false);
  });
}

test('shared prepare probes both words without CAS; activation and restoration use one CAS per field', async () => {
  const { mem, session } = await fixture(true);
  const realLoad = Atomics.load;
  const realCAS = Atomics.compareExchange;
  const loads = new Map([[RUN, 0], [FLIGHT, 0]]);
  const calls = [];
  Atomics.load = function (...args) {
    const offset = args[0].byteOffset + args[1] * 4;
    if (args[0].buffer === mem.buffer && loads.has(offset)) loads.set(offset, loads.get(offset) + 1);
    return Reflect.apply(realLoad, Atomics, args);
  };
  Atomics.compareExchange = function (...args) {
    calls.push({ offset: args[0].byteOffset, index: args[1], expected: args[2], replacement: args[3] });
    return Reflect.apply(realCAS, Atomics, args);
  };
  try {
    const before = snapshot(mem);
    const controller = prepare(session, GUID, BUILD);
    for (const count of loads.values()) assert.ok(count > 0, 'both speed words are read atomically during prepare');
    const preparedLoads = new Map(loads);
    assert.deepEqual(calls, []);
    assert.deepEqual(snapshot(mem), before);
    const result = await controller.start({ delayMs: 0, durationMs: 10 });
    assert.equal(result.stage, 'restored');
    assert.deepEqual(calls, [
      { offset: RUN, index: 0, expected: 0x40e00000, replacement: 0x41600000 },
      { offset: FLIGHT, index: 0, expected: 0x40e00000, replacement: 0x41600000 },
      { offset: FLIGHT, index: 0, expected: 0x41600000, replacement: 0x40e00000 },
      { offset: RUN, index: 0, expected: 0x41600000, replacement: 0x40e00000 }
    ]);
    for (const [offset, count] of loads)
      assert.ok(count > preparedLoads.get(offset), 'activation and restoration continue to read both speed words atomically');
  } finally {
    Atomics.load = realLoad;
    Atomics.compareExchange = realCAS;
  }
});

test('failed atomic compatibility probe leaves shared memory untouched', async () => {
  const { mem, session } = await fixture(true);
  const before = snapshot(mem);
  const realLoad = Atomics.load;
  Atomics.load = () => { throw new Error('cross-compartment access denied'); };
  try {
    assert.throws(() => prepare(session, GUID, BUILD), /атомарное чтение|cross-compartment access denied/);
    assert.deepEqual(snapshot(mem), before);
  } finally { Atomics.load = realLoad; }
});

test('cancelling the delay performs no memory write and settles the start promise', async () => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const controller = prepare(session, GUID, BUILD);
  const pending = controller.start({ delayMs: 1000, durationMs: 10 });
  assert.equal(controller.active, true);
  const stopped = controller.stop();
  assert.equal(stopped.stage, 'cancelled');
  assert.equal(await pending, stopped);
  assert.equal(controller.stop(), stopped);
  assert.equal(controller.active, false);
  assert.deepEqual(snapshot(mem), before);
});

test('stop is safe inside both waiting and active status callbacks', async () => {
  for (const phase of ['waiting', 'active']) {
    const { mem, session } = await fixture();
    const before = snapshot(mem);
    const controller = prepare(session, GUID, BUILD);
    const result = await controller.start({ delayMs: 0, durationMs: 5000,
      onStatus: status => { if (status.stage === phase) controller.stop(); } });
    assert.equal(result.stage, phase === 'waiting' ? 'cancelled' : 'restored');
    assert.equal(controller.active, false);
    assert.deepEqual(snapshot(mem), before);
  }
});

test('throwing UI callbacks cannot prevent restoration or settlement', async () => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const controller = prepare(session, GUID, BUILD);
  const result = await controller.start({ delayMs: 0, durationMs: 10,
    onStatus: () => { throw new Error('UI failure'); } });
  assert.equal(result.stage, 'restored');
  assert.deepEqual(snapshot(mem), before);
});

test('one controller and one memory can have only one pending trial', async () => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const first = prepare(session, GUID, BUILD);
  const second = prepare(session, GUID, BUILD);
  const pending = first.start({ delayMs: 1000, durationMs: 10 });
  await assert.rejects(first.start(), /уже запускался/);
  await assert.rejects(second.start(), /уже выполняется/);
  first.stop();
  assert.equal((await pending).stage, 'cancelled');
  const next = second.start({ delayMs: 1000, durationMs: 10 });
  second.stop();
  assert.equal((await next).stage, 'cancelled');
  assert.deepEqual(snapshot(mem), before);
});

test('prepare rejects malformed build, wrong GUID and ambiguous discovered links', async () => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  assert.throws(() => prepare(session, GUID, 'different-build'), /идентификатор сборки/);
  assert.throws(() => prepare(session, '0x1122334455667799', BUILD), /GUID/);
  assert.throws(() => prepare(session, 'not-a-guid', BUILD), /GUID/);
  session.report.speedCandidates.push({ ...session.report.speedCandidates[0] });
  assert.throws(() => prepare(session, GUID, BUILD), /одна таблица/);
  assert.deepEqual(snapshot(mem), before);
});

test('prepare fails closed for incomplete, truncated and malformed discovery reports', async () => {
  const { session } = await fixture();
  session.report.complete = false;
  assert.throws(() => prepare(session, GUID, BUILD), /полный поиск/);
  session.report.complete = true;
  session.report.truncated = true;
  assert.throws(() => prepare(session, GUID, BUILD), /полный поиск/);
  session.report.truncated = false;
  session.report.speedCandidates[0].address += 'garbage';
  assert.throws(() => prepare(session, GUID, BUILD), /Некорректный адрес/);
});

test('invalid live descriptor, pointers, speed layout, facing or neighbors cannot be prepared', async () => {
  const cases = [
    [ROW - 2064, 'uint', DESCRIPTOR + 4],
    [ROW - 104, 'uint', DESCRIPTOR + 4],
    [ROW - 2024, 'uint', 1],
    [DESCRIPTOR, 'uint', 1],
    [DESCRIPTOR + 8, 'uint', 9],
    [DESCRIPTOR + 12, 'uint', 1],
    [DESCRIPTOR + 16, 'float', NaN],
    [ROW + 20, 'float', 1],
    [RUN, 'uint', 0x40e00001],
    [FLIGHT, 'uint', 0x40e00001],
    [ROW - 56, 'float', Infinity],
    [ROW - 68, 'float', 100001]
  ];
  for (const [offset, kind, value] of cases) {
    const { mem, session } = await fixture();
    const view = new DataView(mem.buffer);
    if (kind === 'uint') view.setUint32(offset, value, true);
    else view.setFloat32(offset, value, true);
    const before = snapshot(mem);
    assert.throws(() => prepare(session, GUID, BUILD));
    assert.deepEqual(snapshot(mem), before);
  }
});

test('changed session identity before start prevents any write', async () => {
  const { mem, session, replace } = await fixture();
  const before = snapshot(mem);
  const controller = prepare(session, GUID, BUILD);
  const replacement = makeMemory();
  const replacementBefore = snapshot(replacement);
  replace(replacement);
  await assert.rejects(controller.start({ delayMs: 0, durationMs: 10 }), /перезапущена/);
  assert.deepEqual(snapshot(mem), before);
  assert.deepEqual(snapshot(replacement), replacementBefore);
});

test('memory replacement while active never writes to an old or replacement object', async () => {
  const { mem, session, replace } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const replacement = makeMemory();
  const replacementBefore = snapshot(replacement);
  const result = await controller.start({ delayMs: 0, durationMs: 10, onStatus: status => {
    if (status.stage === 'active') { replace(replacement); controller.stop(); }
  } });
  assert.equal(result.stage, 'unconfirmed');
  assert.deepEqual(speedBits(mem), [0x41600000, 0x41600000], 'old memory must not be written after replacement');
  assert.deepEqual(snapshot(replacement), replacementBefore);
});

test('changed pointer or GUID while active prevents a stale restoration write', async () => {
  for (const offset of [ROW - 2064, ROW - 104, ROW - 2024, DESCRIPTOR]) {
    const { mem, session } = await fixture();
    const controller = prepare(session, GUID, BUILD);
    const result = await controller.start({ delayMs: 0, durationMs: 10, onStatus: status => {
      if (status.stage === 'active') {
        new DataView(mem.buffer).setUint32(offset, 1, true);
        controller.stop();
      }
    } });
    assert.equal(result.stage, 'unconfirmed');
    assert.deepEqual(speedBits(mem), [0x41600000, 0x41600000]);
  }
});

test('table changes during the delay abort activation without overwriting new state', async () => {
  const { mem, session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const pending = controller.start({ delayMs: 5, durationMs: 10 });
  new DataView(mem.buffer).setFloat32(RUN, 10.5, true);
  const before = snapshot(mem);
  assert.equal((await pending).stage, 'error');
  assert.deepEqual(snapshot(mem), before);
});

test('memory growth refreshes shared and ordinary views during restoration', async () => {
  for (const shared of [false, true]) {
    const { mem, session } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    const result = await controller.start({ delayMs: 0, durationMs: 10, onStatus: status => {
      if (status.stage === 'active') mem.grow(1);
    } });
    assert.equal(result.stage, 'restored');
    assert.deepEqual(speedBits(mem), [0x40e00000, 0x40e00000]);
  }
});

test('session cancellation blocks a pending start but does not block a valid active restoration', async () => {
  const firstFixture = await fixture();
  const first = prepare(firstFixture.session, GUID, BUILD);
  firstFixture.session.cancel();
  await assert.rejects(first.start(), /устарел/);
  assert.equal(runBits(firstFixture.mem), 0x40e00000);

  const secondFixture = await fixture();
  const second = prepare(secondFixture.session, GUID, BUILD);
  const result = await second.start({ delayMs: 0, durationMs: 10, onStatus: status => {
    if (status.stage === 'active') { secondFixture.session.cancel(); second.stop(); }
  } });
  assert.equal(result.stage, 'restored');
  assert.equal(runBits(secondFixture.mem), 0x40e00000);
});

test('out-of-bounds addresses and unsafe trial parameters are rejected without writes', async () => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const controller = prepare(session, GUID, BUILD);
  for (const params of [{ multiplier: Infinity }, { multiplier: 10.01 }, { multiplier: 1.24 }, { durationMs: 5001 },
    { durationMs: 0 }, { delayMs: -1 }, { onStatus: null }])
    await assert.rejects(controller.start(params), /параметры/);
  session.report.descriptorCandidates[0].address = '0xfffffffc';
  for (const link of session.report.speedCandidates[0].descriptorLinks) link.descriptorAddress = '0xfffffffc';
  assert.throws(() => prepare(session, GUID, BUILD), /недоступна/);
  assert.deepEqual(snapshot(mem), before);
});

for (const shared of [false, true]) {
  test(`persistent mode stays enabled beyond five seconds and stop restores (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { mem, session } = await fixture(shared);
    const before = snapshot(mem);
    const controller = prepare(session, GUID, BUILD);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const statuses = [];
    try {
      const pending = controller.start({ delayMs: 0, durationMs: null,
        onStatus: status => statuses.push(status.stage) });
      t.mock.timers.tick(0);
      assert.deepEqual(speedBits(mem), [0x41600000, 0x41600000]);
      for (let i = 0; i < 12; i++) t.mock.timers.tick(500);
      assert.equal(controller.active, true);
      assert.deepEqual(speedBits(mem), [0x41600000, 0x41600000]);
      assert.deepEqual(statuses, ['waiting', 'active']);
      assert.equal(controller.stop().stage, 'restored');
      assert.equal((await pending).stage, 'restored');
      assert.equal(controller.active, false);
      const final = snapshot(mem);
      t.mock.timers.tick(10000);
      assert.deepEqual(snapshot(mem), final, 'cleared monitor must not perform later writes');
      assert.deepEqual(final, before);
      assert.deepEqual(statuses, ['waiting', 'active', 'restored']);
    } finally { controller.stop(); }
  });

  test(`persistent monitor preserves a game overwrite and releases the lock (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { mem, session } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let next;
    try {
      const pending = controller.start({ delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      new DataView(mem.buffer).setUint32(RUN, 0x7fc12345, true);
      t.mock.timers.tick(499);
      assert.equal(controller.active, true);
      t.mock.timers.tick(1);
      assert.equal((await pending).stage, 'server_changed');
      assert.equal(controller.active, false);
      assert.equal(runBits(mem), 0x7fc12345);
      assert.equal(flightBits(mem), 0x40e00000);
      t.mock.timers.tick(5000);
      assert.equal(runBits(mem), 0x7fc12345);

      // Simulate the game later restoring its baseline, then prepare a new action.
      new DataView(mem.buffer).setUint32(RUN, 0x40e00000, true);
      next = prepare(session, GUID, BUILD);
      const nextPending = next.start({ delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      assert.equal(runBits(mem), 0x41600000);
      next.stop();
      assert.equal((await nextPending).stage, 'restored');
    } finally { controller.stop(); if (next) next.stop(); }
  });
}

test('healthy persistent monitoring only reads both words until explicit stop', async t => {
  const { mem, session } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  const realCAS = Atomics.compareExchange;
  const realLoad = Atomics.load;
  let writes = 0, reads = 0;
  Atomics.compareExchange = function (...args) { writes++; return Reflect.apply(realCAS, Atomics, args); };
  Atomics.load = function (...args) { reads++; return Reflect.apply(realLoad, Atomics, args); };
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const pending = controller.start({ delayMs: 0, durationMs: null });
    t.mock.timers.tick(0);
    assert.equal(writes, 2);
    const activationReads = reads;
    for (let i = 0; i < 12; i++) t.mock.timers.tick(500);
    assert.equal(writes, 2, 'healthy monitor must not rewrite either installed value');
    assert.equal(reads - activationReads, 24);
    controller.stop();
    assert.equal((await pending).stage, 'restored');
    assert.equal(writes, 4);
    const finalReads = reads;
    t.mock.timers.tick(5000);
    assert.equal(writes, 4);
    assert.equal(reads, finalReads, 'stop must remove the pending monitor');
  } finally {
    controller.stop();
    Atomics.compareExchange = realCAS;
    Atomics.load = realLoad;
  }
});

test('persistent monitor stops on GUID loss without restoring a stale object', async t => {
  const { mem, session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const pending = controller.start({ delayMs: 0, durationMs: null });
    t.mock.timers.tick(0);
    new DataView(mem.buffer).setUint32(ROW - 2024, 1, true);
    const before = snapshot(mem);
    t.mock.timers.tick(500);
    assert.equal((await pending).stage, 'unconfirmed');
    assert.equal(controller.active, false);
    assert.deepEqual(snapshot(mem), before);
    t.mock.timers.tick(5000);
    assert.deepEqual(snapshot(mem), before);
  } finally { controller.stop(); }
});

test('persistent monitor stops on memory replacement without writes to either memory', async t => {
  const { mem, session, replace } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const replacement = makeMemory();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const pending = controller.start({ delayMs: 0, durationMs: null });
    t.mock.timers.tick(0);
    replace(replacement);
    const oldBefore = snapshot(mem);
    const newBefore = snapshot(replacement);
    t.mock.timers.tick(500);
    assert.equal((await pending).stage, 'unconfirmed');
    assert.equal(controller.active, false);
    assert.deepEqual(snapshot(mem), oldBefore);
    assert.deepEqual(snapshot(replacement), newBefore);
    t.mock.timers.tick(5000);
    assert.deepEqual(snapshot(mem), oldBefore);
    assert.deepEqual(snapshot(replacement), newBefore);
  } finally { controller.stop(); }
});

test('persistent multiplier range includes 1.25 and 10 with exact restoration', async t => {
  const low = await fixture();
  const high = await fixture(true);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const [source, multiplier] of [[low, 1.25], [high, 10]]) {
    const controller = prepare(source.session, GUID, BUILD);
    try {
      const pending = controller.start({ multiplier, delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      assert.equal(new DataView(source.mem.buffer).getFloat32(RUN, true), 7 * multiplier);
      assert.equal(new DataView(source.mem.buffer).getFloat32(FLIGHT, true), 7 * multiplier);
      t.mock.timers.tick(500);
      assert.equal(controller.active, true);
      controller.stop();
      assert.equal((await pending).stage, 'restored');
      assert.deepEqual(speedBits(source.mem), [0x40e00000, 0x40e00000]);
    } finally { controller.stop(); }
  }
});

test('persistent mode can be cancelled reentrantly before any monitor is scheduled', async t => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const controller = prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const pending = controller.start({ delayMs: 0, durationMs: null, onStatus: status => {
      if (status.stage === 'active') controller.stop();
    } });
    t.mock.timers.tick(0);
    assert.equal((await pending).stage, 'restored');
    assert.equal(controller.active, false);
    t.mock.timers.tick(10000);
    assert.deepEqual(snapshot(mem), before);
  } finally { controller.stop(); }
});

for (const shared of [false, true]) {
  const kind = shared ? 'shared' : 'ordinary';

  test(`second-field activation conflict rolls back only the installed run word (${kind})`, async () => {
    const { mem, session } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    const statuses = [];
    const expected = snapshot(mem);
    expected.writeUInt32LE(0x41280000, FLIGHT); // An independent game update to 10.5.
    const unhook = afterSuccessfulWrite(mem, shared, RUN, 0x40e00000, 0x41600000, () => {
      new DataView(mem.buffer).setUint32(FLIGHT, 0x41280000, true);
    });
    try {
      const result = await controller.start({ delayMs: 0, durationMs: 10,
        onStatus: status => statuses.push(status.stage) });
      assert.equal(result.stage, 'server_changed');
      assert.equal(controller.active, false);
      assert.deepEqual(statuses, ['waiting', 'server_changed']);
      assert.deepEqual(snapshot(mem), expected);
    } finally { unhook(); controller.stop(); }
    new DataView(mem.buffer).setUint32(FLIGHT, 0x40e00000, true);
    const next = prepare(session, GUID, BUILD);
    const pending = next.start({ delayMs: 1000, durationMs: null });
    assert.equal(next.stop().stage, 'cancelled');
    assert.equal((await pending).stage, 'cancelled', 'partial activation releases its memory lock');
  });

  test(`run changes before flight installation finishes: preserve run and roll back flight (${kind})`, async () => {
    const { mem, session } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    const statuses = [];
    const expected = snapshot(mem);
    expected.writeUInt32LE(0x41300000, RUN);
    const unhook = afterSuccessfulWrite(mem, shared, RUN, 0x40e00000, 0x41600000, () => {
      new DataView(mem.buffer).setUint32(RUN, 0x41300000, true);
    });
    try {
      const result = await controller.start({ delayMs: 0, durationMs: 10,
        onStatus: status => statuses.push(status.stage) });
      assert.equal(result.stage, 'server_changed');
      assert.deepEqual(statuses, ['waiting', 'server_changed'], 'partial activation is never announced as active');
      assert.deepEqual(snapshot(mem), expected);
    } finally { unhook(); controller.stop(); }
  });

  test(`replacement between activation writes prevents second write and stale rollback (${kind})`, async () => {
    const { mem, session, replace } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    const replacement = makeMemory(shared);
    const replacementBefore = snapshot(replacement);
    const expectedOld = snapshot(mem);
    expectedOld.writeUInt32LE(0x41600000, RUN);
    const unhook = afterSuccessfulWrite(mem, shared, RUN, 0x40e00000, 0x41600000,
      () => replace(replacement));
    try {
      const result = await controller.start({ delayMs: 0, durationMs: 10 });
      assert.equal(result.stage, 'unconfirmed');
      assert.equal(controller.active, false);
      assert.deepEqual(snapshot(mem), expectedOld);
      assert.deepEqual(snapshot(replacement), replacementBefore);
    } finally { unhook(); controller.stop(); }
  });

  test(`monitor preserves a flight overwrite and restores run without later reapplication (${kind})`, async t => {
    const { mem, session } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const pending = controller.start({ delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      new DataView(mem.buffer).setUint32(FLIGHT, 0x7fc12345, true);
      t.mock.timers.tick(500);
      assert.equal((await pending).stage, 'server_changed');
      assert.deepEqual(speedBits(mem), [0x40e00000, 0x7fc12345]);
      const final = snapshot(mem);
      t.mock.timers.tick(10000);
      assert.deepEqual(snapshot(mem), final);
      assert.equal(controller.active, false);
    } finally { controller.stop(); }
  });

  test(`identity is rechecked between two restoration words (${kind})`, async t => {
    const { mem, session, replace } = await fixture(shared);
    const controller = prepare(session, GUID, BUILD);
    const replacement = makeMemory(shared);
    const replacementBefore = snapshot(replacement);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let unhook = () => {};
    try {
      const pending = controller.start({ delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      unhook = afterSuccessfulWrite(mem, shared, FLIGHT, 0x41600000, 0x40e00000,
        () => replace(replacement));
      assert.equal(controller.stop().stage, 'unconfirmed');
      assert.equal((await pending).stage, 'unconfirmed');
      assert.deepEqual(speedBits(mem), [0x41600000, 0x40e00000]);
      assert.deepEqual(snapshot(replacement), replacementBefore);
      const oldFinal = snapshot(mem);
      t.mock.timers.tick(10000);
      assert.deepEqual(snapshot(mem), oldFinal);
      assert.deepEqual(snapshot(replacement), replacementBefore);
    } finally { unhook(); controller.stop(); }
  });
}

test('when the game replaces both speed words, the monitor performs no cleanup write', async t => {
  const { mem, session } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const realCAS = Atomics.compareExchange;
  let attempts = 0;
  try {
    const pending = controller.start({ delayMs: 0, durationMs: null });
    t.mock.timers.tick(0);
    new DataView(mem.buffer).setUint32(RUN, 0x41200000, true);
    new DataView(mem.buffer).setUint32(FLIGHT, 0x41300000, true);
    Atomics.compareExchange = function (...args) { attempts++; return Reflect.apply(realCAS, Atomics, args); };
    const before = snapshot(mem);
    t.mock.timers.tick(500);
    assert.equal((await pending).stage, 'server_changed');
    assert.equal(attempts, 0);
    assert.deepEqual(snapshot(mem), before);
  } finally { Atomics.compareExchange = realCAS; controller.stop(); }
});

test('paired speed and flight controllers can be enabled and disabled independently', async t => {
  const { prepare: prepareFlight } = require(path.resolve(__dirname, '../flight.js'));
  const { mem, session } = await fixture(true);
  const flagsOffset = ROW - 76;
  new DataView(mem.buffer).setUint32(flagsOffset, 0x80000001, true);
  const before = snapshot(mem);
  const flight = prepareFlight(session, GUID, BUILD);
  let speed;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.equal(flight.enable().stage, 'active');
    speed = prepare(session, GUID, BUILD);
    const pending = speed.start({ delayMs: 0, durationMs: null });
    t.mock.timers.tick(0);
    assert.deepEqual(speedBits(mem), [0x41600000, 0x41600000]);
    t.mock.timers.tick(500);
    assert.equal(flight.active, true);
    assert.equal(speed.active, true);
    assert.equal(flight.disable().stage, 'disabled');
    assert.deepEqual(speedBits(mem), [0x41600000, 0x41600000]);
    assert.equal(new DataView(mem.buffer).getUint32(flagsOffset, true), 0x80000001);
    assert.equal(flight.enable().stage, 'active', 'flight can prepare again while run and flight speeds are raised');
    assert.equal(speed.stop().stage, 'restored');
    assert.equal((await pending).stage, 'restored');
    assert.equal(new DataView(mem.buffer).getUint32(flagsOffset, true), 0x83000001);
    assert.equal(flight.active, true, 'speed restoration does not clear flight flags');
    assert.equal(flight.disable().stage, 'disabled');
    assert.deepEqual(snapshot(mem), before);
    t.mock.timers.tick(10000);
    assert.deepEqual(snapshot(mem), before);
  } finally { if (speed) speed.stop(); flight.disable(); }
});
