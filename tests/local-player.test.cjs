'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const localPlayer = require('../local-player.js');
const { Session } = require('../engine.js');
const compatibility = require('../compatibility.js');
const speedAPI = require('../trial.js');
const flightAPI = require('../flight.js');
const teleportAPI = require('../teleport.js');

const PROFILE = 'shadopan-mop-layout-v1';
const BUILD = 'ff0e47602830';
const CURRENT_BUILD = '5352a13c4145';
const FUTURE_BUILD = 'ffeeddccbb9988776655';
const COMPATIBLE_BUILDS = Object.freeze([
  'abcdef', '3bc3d80ed', 'a'.repeat(10), CURRENT_BUILD, FUTURE_BUILD, 'a'.repeat(64)
]);
const MANAGER_POINTER = 0x15d57c4;
const PLAYER_POINTER = 0x162049c;
const BYTES = 0x1640000;
const MANAGER = 0x1000;
const PLAYER = 0x4000;
const DESCRIPTOR = 0x8000;
const GUID = 0x011700000000aabbn;
const snapshot = buffer => Buffer.from(new Uint8Array(buffer));

function roots(view, shift, manager = MANAGER, player = PLAYER) {
  view.setUint32(MANAGER_POINTER + shift, manager, true);
  view.setUint32(PLAYER_POINTER + shift, player, true);
}

function fixture(shared, rootShift = 0) {
  const memory = new WebAssembly.Memory({ initial: BYTES / 65536, maximum: BYTES / 65536, shared });
  const buffer = memory.buffer;
  const view = new DataView(buffer);
  function character(player, descriptor, guid) {
    view.setUint32(player + 4, descriptor, true);
    view.setBigUint64(player + 40, guid, true);
    view.setUint32(player + 2220 - 92, descriptor, true);
    view.setBigUint64(descriptor, guid, true);
    view.setUint32(descriptor + 16, 25, true);
    view.setUint32(descriptor + 20, 0, true);
    view.setFloat32(descriptor + 28, 1, true);
    const row = player + 2220;
    [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14].forEach((value, index) =>
      view.setFloat32(row + index * 4, value, true));
    for (const offset of [-116, -68]) [-8913.5, -126.5, 81.5].forEach((value, index) =>
      view.setFloat32(row + offset + index * 4, value, true));
    view.setFloat32(row - 56, 1.5, true);
    view.setFloat32(row - 100, 1.5, true);
    view.setUint32(row - 76, 0, true);
  }
  roots(view, rootShift);
  view.setBigUint64(MANAGER + 232, GUID, true);
  view.setUint32(MANAGER + 240, 0, true);
  character(PLAYER, DESCRIPTOR, GUID);
  return { memory, buffer, view, character };
}

function readDuring(shared, buffer, onRead, build = BUILD) {
  const get = DataView.prototype.getUint32;
  const load = Atomics.load;
  if (shared) {
    Atomics.load = function (words, index) {
      if (words.buffer === buffer) onRead(index * 4);
      return Reflect.apply(load, Atomics, arguments);
    };
  } else {
    DataView.prototype.getUint32 = function (offset) {
      if (this.buffer === buffer) onRead(offset);
      return Reflect.apply(get, this, arguments);
    };
  }
  try { return localPlayer.read(buffer, PROFILE, build); }
  finally {
    DataView.prototype.getUint32 = get;
    Atomics.load = load;
  }
}

