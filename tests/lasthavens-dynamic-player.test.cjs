'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const localPlayer = require('../local-player.js');
const { Session } = require('../engine.js');
const compatibility = require('../compatibility.js');
const PROFILE = 'lasthavens-wotlk-layout-v1';
const CURRENT_BUILD = '4deecfe216';
const FUTURE_BUILD = 'a147fe3950bc';
const GUID = 0x000000000004a4cfn;
const STALE_GUID = 0x00000000000472c9n;
const tls = thread => Math.floor((thread + 127) / 8) * 8;
const snapshot = buffer => Buffer.from(new Uint8Array(buffer));

function fixture({ shared = false, seed = 0, bytes = 0x800000, head = 0x66071c,
  ringAddress = 0x308300 } = {}) {
  let random = seed >>> 0;
  const next = () => { random = (Math.imul(random, 1664525) + 1013904223) >>> 0; return random; };
  const base = seed ? 0x20000 + (next() & 0xff00) : 0x20000;
  const otherThread = base;
  const gameThread = base + 0x1000;
  const manager = base + 0x20000;
  const otherManager = base + 0x22000;
  const player = base + 0x30000;
  const descriptor = base + 0x38000;
  const stalePlayer = base + 0x40000;
  const staleDescriptor = base + 0x48000;
  const linkOffset = 0x38;
  const ringSize = 4096;
  const memory = new WebAssembly.Memory({ initial: bytes / 65536, maximum: bytes / 65536 + 8, shared });
  const buffer = memory.buffer;
  const view = new DataView(buffer);
  const hints = { threadPointers: [otherThread, gameThread], debugRingAddress: ringAddress, debugRingSize: ringSize };

  function threadRing(threads) {
    for (let index = 0; index < threads.length; index++) {
      const thread = threads[index];
      view.setUint32(thread, thread, true);
      view.setUint32(thread + 8, threads[(index + 1) % threads.length], true);
      view.setUint32(thread + 12, threads[(index + threads.length - 1) % threads.length], true);
    }
  }
  function character(object, values, guid) {
    const row = object + 2072;
    view.setUint32(object + 8, values, true);
    view.setBigUint64(object + 48, guid, true);
    view.setUint32(row - 104, values, true);
    view.setBigUint64(values, guid, true);
    view.setUint32(values + 8, 25, true);
    view.setUint32(values + 12, 0, true);
    view.setFloat32(values + 16, 1, true);
    [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14].forEach((value, index) =>
      view.setFloat32(row + index * 4, value, true));
    for (const offset of [-128, -68]) [-1033.25, -475.5, 54.75].forEach((value, index) =>
      view.setFloat32(row + offset + index * 4, value, true));
    view.setFloat32(row - 56, 1.5, true);
    view.setFloat32(row - 112, 1.5, true);
    view.setUint32(row - 76, 0x80000000, true);
  }
  function managerData(owner, guid, first, map = 0) {
    view.setBigUint64(owner + 192, guid, true);
    view.setUint32(owner + 200, map, true);
    view.setUint32(owner + 164, linkOffset, true);
    view.setUint32(owner + 172, first, true);
  }
  threadRing([head, otherThread, gameThread]);
  view.setUint32(head + 24, 42, true);
  view.setUint32(head + 100, bytes - 4, true); // Main-browser TLS has different storage and must be ignored.
  view.setUint32(otherThread + 24, 77, true);
  view.setUint32(gameThread + 24, 99, true);
  // _emscripten_tls_init consumes and clears pthread+100 before gameplay.
  view.setUint32(otherThread + 100, 0, true);
  view.setUint32(gameThread + 100, 0, true);
  view.setUint32(tls(gameThread) + 16, manager, true);
  view.setUint32(tls(otherThread) + 16, otherManager, true);
  view.setUint32(ringAddress + 20, 99, true);
  character(player, descriptor, GUID);
  character(stalePlayer, staleDescriptor, STALE_GUID);
  view.setUint32(stalePlayer + linkOffset + 4, player, true);
  view.setUint32(player + linkOffset + 4, 1, true);
  managerData(manager, GUID, stalePlayer);
  managerData(otherManager, STALE_GUID, stalePlayer);
  return { memory, buffer, view, hints, bytes, head, otherThread, gameThread,
    manager, otherManager, player, descriptor, stalePlayer, staleDescriptor,
    ringAddress, ringSize, linkOffset, threadRing, character, managerData };
}

function read(fixture, hints = fixture.hints, build = CURRENT_BUILD) {
  return localPlayer.read(fixture.memory.buffer, PROFILE, build, hints);
}

