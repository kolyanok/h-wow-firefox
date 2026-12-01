'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Session } = require(path.resolve(__dirname, '../engine.js'));
const { capture } = require(path.resolve(__dirname, '../profile-diagnostics.js'));
const GUID = '0x112233445566aabb';
const BUILD = 'b123456789abcdef';
const ROW = 8192, DESCRIPTOR = ROW + 4320;
const BASELINE = [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14];
const snapshot = memory => Buffer.from(new Uint8Array(memory.buffer));

function makeMemory(shared = false) {
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(memory.buffer);
  BASELINE.forEach((value, index) => view.setFloat32(ROW + index * 4, value, true));
  for (const offset of [-2064, -104]) view.setUint32(ROW + offset, DESCRIPTOR, true);
  view.setBigUint64(ROW - 2024, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + 8, 25, true);
  view.setUint32(DESCRIPTOR + 12, 0, true);
  view.setFloat32(DESCRIPTOR + 16, 1, true);
  for (const offset of [-128, -68]) [-4844, -868, 501].forEach((value, index) =>
    view.setFloat32(ROW + offset + index * 4, value, true));
  for (const offset of [-56, -112]) view.setFloat32(ROW + offset, 1.5, true);
  view.setUint32(ROW - 76, 0x80000001, true);
  return memory;
}

async function fixture(shared = false) {
  const memory = makeMemory(shared);
  let current = memory;
  const session = new Session(() => current);
  session.connect();
  await session.scan({ guid: GUID });
  return { memory, session, replace(value) { current = value; } };
}