test('automatic ownership accepts valid build identifiers and validates the supported profile separately', () => {
  for (const build of [BUILD, ...COMPATIBLE_BUILDS])
    assert.equal(localPlayer.supports(PROFILE, build), true);
  // Site routing chooses the profile; a valid loader hash is not a profile allowlist.
  assert.equal(localPlayer.supports('lasthavens-wotlk-layout-v1', BUILD), true);
  assert.equal(localPlayer.supports('lasthavens-wotlk-layout-v1', 'a'.repeat(10)), true);
  for (const build of ['abcdef', '3bc3d80ed'])
    assert.equal(localPlayer.supports('lasthavens-wotlk-layout-v1', build), false);
  for (const [profile, build] of [
    ['unknown-profile', BUILD], [undefined, BUILD], [{}, BUILD],
    [PROFILE, undefined], [PROFILE, null], [PROFILE, ''], [PROFILE, 'short'],
    [PROFILE, 'abcde'], [PROFILE, '3BC3D80ED'], [PROFILE, '3bc3d80ed\n'],
    [PROFILE, 'g'.repeat(12)], [PROFILE, 'a'.repeat(65)],
    [PROFILE, { toString() { throw new Error('coercion'); } }]
  ]) {
    assert.equal(localPlayer.supports(profile, build), false);
    assert.throws(() => localPlayer.read(null, profile, build), /не поддержано/);
  }
});

test('browser API is immutable and reinjection keeps the same module', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../profiles.js'), 'utf8'), context);
  const source = fs.readFileSync(path.resolve(__dirname, '../local-player.js'), 'utf8');
  vm.runInContext(source, context);
  const first = context.HWoWLocalPlayer;
  assert.equal(first.supports(PROFILE, BUILD), true);
  assert.equal(Object.isFrozen(first), true);
  vm.runInContext(source, context);
  assert.equal(context.HWoWLocalPlayer, first);
});

for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';

  test(`reads the authoritative local player and ignores another matching player (${label})`, () => {
    const { buffer, character } = fixture(shared);
    character(0xc000, 0xf000, 0x011700000000bbccn);
    const before = snapshot(buffer);
    const result = localPlayer.read(buffer, PROFILE, BUILD);
    assert.deepEqual(result, {
      guid: '0x011700000000aabb', row: PLAYER + 2220, descriptor: DESCRIPTOR,
      player: PLAYER, manager: MANAGER, map: 0
    });
    assert.equal(Object.isFrozen(result), true);
    assert.deepEqual(snapshot(buffer), before);
  });

  test(`uses atomic shared reads and never writes game memory (${label})`, () => {
    const { buffer } = fixture(shared);
    const set = DataView.prototype.setUint32;
    const load = Atomics.load;
    const store = Atomics.store;
    const exchange = Atomics.compareExchange;
    const observed = new Set();
    DataView.prototype.setUint32 = function () {
      assert.notEqual(this.buffer, buffer, 'no DataView write to game memory');
      return Reflect.apply(set, this, arguments);
    };
    Atomics.load = function (words, index) {
      if (words.buffer === buffer) observed.add(index * 4);
      return Reflect.apply(load, Atomics, arguments);
    };
    Atomics.store = Atomics.compareExchange = () => { throw new Error('unexpected atomic write'); };
    try { localPlayer.read(buffer, PROFILE, BUILD); }
    finally {
      DataView.prototype.setUint32 = set;
      Atomics.load = load;
      Atomics.store = store;
      Atomics.compareExchange = exchange;
    }
    if (shared) {
      for (const offset of [MANAGER_POINTER, PLAYER_POINTER, MANAGER + 232,
        MANAGER + 236, MANAGER + 240, PLAYER + 4, PLAYER + 40,
        PLAYER + 44, DESCRIPTOR, DESCRIPTOR + 4, DESCRIPTOR + 28])
        assert.equal(observed.has(offset), true, `missing atomic read at ${offset}`);
    } else assert.equal(observed.size, 0);
  });

  test(`rejects missing world state, stale pointers, invalid headers, and bounds (${label})`, () => {
    const cases = [
      [MANAGER_POINTER, 0], [PLAYER_POINTER, 0],
      [MANAGER_POINTER, MANAGER + 1], [PLAYER_POINTER, PLAYER + 1],
      [MANAGER_POINTER, BYTES - 4], [PLAYER_POINTER, BYTES - 4],
      [PLAYER + 4, 0], [PLAYER + 4, DESCRIPTOR + 1], [PLAYER + 4, BYTES - 4],
      [PLAYER_POINTER, 0x12000],
      [MANAGER + 232, 0], [MANAGER + 236, 0], [MANAGER + 240, 0xffffffff],
      [PLAYER + 40, 0xaabc], [PLAYER + 44, 0x01180000],
      [PLAYER + 2220 - 92, DESCRIPTOR + 4],
      [DESCRIPTOR, 0xaabc], [DESCRIPTOR + 4, 0x01180000],
      [DESCRIPTOR + 16, 9], [DESCRIPTOR + 20, 1],
      [DESCRIPTOR + 28, 0x7fc00000], [DESCRIPTOR + 28, 0x7f800000],
      [DESCRIPTOR + 28, 0], [DESCRIPTOR + 28, 0x42c80000]
    ];
    for (const [offset, value] of cases) {
      const { buffer, view } = fixture(shared);
      view.setUint32(offset, value, true);
      const before = snapshot(buffer);
      assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD), undefined, `field ${offset}=${value}`);
      assert.deepEqual(snapshot(buffer), before);
    }
    const { buffer, view } = fixture(shared);
    view.setBigUint64(MANAGER + 232, 0n, true);
    assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD), /ещё не сообщил/);
  });

  test(`detects a changed manager, player, map, and GUID between snapshots (${label})`, () => {
    for (const change of ['manager', 'player', 'map', 'guid']) {
      const { buffer, view, character } = fixture(shared);
      let reads = 0;
      character(0xc000, 0xf000, GUID);
      view.setBigUint64(0x2000 + 232, GUID, true);
      view.setUint32(0x2000 + 240, 0, true);
      assert.throws(() => readDuring(shared, buffer, offset => {
        if (offset !== MANAGER_POINTER || ++reads !== 2) return;
        if (change === 'manager') view.setUint32(MANAGER_POINTER, 0x2000, true);
        if (change === 'player') view.setUint32(PLAYER_POINTER, 0xc000, true);
        if (change === 'map') view.setUint32(MANAGER + 240, 870, true);
        if (change === 'guid') {
          const next = GUID + 1n;
          view.setBigUint64(MANAGER + 232, next, true);
          view.setBigUint64(PLAYER + 40, next, true);
          view.setBigUint64(DESCRIPTOR, next, true);
        }
      }), /изменился/, change);
    }
  });

  test(`rejects a GUID torn across two word reads (${label})`, () => {
    const { buffer, view } = fixture(shared);
    let changed = false;
    assert.throws(() => readDuring(shared, buffer, offset => {
      if (offset === MANAGER + 236 && !changed) {
        changed = true;
        view.setBigUint64(MANAGER + 232, 0x011800000000bbccn, true);
      }
    }), /не подтверждена/);
  });
}

