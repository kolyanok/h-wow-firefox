'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const localPlayer = require('../local-player.js');
const { Session } = require('../engine.js');
const compatibility = require('../compatibility.js');
const speedAPI = require('../trial.js');
const flightAPI = require('../flight.js');
const teleportAPI = require('../teleport.js');

const PROFILE = 'lasthavens-wotlk-layout-v1';
const BUILD = 'ad50558279';
const BYTES = 0x700000;
const THREAD_HEAD = 0x65b89c;
const GAME_THREAD_ID = 0x3034d4;
const OTHER_THREAD = 0x10000;
const GAME_THREAD = 0x11000;
const MANAGER = 0x20000;
const PLAYER = 0x40000;
const DESCRIPTOR = 0x48000;
const OTHER_PLAYER = 0x50000;
const OTHER_DESCRIPTOR = 0x58000;
const LINK_OFFSET = 0x38;
const GUID = 0x000000000000aabbn;
const tls = thread => Math.floor((thread + 127) / 8) * 8;
const bytes = buffer => Buffer.from(new Uint8Array(buffer));

function fixture(shared) {
  const memory = new WebAssembly.Memory({ initial: BYTES / 65536, maximum: BYTES / 65536, shared });
  const buffer = memory.buffer;
  const view = new DataView(buffer);
  function ring(threads) {
    for (let index = 0; index < threads.length; index++) {
      const thread = threads[index];
      view.setUint32(thread, thread, true);
      view.setUint32(thread + 8, threads[(index + 1) % threads.length], true);
      view.setUint32(thread + 12, threads[(index + threads.length - 1) % threads.length], true);
    }
  }
  function character(player, descriptor, guid) {
    const row = player + 2072;
    view.setUint32(player + 8, descriptor, true);
    view.setBigUint64(player + 48, guid, true);
    view.setUint32(row - 104, descriptor, true);
    view.setBigUint64(descriptor, guid, true);
    view.setUint32(descriptor + 8, 25, true);
    view.setUint32(descriptor + 12, 0, true);
    view.setFloat32(descriptor + 16, 1, true);
    [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14].forEach((value, index) =>
      view.setFloat32(row + index * 4, value, true));
    for (const offset of [-128, -68]) [-8913.5, -126.5, 81.5].forEach((value, index) =>
      view.setFloat32(row + offset + index * 4, value, true));
    view.setFloat32(row - 56, 1.5, true);
    view.setFloat32(row - 112, 1.5, true);
    view.setUint32(row - 76, 0x80000000, true);
  }
  ring([THREAD_HEAD, OTHER_THREAD, GAME_THREAD]);
  view.setUint32(THREAD_HEAD + 24, 42, true);
  view.setUint32(OTHER_THREAD + 24, 77, true);
  view.setUint32(GAME_THREAD + 24, 99, true);
  view.setUint32(GAME_THREAD_ID, 99, true);
  // These are intentionally invalid: only the selected game pthread may supply the manager.
  view.setUint32(tls(THREAD_HEAD) + 16, 0xfffffff0, true);
  view.setUint32(tls(OTHER_THREAD) + 16, 0xfffffff0, true);
  view.setUint32(tls(GAME_THREAD) + 16, MANAGER, true);
  view.setBigUint64(MANAGER + 192, GUID, true);
  view.setUint32(MANAGER + 200, 0, true);
  view.setUint32(MANAGER + 164, LINK_OFFSET, true);
  view.setUint32(MANAGER + 172, OTHER_PLAYER, true);
  character(OTHER_PLAYER, OTHER_DESCRIPTOR, 0x000000000000bbccn);
  character(PLAYER, DESCRIPTOR, GUID);
  view.setUint32(OTHER_PLAYER + LINK_OFFSET + 4, PLAYER, true);
  view.setUint32(PLAYER + LINK_OFFSET + 4, 1, true);
  return { memory, buffer, view, ring, character };
}

