'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Session } = require(path.resolve(__dirname, '../engine.js'));
const { prepare } = require(path.resolve(__dirname, '../movement-probe.js'));

const BUILD = 'a22f80cc8c';
const GUID = '0x1122334455667788';
const ROW = 8192;
const DESCRIPTOR = ROW + 4320;
const FLAG = ROW - 96;
const BASELINE = [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14];
const snapshot = mem => Buffer.from(new Uint8Array(mem.buffer));
const setWord = (mem, offset, value) => new DataView(mem.buffer).setUint32(offset, value, true);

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
  for (const positionOffset of [-128, -68]) {
    [-4844.11035, -868.42010, 501.91421].forEach((value, index) =>
      view.setFloat32(ROW + positionOffset + index * 4, value, true));
  }
  view.setFloat32(ROW - 56, 1.50606775, true);
  return mem;
}

async function fixture(shared = false) {
  const mem = makeMemory(shared);
  let current = mem;
  const session = new Session(() => current);
  session.connect();
  await session.scan({ guid: GUID });
  return { mem, session, replace: value => { current = value; } };
}

function clock(t) {
  let value = 0;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(performance, 'now', () => value);
  return {
    advance(ms) {
      while (ms > 0) {
        const step = Math.min(50, ms);
        value += step; ms -= step; t.mock.timers.tick(step);
      }
    },
    jump(ms) { value += ms; t.mock.timers.tick(ms); }
  };
}

function phaseValue(phase, base = 0) {
  return phase === 'forward' ? (base | 1) >>> 0 :
    phase === 'backward' ? (base | 2) >>> 0 : base;
}

for (const shared of [false, true]) {
  test(`forward and backward discovery is read-only and follows exact phase timing (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { mem, session } = await fixture(shared);
    setWord(mem, FLAG, 0x100);
    const before = snapshot(mem);
    const probe = prepare(session, GUID, BUILD);
    assert.equal(probe.active, false);
    assert.deepEqual(snapshot(mem), before);
    const time = clock(t);
    const phases = [], progress = [];
    const pending = probe.record({ onStatus: status => {
      if (status.stage !== 'phase') return;
      phases.push([status.phase, performance.now()]);
      setWord(mem, FLAG, phaseValue(status.phase, 0x100));
    }, onProgress: value => progress.push(value) });
    assert.equal(probe.active, true);
    time.advance(9999);
    assert.equal(probe.active, true);
    time.advance(1);
    const result = await pending;
    assert.equal(result.stage, 'done');
    assert.equal(result.mode, 'read_only');
    assert.equal(result.elapsedMs, 10000);
    assert.equal(probe.active, false);
    assert.deepEqual(result.candidates, [{ relativeToSpeed: -96, address: '0x1fa0',
      base: 0x100, forward: 0x101, backward: 0x102 }]);
    assert.deepEqual(phases, [['prepare', 0], ['still_before', 3000], ['forward', 4000],
      ['still_between', 6000], ['backward', 7000], ['still_after', 9000]]);
    assert.deepEqual(result.phaseSamples.map(phase => phase.samples), [0, 15, 35, 15, 35, 15]);
    assert.ok(progress.every(item => item.percent >= 0 && item.percent <= 100 && item.remainingMs >= 0));
    assert.deepEqual(snapshot(mem), before);
    const previousCount = progress.length;
    time.advance(10000);
    assert.equal(progress.length, previousCount, 'completion clears the sampling timer');
    assert.equal(probe.cancel(), result);
  });
}

test('shared probe uses atomic loads and never calls an atomic write', async t => {
  const { mem, session } = await fixture(true);
  const load = Atomics.load;
  let loads = 0, writes = 0;
  t.mock.method(Atomics, 'load', (...args) => { loads++; return Reflect.apply(load, Atomics, args); });
  t.mock.method(Atomics, 'compareExchange', () => { writes++; throw new Error('Unexpected game write'); });
  t.mock.method(Atomics, 'store', () => { writes++; throw new Error('Unexpected game write'); });
  const before = snapshot(mem);
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: status => {
    if (status.stage === 'phase') setWord(mem, FLAG, phaseValue(status.phase));
  } });
  time.advance(10000);
  assert.equal((await pending).stage, 'done');
  assert.ok(loads > 32 * 100, 'the local movement window is read through Atomics.load');
  assert.equal(writes, 0);
  assert.deepEqual(snapshot(mem), before);
});

for (const shared of [false, true]) {
  test(`an unknown valid build permits read-only discovery without any game writes (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { mem, session } = await fixture(shared);
    const before = snapshot(mem);
    const nativeUint = DataView.prototype.setUint32;
    const nativeFloat = DataView.prototype.setFloat32;
    let writes = 0;
    t.mock.method(DataView.prototype, 'setUint32', function (...args) {
      if (this.buffer === mem.buffer) { writes++; throw new Error('Unexpected game write'); }
      return Reflect.apply(nativeUint, this, args);
    });
    t.mock.method(DataView.prototype, 'setFloat32', function (...args) {
      if (this.buffer === mem.buffer) { writes++; throw new Error('Unexpected game write'); }
      return Reflect.apply(nativeFloat, this, args);
    });
    for (const name of ['compareExchange', 'store', 'exchange'])
      t.mock.method(Atomics, name, () => { writes++; throw new Error('Unexpected atomic write'); });
    const probe = prepare(session, GUID, '0123456789');
    const time = clock(t);
    const pending = probe.record({ onStatus: status => {
      if (status.stage === 'phase') {
        // Simulate a game update through the saved primitive, separate from probe code.
        Reflect.apply(nativeUint, new DataView(mem.buffer), [FLAG, phaseValue(status.phase), true]);
      }
    } });
    time.advance(10000);
    const result = await pending;
    assert.equal(result.stage, 'done');
    assert.equal(result.mode, 'read_only');
    assert.deepEqual(result.candidates, [{ relativeToSpeed: -96, address: '0x1fa0',
      base: 0, forward: 1, backward: 2 }]);
    assert.equal(writes, 0);
    assert.deepEqual(snapshot(mem), before);
  });
}