for (const shared of [false, true]) {
  const label = shared ? 'shared' : 'ordinary';

  test(`dynamic LastHavens ownership follows relocated globals and the current GUID (${label})`, () => {
    for (const [seed, head, ringAddress] of [[0, 0x66071c, 0x308300],
      [7, 0x590000, 0x100000], [144, 0x480000, 0x180000], [9001, 0x710000, 0x1a0000]]) {
      const f = fixture({ shared, seed, head, ringAddress });
      const before = snapshot(f.buffer);
      const result = read(f, f.hints, seed ? FUTURE_BUILD : CURRENT_BUILD);
      assert.deepEqual(result, { guid: '0x000000000004a4cf', row: f.player + 2072,
        descriptor: f.descriptor, player: f.player, manager: f.manager, map: 0 });
      assert.ok(Object.isFrozen(result));
      assert.notEqual(result.guid, `0x${STALE_GUID.toString(16).padStart(16, '0')}`);
      assert.deepEqual(snapshot(f.buffer), before, 'discovery is read-only');
    }
  });

  test(`dynamic metadata removes the old build's fixed minimum memory requirement (${label})`, () => {
    const f = fixture({ shared, bytes: 0x200000, head: 0x9000, ringAddress: 0x100000, seed: 37 });
    assert.equal(read(f, f.hints, FUTURE_BUILD).guid, '0x000000000004a4cf');
  });

  test(`only live worker metadata with the matching numeric game ID may provide the manager (${label})`, () => {
    const f = fixture({ shared });
    const before = snapshot(f.buffer);
    assert.throws(() => read(f, { ...f.hints, threadPointers: [f.otherThread] }));
    assert.throws(() => read(f, { ...f.hints, threadPointers: [f.head] }));
    assert.deepEqual(snapshot(f.buffer), before);
    f.view.setUint32(f.otherThread + 24, 99, true);
    assert.throws(() => read(f), undefined, 'two worker entries with the game ID are ambiguous');
  });

  test(`rejects malformed dynamic addresses, sizes and worker pointers before following them (${label})`, () => {
    const f = fixture({ shared });
    const cases = [
      {}, [], 'metadata', 17,
      { ...f.hints, threadPointers: [] },
      { ...f.hints, threadPointers: null },
      { ...f.hints, threadPointers: [0] },
      { ...f.hints, threadPointers: [-4] },
      { ...f.hints, threadPointers: [f.gameThread + 1] },
      { ...f.hints, threadPointers: [f.bytes - 4] },
      { ...f.hints, threadPointers: ['' + f.gameThread] },
      { ...f.hints, debugRingAddress: 0 },
      { ...f.hints, debugRingAddress: -4 },
      { ...f.hints, debugRingAddress: f.ringAddress + 1 },
      { ...f.hints, debugRingAddress: f.bytes - 4 },
      { ...f.hints, debugRingAddress: '' + f.ringAddress },
      { ...f.hints, debugRingSize: 0 },
      { ...f.hints, debugRingSize: -1 },
      { ...f.hints, debugRingSize: 3.5 },
      { ...f.hints, debugRingSize: 0x40000000 }
    ];
    const before = snapshot(f.buffer);
    for (const hints of cases) assert.throws(() => read(f, hints), undefined, JSON.stringify(hints));
    assert.deepEqual(snapshot(f.buffer), before);
  });

  test(`rejects loading, broken thread rings, TLS changes and conflicting player ownership (${label})`, () => {
    const cases = [
      f => f.view.setUint32(f.ringAddress + 20, 0, true),
      f => f.view.setUint32(f.ringAddress + 20, 101, true),
      f => f.view.setUint32(f.gameThread, 0, true),
      f => f.view.setUint32(f.gameThread + 8, f.gameThread, true),
      f => f.view.setUint32(f.gameThread + 12, f.gameThread, true),
      f => f.view.setUint32(tls(f.gameThread) + 16, 0, true),
      f => f.view.setBigUint64(f.manager + 192, 0n, true),
      f => f.view.setUint32(f.manager + 200, 0xffffffff, true),
      f => f.view.setBigUint64(f.descriptor, STALE_GUID, true),
      f => f.view.setUint32(f.descriptor + 8, 9, true),
      f => f.view.setUint32(f.player + 2072 - 104, f.staleDescriptor, true),
      f => f.character(f.stalePlayer, f.staleDescriptor, GUID)
    ];
    for (const mutate of cases) {
      const f = fixture({ shared });
      mutate(f);
      const before = snapshot(f.buffer);
      assert.throws(() => read(f));
      assert.deepEqual(snapshot(f.buffer), before);
    }
  });

  test(`bounds a coherent but oversized pthread ring during dynamic discovery (${label})`, () => {
    const f = fixture({ shared });
    const extra = Array.from({ length: 257 }, (_, index) => 0x180000 + index * 256);
    f.threadRing([f.head, f.otherThread, ...extra, f.gameThread]);
    for (const [index, thread] of extra.entries()) f.view.setUint32(thread + 24, 200 + index, true);
    const before = snapshot(f.buffer);
    assert.throws(() => read(f), /размер|поток/i);
    assert.deepEqual(snapshot(f.buffer), before);
  });

  test(`uses atomic shared-memory ownership reads and never writes to game memory (${label})`, () => {
    const f = fixture({ shared });
    const originalLoad = Atomics.load, originalStore = Atomics.store;
    const originalExchange = Atomics.compareExchange, originalSet = DataView.prototype.setUint32;
    const offsets = new Set();
    Atomics.load = function (array, index) {
      if (array.buffer === f.buffer) offsets.add(index * 4);
      return Reflect.apply(originalLoad, Atomics, arguments);
    };
    Atomics.store = Atomics.compareExchange = () => { throw new Error('unexpected atomic write'); };
    DataView.prototype.setUint32 = function () {
      assert.notEqual(this.buffer, f.buffer, 'unexpected DataView game memory write');
      return Reflect.apply(originalSet, this, arguments);
    };
    try { assert.equal(read(f).player, f.player); }
    finally {
      Atomics.load = originalLoad; Atomics.store = originalStore;
      Atomics.compareExchange = originalExchange; DataView.prototype.setUint32 = originalSet;
    }
    if (shared) {
      for (const offset of [f.ringAddress + 20, f.gameThread, f.gameThread + 24,
        tls(f.gameThread) + 16, f.manager + 192, f.manager + 200,
        f.player + 48, f.player + 8, f.descriptor + 16])
        assert.ok(offsets.has(offset), `missing atomic read at ${offset}`);
      assert.equal(offsets.has(f.gameThread + 100), false, 'the consumed TLS initialization slot is not an ownership source');
      assert.equal(offsets.has(tls(f.otherThread) + 16), false, 'foreign manager must not be read');
      assert.equal(offsets.has(f.head + 100), false, 'main-browser TLS must not be read');
    } else assert.equal(offsets.size, 0);
  });

  test(`Session refreshes context for discovery and every validation after ring/worker relocation (${label})`, () => {
    const f = fixture({ shared });
    let context = f.hints, contextReads = 0;
    const session = new Session(() => f.memory, PROFILE, () => { contextReads++; return context; });
    session.connect();
    const result = session.discoverPlayer(FUTURE_BUILD);
    assert.equal(result.guid, '0x000000000004a4cf');
    assert.deepEqual(compatibility.inspect(session, result.guid, FUTURE_BUILD).features,
      { speed: true, flight: true, teleport: true });
    let previousReads = contextReads;
    session.view();
    assert.ok(contextReads > previousReads, 'each view must obtain current live metadata');

    const relocatedRing = 0x120000;
    f.view.setUint32(f.ringAddress + 20, 0, true);
    f.view.setUint32(relocatedRing + 20, 99, true);
    context = { ...context, debugRingAddress: relocatedRing };
    session.view();
    const replacementThread = f.gameThread + 0x3000;
    f.threadRing([f.head, f.otherThread, replacementThread]);
    f.view.setUint32(replacementThread + 24, 99, true);
    f.view.setUint32(replacementThread + 100, 0, true);
    f.view.setUint32(tls(replacementThread) + 16, f.manager, true);
    context = { ...context, threadPointers: [f.otherThread, replacementThread] };
    session.view();
    previousReads = contextReads;
    f.memory.grow(1);
    assert.equal(session.view().byteLength, f.bytes + 65536);
    assert.ok(contextReads > previousReads);

    f.view = new DataView(f.memory.buffer);
    f.view.setUint32(f.manager + 200, 571, true);
    assert.throws(() => session.view(), /изменились/);
    session.connect();
    assert.equal(session.discoverPlayer(FUTURE_BUILD).localPlayer.map, 571);
    context = null;
    assert.throws(() => session.view(), undefined, 'lost metadata must not fall back to stale addresses');
  });
}

test('unknown builds never use old hard-coded addresses when dynamic metadata is missing', () => {
  const f = fixture();
  for (const build of [CURRENT_BUILD, FUTURE_BUILD]) {
    assert.throws(() => read(f, null, build));
    assert.throws(() => localPlayer.read(f.memory.buffer, PROFILE, build));
  }
  for (const build of ['', 'not-a-build', '4deecfe21g', {}, null])
    assert.throws(() => read(f, f.hints, build));
});
