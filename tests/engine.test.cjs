'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Session, parseGUID, speedRow } = require(path.resolve(__dirname, '../engine.js'));

const CHUNK = 4 * 1024 * 1024;
const PAGE = 64 * 1024;
const GUID = '0x1122334455667788';
const ROW = [2.5, 7, 4.5, 4.722222, 2.5, Math.PI, 7, 4.5, Math.PI];
const hex = value => `0x${value.toString(16)}`;

function memory(bytes = PAGE, options = {}) {
  return new WebAssembly.Memory({ initial: Math.ceil(bytes / PAGE), ...options });
}

// Fixture writes initialize disposable synthetic WASM memory only.
function putRow(mem, offset, row = ROW) {
  const view = new DataView(mem.buffer);
  row.forEach((value, index) => view.setFloat32(offset + index * 4, value, true));
}

function putGUID(mem, offset, guid = GUID) {
  new DataView(mem.buffer).setBigUint64(offset, BigInt(guid), true);
}

function connected(mem) {
  const session = new Session(() => mem);
  const report = session.connect();
  assert.equal(report.mode, 'read_only');
  assert.equal(report.complete, false);
  return session;
}

test('table and GUID spanning a scan chunk boundary are visited once', async () => {
  const mem = memory(CHUNK * 2);
  const rowOffset = CHUNK - 20;
  const guidOffset = CHUNK - 4;
  // Separate scans keep the two fixture structures from overlapping each other.
  putRow(mem, rowOffset);
  let report = await connected(mem).scan();
  assert.equal(report.speedCandidateCount, 1);
  assert.equal(report.speedCandidates[0].address, hex(rowOffset));

  const guidMem = memory(CHUNK * 2);
  putGUID(guidMem, guidOffset);
  report = await connected(guidMem).scan({ guid: GUID });
  assert.equal(report.guidMatchCount, 1);
  assert.deepEqual(report.guidMatches, [hex(guidOffset)]);
});

test('malformed, short, zero and nonhex GUIDs are rejected before scanning', async () => {
  const malformed = ['', '0x0', '0x0000000000000000', '1122334455667788',
    '0x112233445566778899', '0x112233445566778g', 'Player-1-1234'];
  for (const value of malformed) assert.throws(() => parseGUID(value), /GUID/);
  assert.deepEqual(parseGUID('  0X1122334455667788  '), {
    low: 0x55667788, high: 0x11223344
  });

  const session = connected(memory());
  let progressCalled = false;
  await assert.rejects(session.scan({
    guid: '0x1122', progress: () => { progressCalled = true; }
  }), /GUID/);
  assert.equal(progressCalled, false);
  assert.equal(session.report.complete, false);
});

test('duplicate tables remain separate candidates; partial and malformed matches are excluded', async () => {
  const mem = memory();
  putRow(mem, 64);
  putRow(mem, 512);
  putRow(mem, 1024, ROW.map((value, index) => index === 1 ? Infinity : value));
  putRow(mem, 1536, ROW.map((value, index) => index === 5 ? 100001 : value));
  putRow(mem, 2048, ROW.map((value, index) => index === 6 ? NaN : value));
  const view = new DataView(mem.buffer);
  // A matching first float at the end is not a complete structure.
  view.setFloat32(mem.buffer.byteLength - 4, 2.5, true);
  putGUID(mem, 4096);
  putGUID(mem, 4104);
  view.setUint32(4200, 0x55667788, true); // Correct low word, wrong high word.
  view.setUint32(4304, 0x11223344, true); // Correct high word, wrong low word.
  const before = Buffer.from(new Uint8Array(mem.buffer));

  const report = await connected(mem).scan({ guid: GUID });
  assert.equal(report.speedCandidateCount, 2);
  assert.deepEqual(report.speedCandidates.map(row => row.address), ['0x40', '0x200']);
  assert.equal(report.guidMatchCount, 2);
  assert.deepEqual(report.guidMatches, ['0x1000', '0x1008']);
  assert.deepEqual(report.speedCandidates[0].nearbyGuid, [
    { address: '0x1000', distance: 4096 - 64 },
    { address: '0x1008', distance: 4104 - 64 }
  ]);
  assert.equal(report.truncated, false);
  assert.deepEqual(Buffer.from(mem.buffer), before, 'scanner must not mutate fixture memory');
});