function duringRead(shared, buffer, callback) {
  const get = DataView.prototype.getUint32;
  const load = Atomics.load;
  if (shared) {
    Atomics.load = function (array, index) {
      if (array.buffer === buffer) callback(index * 4);
      return Reflect.apply(load, Atomics, arguments);
    };
  } else {
    DataView.prototype.getUint32 = function (offset) {
      if (this.buffer === buffer) callback(offset);
      return Reflect.apply(get, this, arguments);
    };
  }
  try { return localPlayer.read(buffer, PROFILE, BUILD); }
  finally {
    DataView.prototype.getUint32 = get;
    Atomics.load = load;
  }
}

test('LastHavens automatic discovery accepts valid build identifiers and requires metadata for unverified builds', () => {
  assert.equal(localPlayer.supports(PROFILE, BUILD), true);
  for (const build of ['ad50558278', '72ac832f86', '4deecfe216', 'a147fe3950bc']) {
    assert.equal(localPlayer.supports(PROFILE, build), true);
    assert.throws(() => localPlayer.read(null, PROFILE, build), /Метаданные игровых потоков/);
  }
  for (const [profile, build] of [
    [PROFILE, ''], [PROFILE, '4deecfe21g'], [PROFILE, 'abcdefghi'],
    [PROFILE, 'a'.repeat(65)], ['unsupported-profile', BUILD],
    ['unknown-profile', BUILD], [{}, BUILD], [PROFILE, {}]
  ]) {
    assert.equal(localPlayer.supports(profile, build), false);
    assert.throws(() => localPlayer.read(null, profile, build), /не поддержано/);
  }
});

