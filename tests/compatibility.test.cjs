'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Session } = require(path.resolve(__dirname, '../engine.js'));
const { check, inspect } = require(path.resolve(__dirname, '../compatibility.js'));
const GUID = '0x112233445566aabb';
const UNKNOWN_BUILD = 'ffeeddccbb';
const OLD_BUILD = 'a22f80cc8c';
const ROW = 8192, DESCRIPTOR = ROW + 4320;
const BASELINE = [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14];
const snapshot = memory => Buffer.from(new Uint8Array(memory.buffer));

async function fixture(shared = false) {
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(memory.buffer);
  BASELINE.forEach((value, index) => view.setFloat32(ROW + index * 4, value, true));
  for (const offset of [-2064, -104]) view.setUint32(ROW + offset, DESCRIPTOR, true);
  view.setBigUint64(ROW - 2024, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + 8, 25, true);
  view.setFloat32(DESCRIPTOR + 16, 1, true);
  for (const offset of [-128, -68]) [-4844, -868, 501].forEach((value, index) =>
    view.setFloat32(ROW + offset + index * 4, value, true));
  for (const offset of [-56, -112]) view.setFloat32(ROW + offset, 1.5, true);
  view.setUint32(ROW - 76, 0x80000000, true);
  let current = memory;
  const session = new Session(() => current);
  session.connect();
  await session.scan({ guid: GUID });
  return { memory, session, view, replace(next) { current = next; } };
}