for (const shared of [false, true]) {
  test(`memory growth refreshes views between chunks (${shared ? 'shared' : 'unshared'})`, async () => {
    const mem = memory(CHUNK * 2, { maximum: CHUNK * 2 / PAGE + 1, shared });
    const rowOffset = CHUNK + 128;
    putRow(mem, rowOffset);
    const originalBuffer = mem.buffer;
    const originalLength = originalBuffer.byteLength;
    let grew = false;
    const report = await connected(mem).scan({ progress: () => {
      if (!grew) {
        grew = true;
        mem.grow(1);
      }
    } });
    assert.equal(grew, true);
    assert.equal(report.complete, true);
    assert.equal(report.speedCandidateCount, 1);
    assert.equal(report.speedCandidates[0].address, hex(rowOffset));
    assert.equal(report.bytes, originalLength, 'scan describes the initial search extent');
    assert.equal(mem.buffer.byteLength, originalLength + PAGE);
    assert.equal(originalBuffer.byteLength, shared ? originalLength : 0);
    assert.equal(report.shared, shared);
  });
}

test('cancellation stops before scanning another chunk and never publishes a partial result', async () => {
  const mem = memory(CHUNK * 2);
  putRow(mem, CHUNK + 128);
  const session = connected(mem);
  const progress = [];
  await assert.rejects(session.scan({ progress: value => {
    progress.push(value);
    session.cancel();
  } }), /остановлен/);
  assert.deepEqual(progress, [50]);
  assert.equal(session.report.complete, false);
  assert.deepEqual(session.report.speedCandidates, []);
});

test('replacing the memory identity aborts the current session', async () => {
  const first = memory(CHUNK * 2);
  const replacement = memory(CHUNK * 2);
  let current = first;
  const session = new Session(() => current);
  session.connect();
  await assert.rejects(session.scan({ progress: () => { current = replacement; } }), /перезапущена/);
  assert.equal(session.memory, null);
  assert.equal(session.report.complete, false);
  assert.throws(() => session.view(), /подключись/);
  assert.equal(session.connect().complete, false);
  assert.equal((await session.scan()).complete, true);
});

test('candidate retention is capped while total counts remain exact', async () => {
  const mem = memory();
  for (let i = 0; i < 300; i++) putRow(mem, 1024 + i * 64);
  for (let i = 0; i < 600; i++) putGUID(mem, 32768 + i * 8);
  const report = await connected(mem).scan({ guid: GUID });
  assert.equal(report.speedCandidateCount, 300);
  assert.equal(report.speedCandidates.length, 256);
  assert.equal(report.guidMatchCount, 600);
  assert.equal(report.guidMatches.length, 512);
  assert.equal(report.truncated, true);
  assert.equal(report.speedCandidates[255].address, hex(1024 + 255 * 64));
  assert.equal(report.guidMatches[511], hex(32768 + 511 * 8));
});

test('starting another scan invalidates the previous completed report even if cancelled', async () => {
  const session = connected(memory(CHUNK * 2));
  assert.equal((await session.scan()).complete, true);
  await assert.rejects(session.scan({ progress: () => { session.cancel(); } }), /остановлен/);
  assert.equal(session.report.complete, false, 'cancelled scan must not leave an old report marked complete');
});

test('failed connection clears the report and a later valid connection recovers', async () => {
  const valid = memory();
  let current = valid;
  const session = new Session(() => current);
  session.connect();
  await session.scan();
  current = {};
  assert.throws(() => session.connect(), /доступ к буферу/);
  assert.equal(session.report, null);
  assert.equal(session.memory, null);
  await assert.rejects(session.scan(), /Сначала подключись/);
  current = valid;
  const result = session.connect();
  assert.equal(result.complete, false);
  assert.equal(result.bytes, PAGE);
  assert.equal((await session.scan()).complete, true);
});

test('speed row discovery never reads a typed-array constructor or species', () => {
  const floats = new Float32Array(ROW);
  const expected = Array.from(floats);
  let constructorReads = 0;
  Object.defineProperty(floats, 'constructor', {
    get() {
      constructorReads++;
      throw new Error('Permission denied to access property constructor');
    }
  });
  assert.deepEqual(speedRow(floats, 0), expected);
  assert.equal(constructorReads, 0);
});