test('rejects unknown, detached, and undersized buffers', () => {
  for (const value of [null, {}, new Uint8Array(32), new ArrayBuffer(32)])
    assert.throws(() => localPlayer.read(value, PROFILE, BUILD));
  const buffer = new ArrayBuffer(BYTES);
  structuredClone(buffer, { transfer: [buffer] });
  assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD));
});

for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';

  test(`normal session discovers the active player without a saved GUID (${label})`, () => {
    const { memory, buffer, character } = fixture(shared);
    character(0xc000, 0xf000, 0x011700000000bbccn);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const before = snapshot(buffer);
    const report = session.discoverPlayer(BUILD);
    assert.equal(report.guid, '0x011700000000aabb');
    assert.equal(report.complete, true);
    assert.equal(report.truncated, false);
    assert.equal(report.localPlayer.source, 'object_manager');
    assert.equal(report.localPlayer.map, 0);
    assert.equal(report.speedCandidates.length, 1);
    assert.equal(report.speedCandidates[0].address, `0x${(PLAYER + 2220).toString(16)}`);
    const inspected = compatibility.inspect(session, report.guid, BUILD);
    assert.deepEqual(inspected.features, { speed: true, flight: true, teleport: true });
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.ok(api.prepare(session, report.guid, BUILD));
    assert.deepEqual(snapshot(buffer), before);
  });

  test(`failed rediscovery invalidates the previous report (${label})`, () => {
    const { memory, view, buffer } = fixture(shared);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const report = session.discoverPlayer(BUILD);
    view.setUint32(MANAGER_POINTER, 0, true);
    const before = snapshot(buffer);
    assert.throws(() => session.discoverPlayer(BUILD));
    assert.equal(session.report.complete, false);
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.throws(() => api.prepare(session, report.guid, BUILD));
    assert.deepEqual(snapshot(buffer), before);
  });

  for (const change of ['guid', 'map']) {
    test(`session ownership guard rejects a changed ${change} before writes and reconnect recovers (${label})`, async () => {
      const { memory, buffer, view, character } = fixture(shared);
      const session = new Session(() => memory, PROFILE);
      session.connect();
      const report = session.discoverPlayer(BUILD);
      const speed = speedAPI.prepare(session, report.guid, BUILD);
      const flight = flightAPI.prepare(session, report.guid, BUILD);
      const teleport = teleportAPI.prepare(session, report.guid, BUILD);
      if (change === 'guid') view.setBigUint64(MANAGER + 232, GUID + 1n, true);
      else view.setUint32(MANAGER + 240, 870, true);
      const changedByGame = snapshot(buffer);
      assert.throws(() => session.view());
      await assert.rejects(speed.start({ delayMs: 0, durationMs: null }));
      assert.equal(flight.enable().stage, 'unconfirmed');
      assert.notEqual(teleport.moveTo({ x: -8912.5, y: -126.5, z: 81.5 }).stage, 'moved');
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.throws(() => api.prepare(session, report.guid, BUILD));
      assert.deepEqual(snapshot(buffer), changedByGame);
      if (change === 'guid') character(PLAYER, DESCRIPTOR, GUID + 1n);
      session.connect();
      const recovered = session.discoverPlayer(BUILD);
      assert.equal(recovered.guid, change === 'guid' ? '0x011700000000aabc' : '0x011700000000aabb');
      assert.equal(recovered.localPlayer.map, change === 'map' ? 870 : 0);
      assert.equal(session.view(), buffer);
      assert.equal(compatibility.inspect(session, recovered.guid, BUILD).compatible, true);
    });
  }
}