for (const shared of [false, true]) {
  test(`a fresh matching unknown build passes every feature without modifying memory (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { memory, session } = await fixture(shared);
    const before = snapshot(memory);
    const originalReport = session.report;
    for (const build of [UNKNOWN_BUILD, OLD_BUILD]) {
      for (const feature of ['speed', 'flight', 'teleport']) {
        const proof = check(session, GUID, build, { feature });
        assert.equal(proof.mode, 'read_only');
        assert.equal(proof.profile, 'lasthavens-wotlk-layout-v1');
        assert.equal(proof.match, 'fresh_structure');
        assert.equal(proof.build, build);
        assert.equal(proof.row, '0x2000');
        assert.equal(proof.feature, feature);
        assert.equal(proof.activeSpeed, false);
        assert.equal(Object.isFrozen(proof), true);
      }
    }
    const result = inspect(session, GUID, UNKNOWN_BUILD);
    assert.equal(result.compatible, true);
    assert.equal(result.reason, '');
    assert.deepEqual(result.features, { speed: true, flight: true, teleport: true });
    assert.deepEqual(snapshot(memory), before);
    assert.equal(session.report, originalReport);
  });
}

test('cached profileSnapshot and prior successful hash never grant later compatibility', async () => {
  const { session, view } = await fixture();
  session.report.profileSnapshot = { checks: { stableIdentity: true }, compatible: true,
    speedTable: BASELINE, features: { speed: true, flight: true, teleport: true } };
  assert.equal(check(session, GUID, UNKNOWN_BUILD).match, 'fresh_structure');
  view.setFloat32(ROW + 8, 8, true);
  for (const build of [UNKNOWN_BUILD, OLD_BUILD]) {
    assert.throws(() => check(session, GUID, build), /R\+8/);
    const result = inspect(session, GUID, build);
    assert.equal(result.compatible, false);
    assert.equal(result.profile, null);
    assert.deepEqual(result.features, { speed: false, flight: false, teleport: false });
  }
});

test('all seven fixed speed anchors are checked even when the other anchors match', async () => {
  for (const index of [0, 2, 3, 4, 6, 7, 8]) {
    const { session, view } = await fixture();
    view.setFloat32(ROW + index * 4, BASELINE[index] + 0.001, true);
    assert.throws(() => check(session, GUID, UNKNOWN_BUILD), new RegExp(`R\\+${index * 4}`));
  }
  const { session, view } = await fixture();
  view.setFloat32(ROW + 28, 3.14159393, true); // Observed older-client rounding.
  assert.equal(check(session, GUID, UNKNOWN_BUILD).match, 'fresh_structure');
});

test('baseline speed requires exact original float32 bits, including both words', async () => {
  for (const offset of [ROW + 4, ROW + 20]) {
    const { session, view } = await fixture();
    view.setUint32(offset, 0x40e00001, true);
    for (const feature of ['speed', 'flight', 'teleport'])
      assert.throws(() => check(session, GUID, UNKNOWN_BUILD, { feature }), /исходные скорости/);
  }
});

test('active paired speed is allowed only with explicit opt-in for flight or teleport', async () => {
  const { session, view } = await fixture(true);
  for (const speed of [7, 8.75, 14, 70]) {
    view.setFloat32(ROW + 4, speed, true);
    view.setFloat32(ROW + 20, speed, true);
    for (const feature of ['flight', 'teleport']) {
      assert.equal(check(session, GUID, UNKNOWN_BUILD, { feature, allowActiveSpeed: true }).activeSpeed, speed !== 7);
      if (speed !== 7) assert.throws(() => check(session, GUID, UNKNOWN_BUILD, { feature }), /исходные скорости/);
    }
    if (speed !== 7)
      assert.throws(() => check(session, GUID, UNKNOWN_BUILD, { feature: 'speed', allowActiveSpeed: true }), /исходные скорости/);
  }
  const result = inspect(session, GUID, UNKNOWN_BUILD);
  assert.equal(result.compatible, true);
  assert.deepEqual(result.features, { speed: false, flight: true, teleport: true });
  assert.match(result.featureReasons.speed, /исходные скорости/);
});

test('active-speed equality is bit-exact and the allowed finite interval is 7 through 70', async () => {
  const { session, view } = await fixture();
  view.setFloat32(ROW + 4, 14, true);
  view.setUint32(ROW + 20, 0x41600001, true);
  assert.throws(() => check(session, GUID, UNKNOWN_BUILD, { feature: 'flight', allowActiveSpeed: true }), /различаются/);
  for (const speed of [6.999, 70.001, NaN, Infinity]) {
    view.setFloat32(ROW + 4, speed, true);
    view.setFloat32(ROW + 20, speed, true);
    assert.throws(() => check(session, GUID, UNKNOWN_BUILD, { feature: 'teleport', allowActiveSpeed: true }), /7…70/);
  }
});

test('facing comparison is circular but rejects divergent, nonfinite or out-of-range angles', async () => {
  const { session, view } = await fixture();
  view.setFloat32(ROW - 56, 0.001, true);
  view.setFloat32(ROW - 112, 2 * Math.PI - 0.001, true);
  assert.equal(check(session, GUID, UNKNOWN_BUILD).match, 'fresh_structure');
  view.setFloat32(ROW - 112, 0.020, true);
  assert.equal(check(session, GUID, UNKNOWN_BUILD).match, 'fresh_structure');
  view.setFloat32(ROW - 112, 0.022, true);
  assert.throws(() => check(session, GUID, UNKNOWN_BUILD), /расходятся.*0,02/);
  for (const value of [NaN, Infinity, -4, 7]) {
    view.setFloat32(ROW - 112, value, true);
    assert.throws(() => check(session, GUID, UNKNOWN_BUILD), /допустимый угол/);
  }
});

test('XYZ validation uses bounded finite coordinates and Euclidean copy separation', async () => {
  const { session, view } = await fixture();
  for (const offset of [-128, -68]) [0, 0, 0].forEach((value, index) => view.setFloat32(ROW + offset + index * 4, value, true));
  view.setFloat32(ROW - 68, 64, true);
  assert.equal(check(session, GUID, UNKNOWN_BUILD).match, 'fresh_structure');
  view.setFloat32(ROW - 64, 1, true);
  assert.throws(() => check(session, GUID, UNKNOWN_BUILD), /64 единицы/);
  view.setFloat32(ROW - 68, 0, true);
  view.setFloat32(ROW - 64, 0, true);
  for (const [offset, value] of [[-128, 50001], [-64, -50001], [-120, 20001], [-60, NaN]]) {
    view.setFloat32(ROW + offset, value, true);
    assert.throws(() => check(session, GUID, UNKNOWN_BUILD), /координатных копий/);
    view.setFloat32(ROW + offset, 0, true);
  }
});

test('the unsigned high flag bit is mandatory for every build without requiring unchanged movement bits', async () => {
  const { session, view } = await fixture();
  for (const flags of [0x80000000, 0x80000001, 0x80000002, 0x83000000]) {
    view.setUint32(ROW - 76, flags, true);
    assert.equal(check(session, GUID, UNKNOWN_BUILD).match, 'fresh_structure');
  }
  for (const build of [OLD_BUILD, UNKNOWN_BUILD]) {
    view.setUint32(ROW - 76, 0x03000000, true);
    assert.throws(() => check(session, GUID, build), /старший бит/);
  }
});

test('inspect captures once and never throws for capture errors or invalid metadata', async () => {
  const { session } = await fixture(true);
  const load = Atomics.load;
  let headerReads = 0;
  Atomics.load = function (word, index) {
    if (word.byteOffset + index * 4 === DESCRIPTOR + 8) headerReads++;
    return Reflect.apply(load, Atomics, arguments);
  };
  try {
    assert.equal(inspect(session, GUID, UNKNOWN_BUILD).compatible, true);
    assert.equal(headerReads, 2, 'one capture reads identity before and after fields');
  } finally { Atomics.load = load; }
  for (const [source, guid, build] of [[session, GUID, 'bad'], [session, '0x123', UNKNOWN_BUILD],
    [null, GUID, UNKNOWN_BUILD], [session, '0x112233445566aabc', UNKNOWN_BUILD]]) {
    const result = inspect(source, guid, build);
    assert.equal(result.compatible, false);
    assert.equal(result.profile, null);
    assert.ok(result.reason);
    assert.deepEqual(result.features, { speed: false, flight: false, teleport: false });
  }
});

test('identity changes after a successful inspection still fail the next fresh check', async () => {
  const { session, view } = await fixture();
  assert.equal(inspect(session, GUID, UNKNOWN_BUILD).compatible, true);
  view.setUint32(ROW - 2064, DESCRIPTOR + 4, true);
  assert.throws(() => check(session, GUID, UNKNOWN_BUILD), /Ссылки объекта/);
});

test('invalid feature options are rejected instead of coercing an active-speed bypass', async () => {
  const { session } = await fixture();
  for (const options of [null, [], 'flight', { feature: 'noclip' }, { allowActiveSpeed: 'true' }])
    assert.throws(() => check(session, GUID, UNKNOWN_BUILD, options));
});