for (const shared of [false, true]) {
  test(`unknown-build capture returns only fixed fields and never changes memory (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { memory, session } = await fixture(shared);
    const before = snapshot(memory);
    const report = session.report;
    const generation = session.generation;
    const result = capture(session, GUID, BUILD);
    assert.equal(result.build, BUILD);
    assert.equal(result.mode, 'read_only');
    assert.equal(result.row, '0x2000');
    assert.equal(result.descriptor, '0x30e0');
    assert.equal(result.shared, shared);
    assert.equal(result.flags, 0x80000001, 'high flag bit must remain unsigned');
    assert.deepEqual(result.primaryXYZ, { x: -4844, y: -868, z: 501 });
    assert.deepEqual(result.cachedXYZ, result.primaryXYZ);
    assert.equal(result.facing, 1.5);
    assert.equal(result.copiedFacing, 1.5);
    assert.equal(result.speedTable.length, 9);
    assert.deepEqual(result.speedBits.slice(0, 3), [0x40200000, 0x40e00000, 0x40900000]);
    assert.equal(result.guid, GUID);
    assert.equal(result.cachedGuid, GUID);
    assert.equal(result.descriptorGuid, GUID);
    assert.ok(Object.values(result.checks).every(value => value === true));
    assert.deepEqual(snapshot(memory), before);
    assert.equal(session.report, report);
    assert.equal(session.generation, generation);
    assert.equal(result.buffer, undefined);
    assert.equal(result.start, undefined);
    assert.equal(result.enable, undefined);
    result.speedTable[0] = 123;
    result.primaryXYZ.x = 999;
    assert.deepEqual(snapshot(memory), before, 'returned values cannot alias live memory');
  });
}

test('capture uses atomic shared reads but no game writes or atomic write operations', async () => {
  const { memory, session } = await fixture(true);
  const before = snapshot(memory);
  const load = Atomics.load;
  const cas = Atomics.compareExchange;
  const store = Atomics.store;
  const setUint = DataView.prototype.setUint32;
  const offsets = new Set();
  Atomics.load = function (view, index) {
    offsets.add(view.byteOffset + index * 4);
    return Reflect.apply(load, Atomics, arguments);
  };
  Atomics.compareExchange = Atomics.store = () => { throw new Error('unexpected atomic write'); };
  DataView.prototype.setUint32 = function (...args) {
    if (this.buffer === memory.buffer) throw new Error('unexpected game write');
    return Reflect.apply(setUint, this, args);
  };
  try {
    capture(session, GUID, BUILD);
    for (const offset of [ROW - 2064, ROW - 104, ROW - 2024, DESCRIPTOR, DESCRIPTOR + 16,
      ROW, ROW + 4, ROW + 20, ROW + 32, ROW - 128, ROW - 120, ROW - 68, ROW - 60,
      ROW - 56, ROW - 112, ROW - 76]) assert.ok(offsets.has(offset), `missing atomic read ${offset}`);
    assert.deepEqual(snapshot(memory), before);
  } finally {
    Atomics.load = load;
    Atomics.compareExchange = cas;
    Atomics.store = store;
    DataView.prototype.setUint32 = setUint;
  }
});

test('malformed build IDs and GUIDs are rejected without arbitrary coercion', async () => {
  const { memory, session } = await fixture();
  const before = snapshot(memory);
  for (const build of ['', '123456789', 'ABCDEF1234', 'g123456789', 'a'.repeat(65), null, {}])
    assert.throws(() => capture(session, GUID, build), /сборки/);
  for (const guid of ['', '0x1234', '0x0000000000000000', null, {}])
    assert.throws(() => capture(session, guid, BUILD), /GUID/);
  assert.equal(capture(session, GUID, 'a'.repeat(10)).build, 'a'.repeat(10));
  assert.equal(capture(session, GUID, 'a'.repeat(64)).build, 'a'.repeat(64));
  assert.deepEqual(snapshot(memory), before);
});

test('incomplete, GUID-free, truncated and ambiguous reports never yield a snapshot', async () => {
  const { session } = await fixture();
  for (const [key, value] of [['complete', false], ['guidProvided', false], ['truncated', true]]) {
    const previous = session.report[key];
    session.report[key] = value;
    assert.throws(() => capture(session, GUID, BUILD), /полный поиск/);
    session.report[key] = previous;
  }
  session.report.speedCandidates.push({ ...session.report.speedCandidates[0] });
  assert.throws(() => capture(session, GUID, BUILD), /одна таблица/);
});

test('strict report links cannot be forged using malformed, misaligned or out-of-bounds addresses', async () => {
  for (const bad of ['0x2000suffix', '0x2001', '0x100000000', '-1']) {
    const { session } = await fixture();
    session.report.speedCandidates[0].address = bad;
    assert.throws(() => capture(session, GUID, BUILD));
  }
  const { session } = await fixture();
  session.report.descriptorCandidates[0].address = '0xfffffffc';
  for (const link of session.report.speedCandidates[0].descriptorLinks) link.descriptorAddress = '0xfffffffc';
  assert.throws(() => capture(session, GUID, BUILD), /недоступна/);
});

test('live pointers, both GUIDs and descriptor header must match the report', async () => {
  for (const [offset, value] of [[ROW - 2064, 1], [ROW - 104, 1], [ROW - 2024, 1],
    [ROW - 2020, 1], [DESCRIPTOR, 1], [DESCRIPTOR + 4, 1], [DESCRIPTOR + 8, 9],
    [DESCRIPTOR + 12, 1], [DESCRIPTOR + 16, 0x7fc12345]]) {
    const { memory, session } = await fixture();
    new DataView(memory.buffer).setUint32(offset, value, true);
    const before = snapshot(memory);
    assert.throws(() => capture(session, GUID, BUILD));
    assert.deepEqual(snapshot(memory), before);
  }
  const { session } = await fixture();
  assert.throws(() => capture(session, '0x112233445566aabc', BUILD), /GUID/);
});

test('readable layout differences remain diagnostic facts, not implicit compatibility approval', async () => {
  const { memory, session } = await fixture();
  const view = new DataView(memory.buffer);
  view.setUint32(ROW + 4, 0x7fc12345, true);
  view.setFloat32(ROW + 20, 14, true);
  view.setFloat32(ROW - 128, 60000, true);
  view.setFloat32(ROW - 68, Infinity, true);
  view.setFloat32(ROW - 56, 10, true);
  view.setFloat32(ROW - 112, NaN, true);
  const before = snapshot(memory);
  const result = capture(session, GUID, BUILD);
  assert.equal(result.speedTable[1], null);
  assert.equal(result.speedBits[1], 0x7fc12345);
  assert.equal(result.speedTable[5], 14);
  assert.equal(result.primaryXYZ.x, 60000);
  assert.equal(result.cachedXYZ.x, null);
  assert.equal(result.copiedFacing, null);
  for (const key of ['baselineSpeedTable', 'runBaseline7', 'flightBaseline7', 'primaryXYZInBounds',
    'cachedXYZInBounds', 'facingInBounds', 'copiedFacingInBounds']) assert.equal(result.checks[key], false, key);
  assert.equal(result.checks.stableIdentity, true);
  assert.deepEqual(snapshot(memory), before);
});

test('provider replacement during capture is detected without writing either memory', async () => {
  const { memory, session, replace } = await fixture(true);
  const replacement = makeMemory(true);
  const before = snapshot(memory), replacementBefore = snapshot(replacement);
  const load = Atomics.load;
  Atomics.load = function (view, index) {
    const result = Reflect.apply(load, Atomics, arguments);
    if (view.byteOffset + index * 4 === ROW + 4) replace(replacement);
    return result;
  };
  try {
    assert.throws(() => capture(session, GUID, BUILD), /перезапущена|изменил/);
    assert.deepEqual(snapshot(memory), before);
    assert.deepEqual(snapshot(replacement), replacementBefore);
  } finally { Atomics.load = load; }
});

test('changed live identity during the field snapshot is rejected', async () => {
  for (const offset of [ROW - 2064, ROW - 2024, DESCRIPTOR + 8, DESCRIPTOR + 16]) {
    const { memory, session } = await fixture(true);
    const load = Atomics.load;
    let changed = false;
    Atomics.load = function (view, index) {
      const result = Reflect.apply(load, Atomics, arguments);
      if (!changed && view.byteOffset + index * 4 === ROW - 76) {
        changed = true;
        new DataView(memory.buffer).setUint32(offset, offset === DESCRIPTOR + 16 ? 0x40000000 : 1, true);
      }
      return result;
    };
    try { assert.throws(() => capture(session, GUID, BUILD), /изменил/); }
    finally { Atomics.load = load; }
  }
});

test('report changes, cancellation and buffer growth during capture invalidate the result', async () => {
  for (const change of [source => source.session.cancel(), source => { source.session.report = { ...source.session.report }; },
    source => { source.session.report.truncated = true; }, source => source.memory.grow(1)]) {
    const source = await fixture(true);
    const load = Atomics.load;
    let changed = false;
    Atomics.load = function (view, index) {
      const result = Reflect.apply(load, Atomics, arguments);
      if (!changed && view.byteOffset + index * 4 === ROW - 76) { changed = true; change(source); }
      return result;
    };
    try { assert.throws(() => capture(source.session, GUID, BUILD), /изменил/); }
    finally { Atomics.load = load; }
  }
});

test('provider replacement during the final descriptor read is detected by the final identity boundary', async () => {
  const { memory, session, replace } = await fixture(true);
  const load = Atomics.load;
  let headerReads = 0;
  Atomics.load = function (view, index) {
    const result = Reflect.apply(load, Atomics, arguments);
    if (view.byteOffset + index * 4 === DESCRIPTOR + 16 && ++headerReads === 2) replace(makeMemory(true));
    return result;
  };
  const before = snapshot(memory);
  try {
    assert.throws(() => capture(session, GUID, BUILD), /перезапущена|изменил/);
    assert.deepEqual(snapshot(memory), before);
  } finally { Atomics.load = load; }
});

test('failed Firefox atomic-read access fails closed without changing memory', async () => {
  const { memory, session } = await fixture(true);
  const before = snapshot(memory);
  const load = Atomics.load;
  Atomics.load = () => { throw new Error('permission denied'); };
  try {
    assert.throws(() => capture(session, GUID, BUILD), /permission denied/);
    assert.deepEqual(snapshot(memory), before);
  } finally { Atomics.load = load; }
});

test('a successful unknown-build snapshot cannot grant access after the live structure changes', async () => {
  const { memory, session } = await fixture();
  const captured = capture(session, GUID, BUILD);
  assert.equal(captured.checks.stableIdentity, true);
  session.report.profileSnapshot = captured;
  const view = new DataView(memory.buffer);
  for (const [offset, value, message] of [[ROW + 8, 8, /Якорь таблицы/],
    [ROW - 112, 2.5, /поля направления расходятся/]]) {
    const original = view.getUint32(offset, true);
    view.setFloat32(offset, value, true);
    const before = snapshot(memory);
    for (const name of ['trial', 'teleport', 'flight']) {
      const api = require(path.resolve(__dirname, `../${name}.js`));
      assert.throws(() => api.prepare(session, GUID, BUILD), message, name);
      assert.deepEqual(snapshot(memory), before, `${name} must not write after a fresh compatibility failure`);
    }
    assert.equal(session.report.profileSnapshot, captured, 'the stale snapshot is present but cannot grant access');
    view.setUint32(offset, original, true);
  }
});