for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';

  test(`reallocated same-GUID player retires active controllers and reconnects to the new object (${label})`, async t => {
    const { memory, buffer, view, character } = fixture(shared);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const original = session.discoverPlayer(BUILD);
    const oldSpeed = speedAPI.prepare(session, original.guid, BUILD);
    const oldFlight = flightAPI.prepare(session, original.guid, BUILD);
    const oldRow = PLAYER + 2220;
    const newPlayer = 0xc000;
    const newDescriptor = 0xf000;
    const newRow = newPlayer + 2220;
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let oldPending;
    let newPending;
    let newSpeed;
    let newFlight;
    try {
      oldPending = oldSpeed.start({ multiplier: 2, delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      assert.equal(oldSpeed.active, true);
      assert.equal(oldFlight.enable().stage, 'active');
      assert.equal(view.getFloat32(oldRow + 4, true), 14);
      assert.equal(view.getUint32(oldRow - 76, true), 0x01800000);

      character(newPlayer, newDescriptor, GUID);
      view.setUint32(PLAYER_POINTER, newPlayer, true);
      const changedByGame = snapshot(buffer);
      assert.throws(() => session.view(), /изменились/);
      assert.equal(oldSpeed.stop().stage, 'unconfirmed');
      assert.equal(oldFlight.disable().stage, 'unconfirmed');
      assert.equal((await oldPending).stage, 'unconfirmed');
      assert.equal(oldSpeed.active, false);
      assert.equal(oldFlight.active, false);
      t.mock.timers.tick(1000);
      assert.deepEqual(snapshot(buffer), changedByGame);

      session.connect();
      const recovered = session.discoverPlayer(BUILD);
      assert.equal(recovered.guid, original.guid);
      assert.equal(recovered.localPlayer.map, original.localPlayer.map);
      assert.equal(recovered.speedCandidates[0].address, `0x${newRow.toString(16)}`);
      assert.equal(recovered.descriptorCandidates[0].address, `0x${newDescriptor.toString(16)}`);
      newSpeed = speedAPI.prepare(session, recovered.guid, BUILD);
      newFlight = flightAPI.prepare(session, recovered.guid, BUILD);
      const newTeleport = teleportAPI.prepare(session, recovered.guid, BUILD);
      assert.equal(newSpeed.active, false);
      assert.equal(newFlight.active, false);
      assert.deepEqual(snapshot(buffer), changedByGame);

      newPending = newSpeed.start({ multiplier: 1.5, delayMs: 0, durationMs: null });
      t.mock.timers.tick(0);
      assert.equal(newFlight.enable().stage, 'active');
      assert.equal(newTeleport.moveTo({ x: -8912.5, y: -126.5, z: 81.5 }).stage, 'moved');
      assert.equal(view.getFloat32(newRow + 4, true), 10.5);
      assert.equal(view.getFloat32(newRow + 20, true), 10.5);
      assert.equal(view.getUint32(newRow - 76, true), 0x01800000);
      assert.equal(view.getFloat32(newRow - 116, true), -8912.5);
      assert.equal(view.getFloat32(newRow - 68, true), -8912.5);
      assert.equal(view.getFloat32(oldRow + 4, true), 14);
      assert.equal(view.getFloat32(oldRow + 20, true), 14);
      assert.equal(view.getUint32(oldRow - 76, true), 0x01800000);
      assert.equal(newSpeed.stop().stage, 'restored');
      assert.equal(newFlight.disable().stage, 'disabled');
      assert.equal((await newPending).stage, 'restored');
      assert.equal(view.getFloat32(newRow + 4, true), 7);
      assert.equal(view.getUint32(newRow - 76, true), 0);
    } finally {
      oldSpeed.stop();
      oldFlight.disable();
      newSpeed?.stop();
      newFlight?.disable();
      if (oldPending) await oldPending;
      if (newPending) await newPending;
      t.mock.timers.reset();
    }
  });

  test(`same player and GUID with a replacement descriptor requires rediscovery (${label})`, () => {
    const { memory, buffer, character } = fixture(shared);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const initial = session.discoverPlayer(BUILD);
    const oldTeleport = teleportAPI.prepare(session, initial.guid, BUILD);
    const newDescriptor = 0xf000;
    character(PLAYER, newDescriptor, GUID);
    const changedByGame = snapshot(buffer);
    assert.throws(() => session.view(), /изменились/);
    assert.notEqual(oldTeleport.moveTo({ x: -8912.5, y: -126.5, z: 81.5 }).stage, 'moved');
    assert.deepEqual(snapshot(buffer), changedByGame);
    session.connect();
    const recovered = session.discoverPlayer(BUILD);
    assert.equal(recovered.guid, initial.guid);
    assert.equal(recovered.speedCandidates[0].address, initial.speedCandidates[0].address);
    assert.equal(recovered.descriptorCandidates[0].address, `0x${newDescriptor.toString(16)}`);
    assert.equal(session.view(), buffer);
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.ok(api.prepare(session, recovered.guid, BUILD));
    assert.deepEqual(snapshot(buffer), changedByGame);
  });

  test(`loading with a missing manager invalidates discovery and recovers when the world returns (${label})`, () => {
    const { memory, buffer, view } = fixture(shared);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const original = session.discoverPlayer(BUILD);
    view.setUint32(MANAGER_POINTER, 0, true);
    const loading = snapshot(buffer);
    assert.throws(() => session.view(), /пока недоступен/);
    assert.throws(() => session.discoverPlayer(BUILD));
    assert.equal(session.report.complete, false);
    assert.deepEqual(session.report.speedCandidates, []);
    assert.deepEqual(session.report.descriptorCandidates, []);
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.throws(() => api.prepare(session, original.guid, BUILD));
    assert.deepEqual(snapshot(buffer), loading);
    view.setUint32(MANAGER_POINTER, MANAGER, true);
    session.connect();
    const restored = snapshot(buffer);
    const recovered = session.discoverPlayer(BUILD);
    assert.equal(recovered.guid, original.guid);
    assert.equal(recovered.complete, true);
    assert.equal(session.view(), buffer);
    assert.deepEqual(compatibility.inspect(session, recovered.guid, BUILD).features,
      { speed: true, flight: true, teleport: true });
    assert.deepEqual(snapshot(buffer), restored);
  });
}

// Loader identifiers include the current nine-digit 3bc3d80ed and the accepted
// length boundaries; every identifier still needs fresh ownership/profile checks.
for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';

  test(`short, current and future MoP builds discover authoritative ownership and prepare controllers (${label})`, () => {
    for (const build of COMPATIBLE_BUILDS) {
      const { memory, buffer, character } = fixture(shared);
      character(0xc000, 0xf000, 0x011700000000bbccn);
      const before = snapshot(buffer);
      assert.equal(localPlayer.read(buffer, PROFILE, build).guid, '0x011700000000aabb');
      const session = new Session(() => memory, PROFILE);
      session.connect();
      const report = session.discoverPlayer(build);
      assert.equal(report.complete, true);
      assert.equal(report.guid, '0x011700000000aabb');
      assert.equal(report.localPlayer.map, 0);
      assert.deepEqual(compatibility.inspect(session, report.guid, build).features,
        { speed: true, flight: true, teleport: true });
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.ok(api.prepare(session, report.guid, build));
      assert.deepEqual(snapshot(buffer), before);
    }
  });

  test(`unknown MoP builds cannot bypass mismatched GUID, descriptor links or object headers (${label})`, () => {
    for (const build of COMPATIBLE_BUILDS) {
      for (const [offset, value] of [
        [MANAGER + 232, 0xaabc], [PLAYER + 40, 0xaabc],
        [PLAYER + 2220 - 92, DESCRIPTOR + 4], [DESCRIPTOR + 16, 9]
      ]) {
        const { memory, buffer, view } = fixture(shared);
        view.setUint32(offset, value, true);
        const before = snapshot(buffer);
        assert.throws(() => localPlayer.read(buffer, PROFILE, build));
        const session = new Session(() => memory, PROFILE);
        session.connect();
        assert.throws(() => session.discoverPlayer(build));
        assert.equal(session.report.complete, false);
        for (const api of [speedAPI, flightAPI, teleportAPI])
          assert.throws(() => api.prepare(session, '0x011700000000aabb', build));
        assert.deepEqual(snapshot(buffer), before);
      }
    }
  });

  test(`unknown-build controllers reject a fresh incompatible profile before any write (${label})`, async () => {
    for (const build of COMPATIBLE_BUILDS) {
      const { memory, buffer, view } = fixture(shared);
      const session = new Session(() => memory, PROFILE);
      session.connect();
      const report = session.discoverPlayer(build);
      const speed = speedAPI.prepare(session, report.guid, build);
      const flight = flightAPI.prepare(session, report.guid, build);
      const teleport = teleportAPI.prepare(session, report.guid, build);
      view.setFloat32(PLAYER + 2220, 2.75, true);
      const changedByGame = snapshot(buffer);
      assert.equal(compatibility.inspect(session, report.guid, build).compatible, false);
      await assert.rejects(speed.start({ delayMs: 0, durationMs: null }));
      assert.equal(flight.enable().stage, 'unconfirmed');
      assert.notEqual(teleport.moveTo({ x: -8912.5, y: -126.5, z: 81.5 }).stage, 'moved');
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.throws(() => api.prepare(session, report.guid, build));
      assert.deepEqual(snapshot(buffer), changedByGame);
    }
  });
}

