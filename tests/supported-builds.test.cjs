'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = name => path.resolve(__dirname, '../', name);
const { Session } = require(source('engine.js'));
const speedAPI = require(source('trial.js'));
const flightAPI = require(source('flight.js'));
const teleportAPI = require(source('teleport.js'));

const BUILDS = ['a22f80cc8c', '72ac832f86', 'ffeeddccbb'];
const GUID = '0x1122334455667788';
const ROW = 8192;
const DESCRIPTOR = ROW + 4320;
const FLAGS = ROW - 76;
const ORIGINAL_FLAGS = 0x80000000;
const PRIMARY_XYZ = [ROW - 128, ROW - 124, ROW - 120];
const CACHED_XYZ = [ROW - 68, ROW - 64, ROW - 60];
const ORIGINAL = { x: -4844.125, y: -868.5, z: 501.75 };
const TARGET = { x: -4834.125, y: -864.5, z: 506.75 };
const snapshot = memory => Buffer.from(new Uint8Array(memory.buffer));
const CONTROLLERS = { speed: speedAPI, flight: flightAPI, teleport: teleportAPI };

function rejectsWithoutWrites(memory, callback, label) {
  const before = snapshot(memory);
  const restore = [];
  let writes = 0;
  for (const name of ['setUint32', 'setFloat32']) {
    const original = DataView.prototype[name];
    DataView.prototype[name] = function (...args) {
      if (this.buffer === memory.buffer) writes++;
      return Reflect.apply(original, this, args);
    };
    restore.push(() => { DataView.prototype[name] = original; });
  }
  for (const name of ['compareExchange', 'exchange', 'store']) {
    const original = Atomics[name];
    Atomics[name] = function (array, ...args) {
      if (array.buffer === memory.buffer) writes++;
      return Reflect.apply(original, Atomics, [array, ...args]);
    };
    restore.push(() => { Atomics[name] = original; });
  }
  try {
    assert.throws(callback, undefined, label);
    assert.equal(writes, 0, `${label}: no game write or CAS is attempted`);
    assert.deepEqual(snapshot(memory), before, `${label}: game memory stays unchanged`);
  } finally {
    for (const reset of restore.reverse()) reset();
  }
}

async function fixture(shared) {
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(memory.buffer);
  [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14].forEach((value, index) =>
    view.setFloat32(ROW + index * 4, value, true));
  view.setUint32(ROW - 2064, DESCRIPTOR, true);
  view.setUint32(ROW - 104, DESCRIPTOR, true);
  view.setBigUint64(ROW - 2024, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + 8, 25, true);
  view.setUint32(DESCRIPTOR + 12, 0, true);
  view.setFloat32(DESCRIPTOR + 16, 1, true);
  for (const offsets of [PRIMARY_XYZ, CACHED_XYZ])
    [ORIGINAL.x, ORIGINAL.y, ORIGINAL.z].forEach((value, index) =>
      view.setFloat32(offsets[index], value, true));
  view.setFloat32(ROW - 56, 1.5, true);
  view.setFloat32(ROW - 112, 1.5, true);
  view.setUint32(FLAGS, ORIGINAL_FLAGS, true);
  const session = new Session(() => memory);
  session.connect();
  await session.scan({ guid: GUID });
  return { memory, session, view };
}