for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';

  test(`selects the exact game pthread and active GUID while skipping browser and other-worker TLS (${label})`, () => {
    const { buffer } = fixture(shared);
    const before = bytes(buffer);
    const result = localPlayer.read(buffer, PROFILE, BUILD);
    assert.deepEqual(result, {
      guid: '0x000000000000aabb', row: PLAYER + 2072,
      descriptor: DESCRIPTOR, player: PLAYER, manager: MANAGER, map: 0
    });
    assert.equal(Object.isFrozen(result), true);
    assert.deepEqual(bytes(buffer), before);
  });

  test(`uses atomic reads for the thread list, manager, and active object (${label})`, () => {
    const { buffer } = fixture(shared);
    const load = Atomics.load;
    const set = DataView.prototype.setUint32;
    const store = Atomics.store;
    const exchange = Atomics.compareExchange;
    const offsets = new Set();
    Atomics.load = function (array, index) {
      if (array.buffer === buffer) offsets.add(index * 4);
      return Reflect.apply(load, Atomics, arguments);
    };
    DataView.prototype.setUint32 = function () {
      assert.notEqual(this.buffer, buffer, 'no game memory writes');
      return Reflect.apply(set, this, arguments);
    };
    Atomics.store = Atomics.compareExchange = () => { throw new Error('unexpected atomic write'); };
    try { localPlayer.read(buffer, PROFILE, BUILD); }
    finally {
      Atomics.load = load;
      DataView.prototype.setUint32 = set;
      Atomics.store = store;
      Atomics.compareExchange = exchange;
    }
    if (shared) {
      for (const offset of [GAME_THREAD_ID, THREAD_HEAD, THREAD_HEAD + 8,
        GAME_THREAD + 24, tls(GAME_THREAD) + 16, MANAGER + 192,
        MANAGER + 196, MANAGER + 200, MANAGER + 164, MANAGER + 172,
        PLAYER + 48, PLAYER + 52, PLAYER + 8, DESCRIPTOR + 16])
        assert.equal(offsets.has(offset), true, `missing atomic read ${offset}`);
      assert.equal(offsets.has(tls(THREAD_HEAD) + 16), false);
      assert.equal(offsets.has(tls(OTHER_THREAD) + 16), false);
    } else assert.equal(offsets.size, 0);
  });

  test(`rejects loading, malformed thread rings, invalid object links, and wrong descriptors (${label})`, () => {
    const cases = [
      [GAME_THREAD_ID, 0], [GAME_THREAD_ID, 100],
      [THREAD_HEAD, 0], [THREAD_HEAD + 8, 0], [THREAD_HEAD + 8, OTHER_THREAD + 1],
      [THREAD_HEAD + 12, BYTES - 4], [GAME_THREAD, 0],
      [GAME_THREAD + 8, GAME_THREAD], [GAME_THREAD + 12, GAME_THREAD],
      [OTHER_THREAD + 24, 99], [tls(GAME_THREAD) + 16, 0],
      [tls(GAME_THREAD) + 16, MANAGER + 1], [tls(GAME_THREAD) + 16, BYTES - 4],
      [MANAGER + 192, 0xaabc], [MANAGER + 196, 1], [MANAGER + 200, 0xffffffff],
      [MANAGER + 164, 1], [MANAGER + 164, 0xfffffff0],
      [MANAGER + 172, 0], [MANAGER + 172, 1], [MANAGER + 172, PLAYER + 2],
      [PLAYER + LINK_OFFSET + 4, OTHER_PLAYER],
      [PLAYER + 8, 0], [PLAYER + 8, DESCRIPTOR + 1], [PLAYER + 8, BYTES - 4],
      [PLAYER + 2072 - 104, DESCRIPTOR + 4],
      [DESCRIPTOR, 0xaabc], [DESCRIPTOR + 8, 9], [DESCRIPTOR + 12, 1],
      [DESCRIPTOR + 16, 0], [DESCRIPTOR + 16, 0x7f800000]
    ];
    for (const [offset, value] of cases) {
      const { buffer, view } = fixture(shared);
      view.setUint32(offset, value, true);
      const before = bytes(buffer);
      assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD), undefined, `${offset}=${value}`);
      assert.deepEqual(bytes(buffer), before);
    }
    const { buffer, view } = fixture(shared);
    view.setBigUint64(MANAGER + 192, 0n, true);
    assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD), /ещё не сообщил/);
  });

  test(`accepts zero and odd object-list terminators without following them (${label})`, () => {
    for (const sentinel of [0, 1, 0x20001]) {
      const { buffer, view } = fixture(shared);
      view.setUint32(PLAYER + LINK_OFFSET + 4, sentinel, true);
      assert.equal(localPlayer.read(buffer, PROFILE, BUILD).player, PLAYER);
    }
  });

  test(`bounds thread and object walks instead of looping through corrupt lists (${label})`, () => {
    const { buffer, view, ring } = fixture(shared);
    const threads = Array.from({ length: 257 }, (_, index) => 0x80000 + index * 256);
    ring([THREAD_HEAD, ...threads, GAME_THREAD]);
    for (const [index, thread] of threads.entries()) view.setUint32(thread + 24, index + 200, true);
    assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD), /размер/);
    const next = fixture(shared);
    next.view.setUint32(MANAGER + 172, 0x80000, true);
    for (let index = 0; index < 8193; index++) {
      const object = 0x80000 + index * 64;
      next.view.setUint32(object + LINK_OFFSET + 4, index === 8192 ? 1 : object + 64, true);
    }
    assert.throws(() => localPlayer.read(next.buffer, PROFILE, BUILD), /размер/);
  });

  test(`rejects two objects sharing the manager's active GUID (${label})`, () => {
    const { buffer, character } = fixture(shared);
    character(OTHER_PLAYER, OTHER_DESCRIPTOR, GUID);
    assert.throws(() => localPlayer.read(buffer, PROFILE, BUILD), /несколько объектов/);
  });

  test(`detects moving thread ownership, active GUID, object, and map between snapshots (${label})`, () => {
    for (const change of ['thread', 'guid', 'object', 'map']) {
      const { buffer, view, character } = fixture(shared);
      let reads = 0;
      assert.throws(() => duringRead(shared, buffer, offset => {
        if (offset !== GAME_THREAD_ID || ++reads !== 2) return;
        if (change === 'thread') {
          view.setUint32(GAME_THREAD_ID, 77, true);
          view.setUint32(tls(OTHER_THREAD) + 16, MANAGER, true);
        }
        if (change === 'guid') {
          view.setBigUint64(MANAGER + 192, GUID + 1n, true);
          character(PLAYER, DESCRIPTOR, GUID + 1n);
        }
        if (change === 'object') {
          character(0x60000, 0x68000, GUID);
          view.setUint32(MANAGER + 172, 0x60000, true);
          view.setUint32(0x60000 + LINK_OFFSET + 4, 1, true);
        }
        if (change === 'map') view.setUint32(MANAGER + 200, 571, true);
      }), /изменился/, change);
    }
  });

  test(`unrelated valid worker or object-list changes preserve the same active player (${label})`, () => {
    for (const change of ['worker', 'object']) {
      const { buffer, view, ring, character } = fixture(shared);
      let reads = 0;
      const result = duringRead(shared, buffer, offset => {
        if (offset !== GAME_THREAD_ID || ++reads !== 2) return;
        if (change === 'worker') {
          const newThread = 0x12000;
          view.setUint32(newThread + 24, 111, true);
          view.setUint32(tls(newThread) + 16, 0xfffffff0, true);
          ring([THREAD_HEAD, OTHER_THREAD, newThread, GAME_THREAD]);
        } else {
          character(0x60000, 0x68000, 0x000000000000ccddn);
          view.setUint32(0x60000 + LINK_OFFSET + 4, OTHER_PLAYER, true);
          view.setUint32(MANAGER + 172, 0x60000, true);
        }
      });
      assert.equal(result.guid, '0x000000000000aabb');
      assert.equal(result.player, PLAYER);
      assert.equal(result.manager, MANAGER);
    }
  });

  test(`normal Session discovery prepares controllers and recovers after map or object changes (${label})`, () => {
    const { memory, buffer, view, character } = fixture(shared);
    const session = new Session(() => memory, PROFILE);
    session.connect();
    const initial = session.discoverPlayer(BUILD);
    assert.equal(initial.guid, '0x000000000000aabb');
    assert.deepEqual(compatibility.inspect(session, initial.guid, BUILD).features,
      { speed: true, flight: true, teleport: true });
    for (const api of [speedAPI, flightAPI, teleportAPI]) assert.ok(api.prepare(session, initial.guid, BUILD));
    view.setUint32(MANAGER + 200, 571, true);
    assert.throws(() => session.view(), /изменились/);
    session.connect();
    assert.equal(session.discoverPlayer(BUILD).localPlayer.map, 571);
    character(0x60000, 0x68000, GUID);
    view.setUint32(0x60000 + LINK_OFFSET + 4, 1, true);
    view.setUint32(MANAGER + 172, 0x60000, true);
    const changedByGame = bytes(buffer);
    assert.throws(() => session.view(), /изменились/);
    session.connect();
    const recovered = session.discoverPlayer(BUILD);
    assert.equal(recovered.speedCandidates[0].address, `0x${(0x60000 + 2072).toString(16)}`);
    for (const api of [speedAPI, flightAPI, teleportAPI]) assert.ok(api.prepare(session, recovered.guid, BUILD));
    assert.deepEqual(bytes(buffer), changedByGame);
    view.setUint32(tls(GAME_THREAD) + 16, 0, true);
    assert.throws(() => session.discoverPlayer(BUILD));
    assert.equal(session.report.complete, false);
    view.setUint32(tls(GAME_THREAD) + 16, MANAGER, true);
    session.connect();
    assert.equal(session.discoverPlayer(BUILD).guid, recovered.guid);
  });
}