test('first 250ms of each phase are excluded from the mode, permitting reaction time', async t => {
  const { mem, session } = await fixture();
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: status => {
    if (status.stage !== 'phase') return;
    setWord(mem, FLAG, 0xdeadbeef);
    setTimeout(() => setWord(mem, FLAG, phaseValue(status.phase)), 200);
  } });
  time.advance(10000);
  const result = await pending;
  assert.equal(result.stage, 'done');
  assert.equal(result.candidates.length, 1);
  assert.ok(result.phaseSamples.slice(1).every(phase =>
    phase.modes.find(entry => entry[0] === -96)[2] === phase.samples));
});

test('multiple matching words are reported as multiple candidates without guessing', async t => {
  const { mem, session } = await fixture();
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: status => {
    if (status.stage !== 'phase') return;
    setWord(mem, FLAG, phaseValue(status.phase));
    setWord(mem, ROW - 92, phaseValue(status.phase));
    setWord(mem, ROW - 88, status.phase === 'forward' || status.phase === 'backward' ? 1 : 0);
  } });
  time.advance(10000);
  const result = await pending;
  assert.equal(result.stage, 'done');
  assert.deepEqual(result.candidates.map(item => item.relativeToSpeed), [-96, -92]);
});

test('a forward-only pattern and a changed still baseline do not identify flags', async t => {
  const { mem, session } = await fixture();
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: status => {
    if (status.stage !== 'phase') return;
    setWord(mem, FLAG, status.phase === 'forward' ? 1 : 0);
    setWord(mem, ROW - 92, phaseValue(status.phase) | (status.phase === 'still_after' ? 0x100 : 0));
  } });
  time.advance(10000);
  assert.deepEqual((await pending).candidates, []);
});

test('unstable modes cannot pass through a mere plurality of matching samples', async t => {
  const { mem, session } = await fixture();
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  let phase = 'prepare', flip = false;
  const pending = probe.record({ onStatus: status => {
    if (status.stage === 'phase') { phase = status.phase; setWord(mem, FLAG, phaseValue(phase)); }
  }, onProgress: () => {
    if (phase === 'forward' || phase === 'backward') {
      flip = !flip; setWord(mem, FLAG, flip ? phaseValue(phase) : 0);
    }
  } });
  time.advance(10000);
  assert.deepEqual((await pending).candidates, []);
});