test('matching prefixes survive alternate trailing layouts without assigning field meanings', async () => {
  const mem = memory();
  const alternate = [2.5, 14, 4.5, 4.722222, 2.5, 1, Math.PI, 4.5, 7];
  const unknown = [2.5, 7, 4.5, 4.722222, 2.5, 0, -4.5, 12, -100000];
  putRow(mem, 128, alternate);
  putRow(mem, 512, unknown);
  const before = Buffer.from(new Uint8Array(mem.buffer));
  const report = await connected(mem).scan();
  assert.equal(report.mode, 'read_only');
  assert.equal(report.speedCandidateCount, 2);
  assert.deepEqual(report.speedCandidates.map(row => row.values), [
    Array.from(new Float32Array(alternate)), Array.from(new Float32Array(unknown))
  ]);
  assert.deepEqual(Buffer.from(mem.buffer), before);
});

test('discovery keeps prefix and run bounds while rejecting unbounded tails', () => {
  for (const value of [0, 0.99, 80.1, Infinity, NaN]) {
    const row = new Float32Array(ROW);
    row[1] = value;
    assert.equal(speedRow(row, 0), null);
  }
  for (const value of [-100001, 100001, Infinity, -Infinity, NaN]) {
    const row = new Float32Array(ROW);
    row[8] = value;
    assert.equal(speedRow(row, 0), null);
  }
  for (const value of [1, 80]) {
    const row = new Float32Array(ROW);
    row[1] = value;
    assert.notEqual(speedRow(row, 0), null);
  }
  for (const index of [0, 2, 3, 4]) {
    const row = new Float32Array(ROW);
    row[index] += 1;
    assert.equal(speedRow(row, 0), null);
  }
});

async function facingFixture(firstAngle = 1.25) {
  const mem = memory();
  const rowOffset = 4096;
  const facingOffset = rowOffset - 64;
  const decoyOffset = rowOffset - 512;
  const guidOffsets = [2048, 4160];
  putRow(mem, rowOffset);
  guidOffsets.forEach(offset => putGUID(mem, offset));
  const view = new DataView(mem.buffer);
  [11.5, -22.25, 33.75].forEach((value, index) => view.setFloat32(facingOffset - 12 + index * 4, value, true));
  view.setFloat32(facingOffset, firstAngle, true);
  view.setFloat32(decoyOffset, firstAngle, true);
  let current = mem;
  const session = new Session(() => current);
  session.connect();
  await session.scan({ guid: GUID });
  return { mem, session, rowOffset, facingOffset, decoyOffset, guidOffsets,
    replaceMemory: next => { current = next; } };
}

test('two facing samples narrow existing offsets and only return bounded neighboring candidates', async () => {
  const { mem, session, rowOffset, facingOffset, decoyOffset, guidOffsets } = await facingFixture();
  let before = Buffer.from(new Uint8Array(mem.buffer));
  const first = session.captureFacing(1.25);
  assert.equal(first.phase, 'first');
  assert.equal(first.angle, 1.25);
  assert.deepEqual(first.matches.map(match => match.address), [hex(decoyOffset), hex(facingOffset)]);
  assert.deepEqual(Buffer.from(mem.buffer), before);

  new DataView(mem.buffer).setFloat32(facingOffset, 2.75, true);
  before = Buffer.from(new Uint8Array(mem.buffer));
  const second = session.captureFacing(2.75, 'second');
  assert.deepEqual(second, {
    phase: 'second', angle: 2.75,
    matches: [{ address: hex(facingOffset), relativeToSpeed: facingOffset - rowOffset,
      precedingFloats: [11.5, -22.25, 33.75] }],
    survivingGuid: guidOffsets.map(hex), changedGuid: []
  });
  assert.equal(session.report.facingCalibration, second);
  assert.deepEqual(Buffer.from(mem.buffer), before);
  assert.throws(() => session.captureFacing(3.5, 'second'), /первое направление/);
});

test('facing search excludes the whole speed row and omits unbounded preceding values', async () => {
  const { mem, session, facingOffset, decoyOffset } = await facingFixture(2.5);
  new DataView(mem.buffer).setFloat32(facingOffset - 8, Infinity, true);
  const result = session.captureFacing(2.5);
  assert.deepEqual(result.matches.map(match => match.address), [hex(decoyOffset), hex(facingOffset)]);
  assert.equal(Object.hasOwn(result.matches[1], 'precedingFloats'), false);
});

test('facing comparison checks circular angle distance and validates angle inputs', async () => {
  const { session } = await facingFixture(0.05);
  session.captureFacing(0.05);
  assert.throws(() => session.captureFacing(2 * Math.PI - 0.05, 'second'), /0,2 радиана/);
  for (const angle of [NaN, Infinity, -Infinity, -Math.PI - 0.01, 2 * Math.PI + 0.01, '1'])
    assert.throws(() => session.captureFacing(angle), /числом/);
  assert.throws(() => session.captureFacing(1, 'third'), /Неизвестный этап/);
});