for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';
  const build = '3bc3d80ed';

  test(`current MoP roots relocated by one page support discovery and every controller (${label})`, () => {
    const { memory, buffer, view } = fixture(shared, 0x1000);
    assert.equal(view.getUint32(MANAGER_POINTER, true), 0);
    assert.equal(view.getUint32(PLAYER_POINTER, true), 0);
    assert.equal(view.getUint32(0x15d67c4, true), MANAGER);
    assert.equal(view.getUint32(0x162149c, true), PLAYER);
    const before = snapshot(buffer);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const report = session.discoverPlayer(build);
    assert.equal(report.guid, '0x011700000000aabb');
    assert.equal(report.complete, true);
    assert.equal(report.localPlayer.map, 0);
    assert.equal(session.view(), buffer);
    assert.deepEqual(compatibility.inspect(session, report.guid, build).features,
      { speed: true, flight: true, teleport: true });
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.ok(api.prepare(session, report.guid, build));
    assert.deepEqual(snapshot(buffer), before);
  });

  test(`MoP root relocation accepts the window boundaries and rejects other shifts (${label})`, () => {
    for (const shift of [-0x10000, 0x10000]) {
      const { memory, buffer } = fixture(shared, shift);
      const before = snapshot(buffer);
      assert.equal(localPlayer.read(buffer, PROFILE, build).player, PLAYER);
      const session = new Session(() => memory, PROFILE);
      session.connect();
      const report = session.discoverPlayer(build);
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.ok(api.prepare(session, report.guid, build));
      assert.deepEqual(snapshot(buffer), before);
    }
    for (const shift of [-0x11000, 0x11000, 4, 0x1004]) {
      const { memory, buffer } = fixture(shared, shift);
      const before = snapshot(buffer);
      assert.throws(() => localPlayer.read(buffer, PROFILE, build), /пока недоступен/);
      const session = new Session(() => memory, PROFILE);
      session.connect();
      assert.throws(() => session.discoverPlayer(build));
      assert.equal(session.report.complete, false);
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.throws(() => api.prepare(session, '0x011700000000aabb', build));
      assert.deepEqual(snapshot(buffer), before);
    }
  });

  test(`MoP discovery never combines roots relocated by different amounts (${label})`, () => {
    const { memory, buffer, view } = fixture(shared, 0x1000);
    view.setUint32(PLAYER_POINTER + 0x1000, 0, true);
    view.setUint32(PLAYER_POINTER + 0x2000, PLAYER, true);
    const before = snapshot(buffer);
    assert.throws(() => localPlayer.read(buffer, PROFILE, build), /пока недоступен/);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    assert.throws(() => session.discoverPlayer(build));
    assert.equal(session.report.complete, false);
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.throws(() => api.prepare(session, '0x011700000000aabb', build));
    assert.deepEqual(snapshot(buffer), before);
  });

  test(`multiple valid MoP root pairs are rejected including aliases of the same player (${label})`, () => {
    for (const mirrored of [false, true]) {
      const { memory, buffer, view, character } = fixture(shared);
      if (mirrored) roots(view, 0x1000);
      else {
        character(0xc000, 0xf000, GUID + 1n);
        view.setBigUint64(0x2000 + 232, GUID + 1n, true);
        view.setUint32(0x2000 + 240, 870, true);
        roots(view, 0x1000, 0x2000, 0xc000);
      }
      const before = snapshot(buffer);
      assert.throws(() => localPlayer.read(buffer, PROFILE, build), /несколько объектов/);
      const session = new Session(() => memory, PROFILE);
      session.connect();
      assert.throws(() => session.discoverPlayer(build), /несколько объектов/);
      assert.equal(session.report.complete, false);
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.throws(() => api.prepare(session, '0x011700000000aabb', build));
      assert.deepEqual(snapshot(buffer), before);
    }
  });

  test(`partial and stale MoP root decoys do not hide one fully proven pair (${label})`, () => {
    for (const decoy of ['manager-only', 'player-only', 'guid', 'link', 'header', 'map']) {
      const { memory, buffer, view, character } = fixture(shared, 0x1000);
      if (decoy === 'manager-only') roots(view, 0, MANAGER, 0);
      else if (decoy === 'player-only') roots(view, 0, 0, PLAYER);
      else {
        character(0xc000, 0xf000, GUID);
        view.setBigUint64(0x2000 + 232, GUID, true);
        view.setUint32(0x2000 + 240, 0, true);
        roots(view, 0, 0x2000, 0xc000);
        if (decoy === 'guid') view.setBigUint64(0x2000 + 232, GUID + 1n, true);
        if (decoy === 'link') view.setUint32(0xc000 + 2220 - 92, 0xf004, true);
        if (decoy === 'header') view.setUint32(0xf000 + 16, 9, true);
        if (decoy === 'map') view.setUint32(0x2000 + 240, 0xffffffff, true);
      }
      const before = snapshot(buffer);
      assert.equal(localPlayer.read(buffer, PROFILE, build).player, PLAYER, decoy);
      const session = new Session(() => memory, PROFILE);
      session.connect();
      const report = session.discoverPlayer(build);
      assert.equal(report.guid, '0x011700000000aabb', decoy);
      for (const api of [speedAPI, flightAPI, teleportAPI])
        assert.ok(api.prepare(session, report.guid, build), decoy);
      assert.deepEqual(snapshot(buffer), before);
    }
  });

  test(`moving an otherwise identical MoP root pair between snapshots is rejected (${label})`, () => {
    const { buffer, view } = fixture(shared, 0x1000);
    let reads = 0, changedByGame;
    assert.throws(() => readDuring(shared, buffer, offset => {
      if (offset !== MANAGER_POINTER + 0x1000 || ++reads !== 2) return;
      roots(view, 0x1000, 0, 0);
      roots(view, 0x2000);
      changedByGame = snapshot(buffer);
    }, build), /изменился во время определения/);
    assert.ok(changedByGame);
    assert.deepEqual(snapshot(buffer), changedByGame);
  });

  test(`a new player at relocated MoP roots invalidates prepared controllers until rediscovery (${label})`, async () => {
    const { memory, buffer, view, character } = fixture(shared, 0x1000);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const original = session.discoverPlayer(build);
    const speed = speedAPI.prepare(session, original.guid, build);
    const flight = flightAPI.prepare(session, original.guid, build);
    const teleport = teleportAPI.prepare(session, original.guid, build);
    character(0xc000, 0xf000, GUID);
    roots(view, 0x1000, 0, 0);
    roots(view, 0x2000, MANAGER, 0xc000);
    const changedByGame = snapshot(buffer);
    assert.throws(() => session.view(), /изменились/);
    await assert.rejects(speed.start({ delayMs: 0, durationMs: null }));
    assert.equal(flight.enable().stage, 'unconfirmed');
    assert.notEqual(teleport.moveTo({ x: -8912.5, y: -126.5, z: 81.5 }).stage, 'moved');
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.throws(() => api.prepare(session, original.guid, build));
    assert.deepEqual(snapshot(buffer), changedByGame);
    session.connect();
    const recovered = session.discoverPlayer(build);
    assert.equal(recovered.guid, original.guid);
    assert.equal(recovered.speedCandidates[0].address, `0x${(0xc000 + 2220).toString(16)}`);
    assert.equal(recovered.descriptorCandidates[0].address, '0xf000');
    assert.equal(session.view(), buffer);
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.ok(api.prepare(session, recovered.guid, build));
    assert.deepEqual(snapshot(buffer), changedByGame);
  });

  test(`an alias introduced after MoP discovery blocks every prepared controller without writes (${label})`, async () => {
    const { memory, buffer, view } = fixture(shared, 0x1000);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const report = session.discoverPlayer(build);
    const speed = speedAPI.prepare(session, report.guid, build);
    const flight = flightAPI.prepare(session, report.guid, build);
    const teleport = teleportAPI.prepare(session, report.guid, build);
    roots(view, 0x2000);
    const changedByGame = snapshot(buffer);
    assert.throws(() => session.view(), /несколько объектов/);
    await assert.rejects(speed.start({ delayMs: 0, durationMs: null }));
    assert.equal(flight.enable().stage, 'unconfirmed');
    assert.notEqual(teleport.moveTo({ x: -8912.5, y: -126.5, z: 81.5 }).stage, 'moved');
    for (const api of [speedAPI, flightAPI, teleportAPI])
      assert.throws(() => api.prepare(session, report.guid, build));
    assert.deepEqual(snapshot(buffer), changedByGame);
  });
}