for (const shared of [false, true]) {
  test(`observed high-bit flags and human reaction counts identify R-76 (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { mem, session } = await fixture(shared);
    const offset = ROW - 76;
    const base = 0x80000000;
    setWord(mem, offset, base);
    const before = snapshot(mem);
    const probe = prepare(session, GUID, BUILD);
    const time = clock(t);
    const pending = probe.record({ onStatus: status => {
      if (status.stage !== 'phase') return;
      setWord(mem, offset, base);
      if (status.phase === 'forward') {
        // Retained samples at250..850ms are baseline;900..1950ms are forward.
        setTimeout(() => setWord(mem, offset, 0x80000001), 900);
      } else if (status.phase === 'backward') {
        // Retained samples at250..800ms are baseline;850..1950ms are backward.
        setTimeout(() => setWord(mem, offset, 0x80000002), 850);
      } else if (status.phase === 'still_after') {
        setWord(mem, offset, 0x80000002);
        setTimeout(() => setWord(mem, offset, base), 350);
      }
    } });
    time.advance(10000);
    const result = await pending;
    assert.equal(result.stage, 'done');
    assert.deepEqual(result.candidates, [{ relativeToSpeed: -76,
      address: `0x${offset.toString(16)}`, base: 2147483648,
      forward: 2147483649, backward: 2147483650 }]);
    const observed = result.phaseSamples.slice(1).map(phase => {
      const word = phase.modes.find(item => item[0] === -76);
      return [phase.phase, phase.samples, word[1], word[2], word[3]];
    });
    assert.deepEqual(observed, [
      ['still_before', 15, 0x80000000, 15, true],
      ['forward', 35, 0x80000001, 22, true],
      ['still_between', 15, 0x80000000, 15, true],
      ['backward', 35, 0x80000002, 23, true],
      ['still_after', 15, 0x80000000, 13, true]
    ]);
    assert.deepEqual(snapshot(mem), before, 'probe does not modify the high-bit flag or neighboring data');
  });
}

test('cancellation settles the promise, clears timers, and releases the memory lock', async t => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const first = prepare(session, GUID, BUILD), second = prepare(session, GUID, BUILD);
  const time = clock(t);
  let progress = 0;
  const pending = first.record({ onProgress: () => progress++ });
  await assert.rejects(first.record(), /уже запускалась/);
  await assert.rejects(second.record(), /уже выполняется/);
  time.advance(400);
  const result = first.cancel();
  assert.equal(result.stage, 'cancelled');
  assert.equal(await pending, result);
  assert.deepEqual(result.candidates, []);
  assert.equal(first.active, false);
  const count = progress;
  time.advance(15000);
  assert.equal(progress, count);
  assert.deepEqual(snapshot(mem), before);
  const next = second.record();
  second.cancel();
  assert.equal((await next).stage, 'cancelled');
});

test('cancellation from a UI callback cannot strand a promise or schedule another sample', async t => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: status => { if (status.stage === 'phase') probe.cancel(); } });
  assert.equal((await pending).stage, 'cancelled');
  assert.equal(probe.active, false);
  time.advance(10000);
  assert.deepEqual(snapshot(mem), before);
});

test('changed cached GUID on an unknown build aborts without publishing partial candidates', async t => {
  const { mem, session } = await fixture();
  const probe = prepare(session, GUID, '0123456789');
  const time = clock(t);
  const pending = probe.record();
  time.advance(400);
  setWord(mem, ROW - 2024, 1);
  const changed = snapshot(mem);
  time.advance(50);
  const result = await pending;
  assert.equal(result.stage, 'error');
  assert.match(result.message, /GUID/);
  assert.deepEqual(result.candidates, []);
  assert.equal(probe.active, false);
  time.advance(10000);
  assert.deepEqual(snapshot(mem), changed);
});

test('memory replacement and a new session generation both abort a pending probe', async t => {
  const source = await fixture();
  const secondSource = await fixture();
  const replacement = makeMemory();
  const oldBefore = snapshot(source.mem), newBefore = snapshot(replacement);
  const probe = prepare(source.session, GUID, BUILD);
  const nextProbe = prepare(secondSource.session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record();
  source.replace(replacement);
  time.advance(50);
  assert.equal((await pending).stage, 'error');
  assert.deepEqual(snapshot(source.mem), oldBefore);
  assert.deepEqual(snapshot(replacement), newBefore);
  const next = nextProbe.record();
  secondSource.session.cancel();
  time.advance(50);
  assert.equal((await next).stage, 'error');
  assert.equal(nextProbe.active, false);
});

test('memory growth refreshes the view during a shared probe', async t => {
  const { mem, session } = await fixture(true);
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: status => {
    if (status.stage !== 'phase') return;
    if (status.phase === 'forward') mem.grow(1);
    setWord(mem, FLAG, phaseValue(status.phase));
  } });
  time.advance(10000);
  const result = await pending;
  assert.equal(result.stage, 'done');
  assert.equal(result.candidates.length, 1);
});

test('a stalled browser clock returns an error instead of inferring unsampled phases', async t => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record();
  time.jump(1000);
  const result = await pending;
  assert.equal(result.stage, 'error');
  assert.match(result.message, /задержал/);
  assert.deepEqual(result.candidates, []);
  assert.equal(probe.active, false);
  assert.deepEqual(snapshot(mem), before);
});

test('prepare refuses malformed build identifiers and record catches stale or invalid inputs without writing', async () => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  for (const build of ['', 'unsupported', 'a22f80cc8', 'a'.repeat(65), 'g22f80cc8c',
    ' a22f80cc8c', 'a22f80cc8c ', null, undefined, 1234567890, {}])
    assert.throws(() => prepare(session, GUID, build));
  const probe = prepare(session, GUID, BUILD);
  await assert.rejects(probe.record({ onStatus: null }), /обработчики/);
  session.cancel();
  await assert.rejects(probe.record(), /Состояние игры/);
  assert.equal(probe.active, false);
  assert.deepEqual(snapshot(mem), before);
});

test('throwing UI callbacks still finish and clear the probe timer', async t => {
  const { mem, session } = await fixture();
  const before = snapshot(mem);
  const probe = prepare(session, GUID, BUILD);
  const time = clock(t);
  const pending = probe.record({ onStatus: () => { throw new Error('UI failure'); },
    onProgress: () => { throw new Error('UI failure'); } });
  time.advance(10000);
  const result = await pending;
  assert.equal(result.stage, 'done');
  assert.deepEqual(result.candidates, []);
  assert.equal(probe.active, false);
  time.advance(10000);
  assert.deepEqual(snapshot(mem), before);
});