for (const build of BUILDS) {
  for (const shared of [false, true]) {
    test(`${build}: speed, flight and teleport share one verified character (${shared ? 'shared' : 'ordinary'})`, async t => {
      const { memory, session, view } = await fixture(shared);
      const before = snapshot(memory);
      const speed = speedAPI.prepare(session, GUID, build);
      const flight = flightAPI.prepare(session, GUID, build);
      const teleport = teleportAPI.prepare(session, GUID, build);
      assert.deepEqual(snapshot(memory), before, 'preparing the three controllers does not write');
      t.mock.timers.enable({ apis: ['setTimeout'] });
      const pending = speed.start({ multiplier: 2, delayMs: 0, durationMs: null });
      let flightStop, speedStop, completed;
      try {
        t.mock.timers.tick(0);
        assert.equal(speed.active, true);
        assert.equal(view.getFloat32(ROW + 4, true), 14);
        assert.equal(view.getFloat32(ROW + 20, true), 14);
        const expected = Buffer.from(before);
        expected.writeFloatLE(14, ROW + 4);
        expected.writeFloatLE(14, ROW + 20);
        assert.deepEqual(snapshot(memory), expected, 'speed changes only run and flight speed');

        assert.equal(flight.enable().stage, 'active');
        assert.equal(flight.active, true);
        expected.writeUInt32LE(0x83000000, FLAGS);
        assert.deepEqual(snapshot(memory), expected, 'flight changes only its two flag bits');

        const result = teleport.moveTo(TARGET);
        assert.equal(result.stage, 'moved');
        assert.deepEqual(result.before, ORIGINAL);
        assert.deepEqual(result.after, TARGET);
        for (const offsets of [PRIMARY_XYZ, CACHED_XYZ])
          [TARGET.x, TARGET.y, TARGET.z].forEach((value, index) => expected.writeFloatLE(value, offsets[index]));
        assert.deepEqual(snapshot(memory), expected, 'teleport adds only the two XYZ vectors');
        assert.deepEqual(teleport.readPosition(), { ...TARGET, facing: 1.5 });
        assert.deepEqual(teleport.diagnosePosition(), { current: TARGET, cached: TARGET, separation: 0 });

        t.mock.timers.tick(500);
        assert.equal(speed.active, true);
        assert.equal(flight.active, true);
        assert.deepEqual(snapshot(memory), expected, 'both monitors preserve the combined state without writes');
      } finally {
        flightStop = flight.disable();
        speedStop = speed.stop();
        completed = await pending;
      }
      assert.equal(flightStop.stage, 'disabled');
      assert.equal(speedStop.stage, 'restored');
      assert.equal(completed.stage, 'restored');
      assert.equal(speed.active, false);
      assert.equal(flight.active, false);
      assert.equal(view.getFloat32(ROW + 4, true), 7);
      assert.equal(view.getFloat32(ROW + 20, true), 7);
      assert.equal(view.getUint32(FLAGS, true), ORIGINAL_FLAGS);
      const after = Buffer.from(before);
      for (const offsets of [PRIMARY_XYZ, CACHED_XYZ])
        [TARGET.x, TARGET.y, TARGET.z].forEach((value, index) => after.writeFloatLE(value, offsets[index]));
      assert.deepEqual(snapshot(memory), after, 'cleanup restores speed and flags while retaining the requested position');
      t.mock.timers.tick(5000);
      assert.deepEqual(snapshot(memory), after, 'cleanup leaves no delayed mutation');
    });
  }
}

for (const shared of [false, true]) {
  test(`all write controllers reject malformed build identifiers (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { memory, session } = await fixture(shared);
    for (const build of ['', 'updated', 'ffeeddccbg', 'a'.repeat(65), undefined])
      for (const [name, api] of Object.entries(CONTROLLERS))
        rejectsWithoutWrites(memory, () => api.prepare(session, GUID, build), `${name}, build ${String(build)}`);
  });
}

for (const build of BUILDS) {
  for (const shared of [false, true]) {
    test(`${build}: all write controllers reject live anchor changes (${shared ? 'shared' : 'ordinary'})`, async () => {
      for (const [label, offset, value] of [
        ['fixed speed anchor changed after discovery', ROW + 8, 99],
        ['copied facing disagrees with the current facing', ROW - 112, 2.5]
      ]) {
        const { memory, session, view } = await fixture(shared);
        view.setFloat32(offset, value, true);
        for (const [name, api] of Object.entries(CONTROLLERS))
          rejectsWithoutWrites(memory, () => api.prepare(session, GUID, build), `${name}: ${label}`);
      }
    });
  }
}