test('cancel and fresh scans invalidate private facing samples', async () => {
  const { session } = await facingFixture();
  session.captureFacing(1.25);
  session.cancel();
  assert.equal(Object.hasOwn(session.report, 'facingCalibration'), false);
  assert.throws(() => session.captureFacing(2.75, 'second'), /новый поиск/);
  await session.scan({ guid: GUID });
  assert.throws(() => session.captureFacing(2.75, 'second'), /первое направление/);
  session.captureFacing(1.25);
  session.connect();
  assert.throws(() => session.captureFacing(2.75, 'second'), /новый поиск/);
});

test('replacing memory between facing samples invalidates the calibration', async () => {
  const { session, replaceMemory } = await facingFixture();
  session.captureFacing(1.25);
  replaceMemory(memory());
  assert.throws(() => session.captureFacing(2.75, 'second'), /перезапущена/);
  assert.equal(session.memory, null);
  assert.equal(Object.hasOwn(session.report, 'facingCalibration'), false);
});

test('changed temporary GUID copies remain diagnostic while a prior GUID survives', async () => {
  const { session, mem, guidOffsets, facingOffset } = await facingFixture();
  session.captureFacing(1.25);
  putGUID(mem, guidOffsets[1], '0x1122334455667799');
  new DataView(mem.buffer).setFloat32(facingOffset, 2.75, true);
  const before = Buffer.from(new Uint8Array(mem.buffer));
  const result = session.captureFacing(2.75, 'second');
  assert.deepEqual(result.survivingGuid, [hex(guidOffsets[0])]);
  assert.deepEqual(result.changedGuid, [hex(guidOffsets[1])]);
  assert.equal(result.matches.length, 1);
  assert.deepEqual(Buffer.from(mem.buffer), before);
});

test('facing calibration rejects the loss of every GUID from the original scan', async () => {
  const { session, mem, guidOffsets } = await facingFixture();
  session.captureFacing(1.25);
  guidOffsets.forEach(offset => putGUID(mem, offset, '0x1122334455667799'));
  assert.throws(() => session.captureFacing(2.75, 'second'), /ни одного.*GUID/);
  assert.equal(Object.hasOwn(session.report, 'facingCalibration'), false);
});

test('a newly matching GUID cannot replace all GUIDs retained in the first sample', async () => {
  const { session, mem, guidOffsets } = await facingFixture();
  putGUID(mem, guidOffsets[1], '0x1122334455667799');
  const first = session.captureFacing(1.25);
  assert.deepEqual(first.survivingGuid, [hex(guidOffsets[0])]);
  assert.deepEqual(first.changedGuid, [hex(guidOffsets[1])]);
  putGUID(mem, guidOffsets[0], '0x1122334455667799');
  putGUID(mem, guidOffsets[1]);
  assert.throws(() => session.captureFacing(2.75, 'second'), /ни одного прежнего.*GUID/);
  assert.equal(Object.hasOwn(session.report, 'facingCalibration'), false);
});

test('any changed speed-row bit rejects facing calibration', async () => {
  const { session, mem, rowOffset } = await facingFixture();
  session.captureFacing(1.25);
  const view = new DataView(mem.buffer);
  // One ULP changes the bit pattern even though the float remains near seven.
  view.setUint32(rowOffset + 4, view.getUint32(rowOffset + 4, true) + 1, true);
  assert.throws(() => session.captureFacing(2.75, 'second'), /Таблица изменилась/);
  assert.equal(Object.hasOwn(session.report, 'facingCalibration'), false);
});

test('facing calibration requires a GUID scan with exactly one untruncated related row', async () => {
  const mem = memory();
  putRow(mem, 4096);
  putGUID(mem, 2048);
  const session = connected(mem);
  assert.throws(() => session.captureFacing(1.25), /новый поиск/);
  await session.scan();
  assert.throws(() => session.captureFacing(1.25), /нужен поиск с GUID/);
  putRow(mem, 8192);
  await session.scan({ guid: GUID });
  assert.throws(() => session.captureFacing(1.25), /ровно один кандидат/);

  const capped = memory();
  putRow(capped, 1024);
  for (let i = 0; i < 600; i++) putGUID(capped, 2048 + i * 8);
  const cappedSession = connected(capped);
  await cappedSession.scan({ guid: GUID });
  assert.throws(() => cappedSession.captureFacing(1.25), /усечены/);
});

