'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Session } = require(path.resolve(__dirname, '../engine.js'));
const { prepare } = require(path.resolve(__dirname, '../teleport.js'));
const trial = require(path.resolve(__dirname, '../trial.js'));

const BUILD = 'a22f80cc8c';
const GUID = '0x1122334455667788';
const ROW = 8192;
const DESCRIPTOR = ROW + 4320;
const XYZ = [ROW - 128, ROW - 124, ROW - 120];
const CACHED_XYZ = [ROW - 68, ROW - 64, ROW - 60];
const ALL_XYZ = [...XYZ, ...CACHED_XYZ];
const ORIGINAL = { x: -4844.125, y: -868.5, z: 501.75 };
const TARGET = { x: -4800, y: -850, z: 505 };
const bytes = mem => Buffer.from(new Uint8Array(mem.buffer));
const vector = (mem, offsets = XYZ) => {
  const view = new DataView(mem.buffer);
  return { x: view.getFloat32(offsets[0], true), y: view.getFloat32(offsets[1], true), z: view.getFloat32(offsets[2], true) };
};

function makeMemory(shared = false) {
  const mem = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(mem.buffer);
  [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14].forEach((value, index) =>
    view.setFloat32(ROW + index * 4, value, true));
  view.setUint32(ROW - 2064, DESCRIPTOR, true);
  view.setUint32(ROW - 104, DESCRIPTOR, true);
  view.setBigUint64(ROW - 2024, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + 8, 25, true);
  view.setFloat32(DESCRIPTOR + 16, 1, true);
  for (const offsets of [XYZ, CACHED_XYZ])
    [ORIGINAL.x, ORIGINAL.y, ORIGINAL.z].forEach((value, index) => view.setFloat32(offsets[index], value, true));
  view.setFloat32(ROW - 56, 1.5, true);
  view.setFloat32(ROW - 112, 1.5, true);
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

for (const shared of [false, true]) {
  test(`prepare/readPosition only read and moveTo changes only current and cached XYZ (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { mem, session } = await fixture(shared);
    new DataView(mem.buffer).setFloat32(ROW + 4, 14, true);
    new DataView(mem.buffer).setFloat32(ROW + 20, 14, true);
    const before = bytes(mem);
    const controller = prepare(session, GUID, BUILD);
    assert.equal(controller.active, false);
    assert.deepEqual(controller.readPosition(), { ...ORIGINAL, facing: 1.5 });
    assert.deepEqual(bytes(mem), before);
    const result = controller.moveTo(TARGET);
    assert.equal(result.stage, 'moved');
    assert.deepEqual(result.before, ORIGINAL);
    assert.deepEqual(result.after, TARGET);
    const expected = Buffer.from(before);
    for (const offsets of [XYZ, CACHED_XYZ])
      [TARGET.x, TARGET.y, TARGET.z].forEach((value, index) => expected.writeFloatLE(value, offsets[index]));
    assert.deepEqual(bytes(mem), expected);
    assert.deepEqual(vector(mem), TARGET);
    assert.deepEqual(vector(mem, CACHED_XYZ), TARGET);
    assert.equal(new DataView(mem.buffer).getFloat32(ROW + 4, true), 14);
    assert.equal(controller.active, false);
  });
}

test('shared preparation probes atomic reads but no-op movement performs no CAS', async () => {
  const { mem, session } = await fixture(true);
  const load = Atomics.load;
  const cas = Atomics.compareExchange;
  let reads = 0, writes = 0;
  Atomics.load = function (...args) { reads++; return Reflect.apply(load, Atomics, args); };
  Atomics.compareExchange = function (...args) { writes++; return Reflect.apply(cas, Atomics, args); };
  try {
    const before = bytes(mem);
    const controller = prepare(session, GUID, BUILD);
    assert.ok(reads >= 6);
    assert.equal(writes, 0);
    controller.readPosition();
    assert.equal(writes, 0);
    assert.equal(controller.moveTo(ORIGINAL).stage, 'moved');
    assert.equal(writes, 0);
    assert.deepEqual(bytes(mem), before);
  } finally { Atomics.load = load; Atomics.compareExchange = cas; }
});

for (const shared of [false, true]) {
  test(`position diagnostics distinguish current XYZ from an outdated cache without writing (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { mem, session } = await fixture(shared);
    const view = new DataView(mem.buffer);
    const cached = { x: ORIGINAL.x + 3, y: ORIGINAL.y + 4, z: ORIGINAL.z + 12 };
    [cached.x, cached.y, cached.z].forEach((value, index) => view.setFloat32(CACHED_XYZ[index], value, true));
    const before = bytes(mem);
    const native = Atomics.compareExchange;
    let writes = 0;
    Atomics.compareExchange = function (...args) { writes++; return Reflect.apply(native, Atomics, args); };
    try {
      const controller = prepare(session, GUID, BUILD);
      assert.deepEqual(controller.readPosition(), { ...ORIGINAL, facing: 1.5 });
      assert.deepEqual(controller.diagnosePosition(), { current: ORIGINAL, cached, separation: 13 });
      assert.equal(writes, 0);
      assert.deepEqual(bytes(mem), before);
    } finally { Atomics.compareExchange = native; }
  });
}

test('failed shared atomic-read probe cannot alter memory', async () => {
  const { mem, session } = await fixture(true);
  const before = bytes(mem);
  const load = Atomics.load;
  Atomics.load = () => { throw new Error('Permission denied'); };
  try {
    assert.throws(() => prepare(session, GUID, BUILD), /недоступны|Permission denied/);
    assert.deepEqual(bytes(mem), before);
  } finally { Atomics.load = load; }
});

test('invalid or out-of-range target coordinates never write memory', async () => {
  const { mem, session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const before = bytes(mem);
  for (const input of [null, {}, { ...TARGET, x: NaN }, { ...TARGET, y: Infinity },
    { ...TARGET, z: -Infinity }, { ...TARGET, x: '1' }, { ...TARGET, x: 50000.1 },
    { ...TARGET, y: -50000.1 }, { ...TARGET, z: 20000.1 }, { ...TARGET, z: -20000.1 }]) {
    const result = controller.moveTo(input);
    assert.equal(result.stage, 'error');
    assert.equal(result.before, null);
    assert.equal(controller.active, false);
    assert.deepEqual(bytes(mem), before);
  }
});

test('target boundaries and float32 rounding are reported as actual stored coordinates', async () => {
  const { session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const boundary = { x: -50000, y: 50000, z: -20000 };
  assert.deepEqual(controller.moveTo(boundary).after, boundary);
  const target = { x: 1.23456789, y: -0, z: 123.456789 };
  const result = controller.moveTo(target);
  assert.equal(result.stage, 'moved');
  assert.deepEqual(result.before, boundary);
  assert.deepEqual(result.after, { x: Math.fround(target.x), y: -0, z: Math.fround(target.z) });
});

test('each move snapshots fresh coordinates, including intervening normal game movement', async () => {
  const { mem, session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  assert.equal(controller.moveTo(TARGET).stage, 'moved');
  new DataView(mem.buffer).setFloat32(XYZ[0], 100, true);
  new DataView(mem.buffer).setFloat32(CACHED_XYZ[0], 100, true);
  assert.equal(controller.readPosition().x, 100);
  const result = controller.moveTo({ x: 101, y: TARGET.y, z: TARGET.z });
  assert.equal(result.stage, 'moved');
  assert.deepEqual(result.before, { ...TARGET, x: 100 });
  assert.deepEqual(result.after, { ...TARGET, x: 101 });
});

for (const failureIndex of [1, 2, 4, 5]) {
  test(`partial CAS failure on coordinate ${failureIndex + 1} rolls back owned words in reverse`, async () => {
    const { mem, session } = await fixture(true);
    const controller = prepare(session, GUID, BUILD);
    const native = Atomics.compareExchange;
    const calls = [];
    Atomics.compareExchange = function (...args) {
      calls.push(args[0].byteOffset);
      if (calls.length === failureIndex + 1)
        new DataView(mem.buffer).setFloat32(ALL_XYZ[failureIndex], 900, true);
      return Reflect.apply(native, Atomics, args);
    };
    try {
      const result = controller.moveTo(TARGET);
      assert.equal(result.stage, 'rolled_back');
      const changed = { ...ORIGINAL, [['x', 'y', 'z'][failureIndex % 3]]: 900 };
      const current = failureIndex < 3 ? changed : ORIGINAL;
      const cached = failureIndex >= 3 ? changed : ORIGINAL;
      assert.deepEqual(vector(mem), current);
      assert.deepEqual(vector(mem, CACHED_XYZ), cached);
      assert.deepEqual(result.after, current);
      assert.deepEqual(calls, [...ALL_XYZ.slice(0, failureIndex + 1), ...ALL_XYZ.slice(0, failureIndex).reverse()]);
      assert.equal(controller.active, false);
    } finally { Atomics.compareExchange = native; }
  });
}

test('ordinary-memory comparison detects a changed coordinate before writing it', async () => {
  const { mem, session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const native = DataView.prototype.setUint32;
  let changed = false;
  DataView.prototype.setUint32 = function (offset, value, littleEndian) {
    const result = Reflect.apply(native, this, [offset, value, littleEndian]);
    if (!changed && this.buffer === mem.buffer && offset === XYZ[0]) {
      changed = true;
      new DataView(mem.buffer).setFloat32(XYZ[1], 900, true);
    }
    return result;
  };
  try {
    const result = controller.moveTo(TARGET);
    assert.equal(changed, true, 'the game update occurs after X is written and before Y is compared');
    assert.equal(result.stage, 'rolled_back');
    assert.deepEqual(vector(mem), { ...ORIGINAL, y: 900 });
    assert.deepEqual(vector(mem, CACHED_XYZ), ORIGINAL);
  } finally { DataView.prototype.setUint32 = native; }
});

test('rollback preserves a game overwrite of a word previously written by this call', async () => {
  const { mem, session } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let calls = 0;
  Atomics.compareExchange = function (...args) {
    if (++calls === 2) {
      const view = new DataView(mem.buffer);
      view.setFloat32(XYZ[0], 777, true);
      view.setFloat32(XYZ[1], 900, true);
    }
    return Reflect.apply(native, Atomics, args);
  };
  try {
    const result = controller.moveTo(TARGET);
    assert.equal(result.stage, 'server_changed');
    assert.deepEqual(vector(mem), { x: 777, y: 900, z: ORIGINAL.z });
    assert.deepEqual(result.after, vector(mem));
  } finally { Atomics.compareExchange = native; }
});

for (const failureIndex of [4, 5]) {
  test(`failure on word ${failureIndex + 1} preserves game updates to both current and cached owned words`, async () => {
    const { mem, session } = await fixture(true);
    const controller = prepare(session, GUID, BUILD);
    const native = Atomics.compareExchange;
    const calls = [];
    Atomics.compareExchange = function (...args) {
      calls.push(args[0].byteOffset);
      if (calls.length === failureIndex + 1) {
        const view = new DataView(mem.buffer);
        view.setFloat32(XYZ[0], 777, true);
        view.setFloat32(CACHED_XYZ[0], 888, true);
        view.setFloat32(ALL_XYZ[failureIndex], 900, true);
      }
      return Reflect.apply(native, Atomics, args);
    };
    try {
      const result = controller.moveTo(TARGET);
      assert.equal(result.stage, 'server_changed');
      assert.deepEqual(vector(mem), { ...ORIGINAL, x: 777 });
      assert.deepEqual(vector(mem, CACHED_XYZ), {
        ...ORIGINAL, x: 888, [['x', 'y', 'z'][failureIndex % 3]]: 900
      });
      assert.deepEqual(result.after, vector(mem));
      assert.deepEqual(calls, [...ALL_XYZ.slice(0, failureIndex + 1), ...ALL_XYZ.slice(0, failureIndex).reverse()]);
      assert.equal(controller.active, false);
    } finally { Atomics.compareExchange = native; }
  });
}

test('unchanged target fields are never claimed for rollback', async () => {
  const { mem, session } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  const calls = [];
  Atomics.compareExchange = function (...args) {
    calls.push(args[0].byteOffset);
    if (calls.length === 2) {
      const view = new DataView(mem.buffer);
      view.setFloat32(XYZ[0], 777, true);
      view.setFloat32(XYZ[2], 900, true);
    }
    return Reflect.apply(native, Atomics, args);
  };
  try {
    const result = controller.moveTo({ ...TARGET, x: ORIGINAL.x });
    assert.equal(result.stage, 'rolled_back');
    assert.deepEqual(calls, [XYZ[1], XYZ[2], XYZ[1]]);
    assert.deepEqual(vector(mem), { x: 777, y: ORIGINAL.y, z: 900 });
  } finally { Atomics.compareExchange = native; }
});

test('post-write readback detects game changes and never falsely reports moved', async () => {
  const { mem, session } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let calls = 0;
  Atomics.compareExchange = function (...args) {
    const result = Reflect.apply(native, Atomics, args);
    if (++calls === 6) new DataView(mem.buffer).setFloat32(XYZ[1], 999, true);
    return result;
  };
  try {
    const result = controller.moveTo(TARGET);
    assert.equal(result.stage, 'server_changed');
    assert.deepEqual(vector(mem), { ...ORIGINAL, y: 999 });
    assert.deepEqual(vector(mem, CACHED_XYZ), ORIGINAL);
  } finally { Atomics.compareExchange = native; }
});

test('memory replacement mid-operation prevents further writes and stale rollback', async () => {
  const { mem, session, replace } = await fixture(true);
  const replacement = makeMemory(true);
  const replacementBefore = bytes(replacement);
  const controller = prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let calls = 0;
  Atomics.compareExchange = function (...args) {
    const result = Reflect.apply(native, Atomics, args);
    if (++calls === 1) replace(replacement);
    return result;
  };
  try {
    const result = controller.moveTo(TARGET);
    assert.equal(result.stage, 'unconfirmed');
    assert.equal(Object.hasOwn(result, 'after'), false);
    assert.equal(calls, 1);
    assert.deepEqual(vector(mem), { ...ORIGINAL, x: TARGET.x });
    assert.deepEqual(bytes(replacement), replacementBefore);
    assert.equal(controller.active, false);
  } finally { Atomics.compareExchange = native; }
});

test('changed object pointer mid-operation prevents writes through stale ownership', async () => {
  const { mem, session } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let calls = 0;
  Atomics.compareExchange = function (...args) {
    const result = Reflect.apply(native, Atomics, args);
    if (++calls === 1) new DataView(mem.buffer).setUint32(ROW - 104, DESCRIPTOR + 4, true);
    return result;
  };
  try {
    const result = controller.moveTo(TARGET);
    assert.equal(result.stage, 'unconfirmed');
    assert.equal(Object.hasOwn(result, 'after'), false);
    assert.equal(calls, 1);
    assert.deepEqual(vector(mem), { ...ORIGINAL, x: TARGET.x });
  } finally { Atomics.compareExchange = native; }
});

test('prepare rejects wrong build/GUID, ambiguous rows and addresses outside owned memory', async () => {
  const { mem, session } = await fixture();
  const before = bytes(mem);
  assert.throws(() => prepare(session, GUID, 'different-build'), /идентификатор сборки/);
  assert.throws(() => prepare(session, '0x1122334455667799', BUILD), /GUID/);
  session.report.speedCandidates.push({ ...session.report.speedCandidates[0] });
  assert.throws(() => prepare(session, GUID, BUILD), /одна таблица/);
  session.report.speedCandidates.pop();
  session.report.descriptorCandidates[0].address = '0xfffffffc';
  for (const link of session.report.speedCandidates[0].descriptorLinks) link.descriptorAddress = '0xfffffffc';
  assert.throws(() => prepare(session, GUID, BUILD), /недоступна/);
  assert.deepEqual(bytes(mem), before);
});

test('live identity/type/entry/scale and coordinate bounds are verified before enabling', async () => {
  for (const [offset, kind, value] of [
    [ROW - 2064, 'uint', 0], [ROW - 2024, 'uint', 0], [DESCRIPTOR, 'uint', 0],
    [DESCRIPTOR + 8, 'uint', 9], [DESCRIPTOR + 12, 'uint', 1],
    [DESCRIPTOR + 16, 'float', NaN], [XYZ[0], 'float', 50001],
    [XYZ[2], 'float', -20001], [CACHED_XYZ[0], 'float', NaN],
    [CACHED_XYZ[2], 'float', -20001], [ROW - 56, 'float', Infinity]
  ]) {
    const { mem, session } = await fixture();
    const view = new DataView(mem.buffer);
    if (kind === 'uint') view.setUint32(offset, value, true);
    else view.setFloat32(offset, value, true);
    const before = bytes(mem);
    assert.throws(() => prepare(session, GUID, BUILD));
    assert.deepEqual(bytes(mem), before);
  }
});

test('memory replacement before move returns unconfirmed without any write', async () => {
  const { mem, session, replace } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const replacement = makeMemory();
  const before = bytes(mem);
  const replacementBefore = bytes(replacement);
  replace(replacement);
  const result = controller.moveTo(TARGET);
  assert.equal(result.stage, 'unconfirmed');
  assert.equal(result.before, null);
  assert.equal(Object.hasOwn(result, 'after'), false);
  assert.deepEqual(bytes(mem), before);
  assert.deepEqual(bytes(replacement), replacementBefore);
});

test('a second controller cannot reenter an active XYZ operation, and locks are released afterwards', async () => {
  const { mem, session } = await fixture(true);
  const first = prepare(session, GUID, BUILD);
  const second = prepare(session, GUID, BUILD);
  const native = Atomics.compareExchange;
  let reentrant;
  let calls = 0;
  Atomics.compareExchange = function (...args) {
    if (++calls === 1) {
      assert.equal(first.active, true);
      reentrant = second.moveTo({ x: 1, y: 2, z: 3 });
    }
    return Reflect.apply(native, Atomics, args);
  };
  try {
    assert.equal(first.moveTo(TARGET).stage, 'moved');
    assert.equal(reentrant.stage, 'error');
    assert.equal(first.active, false);
  } finally { Atomics.compareExchange = native; }
  assert.equal(second.moveTo(ORIGINAL).stage, 'moved');
  assert.deepEqual(vector(mem), ORIGINAL);
});

test('teleport and active speed control modify independent fields', async () => {
  const { mem, session } = await fixture(true);
  const speed = trial.prepare(session, GUID, BUILD);
  let active;
  const began = new Promise(resolve => { active = resolve; });
  const running = speed.start({ multiplier: 2, delayMs: 0, durationMs: null,
    onStatus: status => { if (status.stage === 'active') active(); } });
  try {
    await began;
    const teleport = prepare(session, GUID, BUILD);
    assert.equal(teleport.moveTo(TARGET).stage, 'moved');
    assert.equal(new DataView(mem.buffer).getFloat32(ROW + 4, true), 14);
    assert.equal(speed.stop().stage, 'restored');
    assert.equal((await running).stage, 'restored');
    assert.deepEqual(vector(mem), TARGET);
    assert.deepEqual(vector(mem, CACHED_XYZ), TARGET);
    assert.equal(new DataView(mem.buffer).getFloat32(ROW + 4, true), 7);
  } finally { speed.stop(); }
});

test('identity lost after rollback readback never exports stale after coordinates', async () => {
  const { mem, session, replace } = await fixture(true);
  const controller = prepare(session, GUID, BUILD);
  const replacement = makeMemory(true);
  const replacementBefore = bytes(replacement);
  const cas = Atomics.compareExchange;
  const load = Atomics.load;
  let calls = 0, facingReads = 0;
  Atomics.compareExchange = function (...args) {
    if (++calls === 2) new DataView(mem.buffer).setFloat32(XYZ[1], 900, true);
    return Reflect.apply(cas, Atomics, args);
  };
  Atomics.load = function (...args) {
    const value = Reflect.apply(load, Atomics, args);
    if (args[0].byteOffset === ROW - 56 && ++facingReads === 2) replace(replacement);
    return value;
  };
  try {
    const result = controller.moveTo(TARGET);
    assert.equal(result.stage, 'unconfirmed');
    assert.equal(Object.hasOwn(result, 'after'), false);
    assert.deepEqual(bytes(replacement), replacementBefore);
  } finally { Atomics.compareExchange = cas; Atomics.load = load; }
});

test('a stale search before the first write is reported as an error, not a game overwrite', async () => {
  const { mem, session } = await fixture();
  const controller = prepare(session, GUID, BUILD);
  const before = bytes(mem);
  session.cancel();
  const result = controller.moveTo(TARGET);
  assert.equal(result.stage, 'error');
  assert.match(result.message, /устарел/);
  assert.equal(result.before, null);
  assert.deepEqual(bytes(mem), before);
});