function putDescriptor(mem, offset, { type = 25, entry = 0, scale = 1, guid = GUID } = {}) {
  putGUID(mem, offset, guid);
  const view = new DataView(mem.buffer);
  view.setUint32(offset + 8, type, true);
  view.setUint32(offset + 12, entry, true);
  view.setFloat32(offset + 16, scale, true);
}

test('descriptor candidates require GUID, exact type/entry and finite bounded scale', async () => {
  const mem = memory();
  putDescriptor(mem, 512, { scale: 0.1 });
  putDescriptor(mem, 1024, { scale: 10 });
  putDescriptor(mem, 1536, { type: 9 });
  putDescriptor(mem, 2048, { entry: 1 });
  putDescriptor(mem, 2560, { scale: 0.09 });
  putDescriptor(mem, 3072, { scale: 10.01 });
  putDescriptor(mem, 3584, { scale: NaN });
  putDescriptor(mem, 4096, { scale: Infinity });
  putDescriptor(mem, 4608, { guid: '0x1122334455667799' });
  // A GUID at the last eight bytes must not cause an out-of-bounds header read.
  putGUID(mem, mem.buffer.byteLength - 8);
  const before = Buffer.from(new Uint8Array(mem.buffer));
  const report = await connected(mem).scan({ guid: GUID });
  assert.deepEqual(report.descriptorCandidates, [
    { address: '0x200', type: 25, entry: 0, scale: Math.fround(0.1) },
    { address: '0x400', type: 25, entry: 0, scale: 10 }
  ]);
  assert.deepEqual(Buffer.from(mem.buffer), before);
});

test('descriptor links search aligned words only within the preceding 4096-byte window', async () => {
  const mem = memory();
  const rowOffset = 8192;
  putRow(mem, rowOffset);
  putDescriptor(mem, 512);
  putDescriptor(mem, 1024);
  putDescriptor(mem, 1536, { type: 9 });
  const view = new DataView(mem.buffer);
  view.setUint32(rowOffset - 4096, 512, true);
  view.setUint32(rowOffset - 4, 1024, true);
  view.setUint32(rowOffset - 4100, 512, true); // Before search window.
  view.setUint32(rowOffset + 40, 512, true); // After the row.
  view.setUint32(rowOffset - 101, 512, true); // Unaligned byte pattern.
  view.setUint32(rowOffset - 128, 1536, true); // Invalid descriptor header.
  const before = Buffer.from(new Uint8Array(mem.buffer));
  const report = await connected(mem).scan({ guid: GUID });
  assert.equal(report.speedCandidateCount, 1);
  assert.deepEqual(report.speedCandidates[0].descriptorLinks, [
    { pointerAddress: hex(rowOffset - 4096), descriptorAddress: '0x200', distanceToSpeed: -4096 },
    { pointerAddress: hex(rowOffset - 4), descriptorAddress: '0x400', distanceToSpeed: -4 }
  ]);
  assert.deepEqual(Buffer.from(mem.buffer), before);
});

test('descriptor link search clamps its lower bound to the start of memory', async () => {
  const mem = memory();
  putRow(mem, 64);
  putDescriptor(mem, 4096);
  new DataView(mem.buffer).setUint32(0, 4096, true);
  const report = await connected(mem).scan({ guid: GUID });
  assert.deepEqual(report.speedCandidates[0].descriptorLinks, [
    { pointerAddress: '0x0', descriptorAddress: '0x1000', distanceToSpeed: -64 }
  ]);
});

test('descriptor processing stays within the retained 512 GUID hits', async () => {
  const mem = memory();
  const rowOffset = 32768;
  putRow(mem, rowOffset);
  for (let i = 0; i < 520; i++) putDescriptor(mem, 1024 + i * 24);
  const view = new DataView(mem.buffer);
  view.setUint32(rowOffset - 12, 1024, true);
  view.setUint32(rowOffset - 8, 1024 + 511 * 24, true);
  view.setUint32(rowOffset - 4, 1024 + 512 * 24, true);
  const report = await connected(mem).scan({ guid: GUID });
  assert.equal(report.guidMatchCount, 520);
  assert.equal(report.guidMatches.length, 512);
  assert.equal(report.descriptorCandidates.length, 512);
  assert.equal(report.truncated, true);
  assert.deepEqual(report.speedCandidates[0].descriptorLinks.map(link => link.descriptorAddress), [
    hex(1024), hex(1024 + 511 * 24)
  ]);
});
