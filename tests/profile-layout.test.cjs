'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const profiles = require('../profiles.js');
const { Session } = require('../engine.js');
const diagnostics = require('../profile-diagnostics.js');
const compatibility = require('../compatibility.js');
const speedAPI = require('../trial.js');
const teleportAPI = require('../teleport.js');
const flightAPI = require('../flight.js');

const GUID = '0x0117000000001234';
const BUILD = 'ff0e47602830';
const ROW = 8192;
const DESCRIPTOR = 16384;
const POSITION = { x: -8913.5, y: -126.5, z: 81.5 };
const bytes = memory => Buffer.from(new Uint8Array(memory.buffer));

async function fixture(shared, profileId = 'shadopan-mop-layout-v1') {
  const layout = profiles.get(profileId);
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 2, shared });
  const view = new DataView(memory.buffer);
  [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14].forEach((value, index) =>
    view.setFloat32(ROW + index * 4, value, true));
  for (const relativeOffset of layout.descriptorPointers)
    view.setUint32(ROW + relativeOffset, DESCRIPTOR, true);
  view.setBigUint64(ROW + layout.cachedGuid, BigInt(GUID), true);
  view.setBigUint64(DESCRIPTOR, BigInt(GUID), true);
  view.setUint32(DESCRIPTOR + layout.descriptorType, 25, true);
  view.setUint32(DESCRIPTOR + layout.descriptorEntry, 0, true);
  view.setFloat32(DESCRIPTOR + layout.descriptorScale, 1, true);
  for (const offsets of [layout.primaryXYZ, layout.cachedXYZ])
    [POSITION.x, POSITION.y, POSITION.z].forEach((value, index) =>
      view.setFloat32(ROW + offsets[index], value, true));
  view.setFloat32(ROW + layout.facing, 1.5, true);
  view.setFloat32(ROW + layout.copiedFacing, 1.5, true);
  view.setUint32(ROW + layout.flags, layout.requiredFlagBits, true);
  const session = new Session(() => memory, layout.id);
  session.connect();
  await session.scan({ guid: GUID });
  return { session, memory, view, layout };
}

test('profile layouts and their offset arrays are immutable', () => {
  const mop = profiles.get('shadopan-mop-layout-v1');
  assert.equal(profiles.forSession({ layout: mop }), mop);
  assert.equal(profiles.forSession({}), profiles.get('lasthavens-wotlk-layout-v1'));
  assert.throws(() => { mop.primaryXYZ[0] = -128; }, TypeError);
  assert.throws(() => { mop.flags = -80; }, TypeError);
  assert.throws(() => profiles.get('unknown'), /не поддержан/);
  assert.deepEqual(mop.descriptorPointers, [-2216, -92]);
});

test('build identifiers follow the selected client profile without coercion', () => {
  const mop = 'shadopan-mop-layout-v1';
  const wotlk = 'lasthavens-wotlk-layout-v1';
  for (const build of ['abcdef', '3bc3d80ed', 'a'.repeat(10), BUILD, 'a'.repeat(64)])
    assert.equal(profiles.isBuild(mop, build), true, build);
  for (const build of ['a'.repeat(10), BUILD, 'a'.repeat(64)])
    assert.equal(profiles.isBuild(wotlk, build), true, build);
  for (const build of ['abcdef', '3bc3d80ed'])
    assert.equal(profiles.isBuild(wotlk, build), false, build);
  const coercion = { toString() { throw new Error('must not coerce'); } };
  for (const profile of [mop, wotlk]) {
    for (const build of [undefined, null, {}, coercion, 1234567890, '', 'abcde',
      '3BC3D80ED', 'g'.repeat(10), 'a'.repeat(65), ' 3bc3d80ed',
      '3bc3d80ed ', '3bc3d80ed\n'])
      assert.equal(profiles.isBuild(profile, build), false);
  }
  for (const profile of [undefined, null, {}, coercion, [], '', 'unknown', '__proto__', 'constructor'])
    assert.equal(profiles.isBuild(profile, BUILD), false);
});

for (const shared of [false, true]) {
  test(`MoP captures its own descriptor format and both position copies (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { session, memory, layout } = await fixture(shared);
    const before = bytes(memory);
    const capture = diagnostics.capture(session, GUID, BUILD);
    assert.equal(capture.referenceProfile, layout.id);
    assert.equal(session.report.descriptorCandidates.length, 1);
    assert.equal(session.report.descriptorCandidates[0].address, '0x4000');
    assert.deepEqual(session.report.speedCandidates[0].descriptorLinks.map(link => link.distanceToSpeed), [-2216, -92]);
    assert.deepEqual(capture.primaryXYZ, POSITION);
    assert.deepEqual(capture.cachedXYZ, POSITION);
    assert.deepEqual(capture.fieldOffsets.primaryXYZ, [-116, -112, -108]);
    assert.deepEqual(capture.fieldOffsets.descriptorPointers, [-2216, -92]);
    assert.equal(capture.flags, 0);
    assert.deepEqual(bytes(memory), before);
    const inspection = compatibility.inspect(session, GUID, BUILD);
    assert.equal(inspection.profile, layout.id);
    assert.equal(inspection.features.speed, true);
    assert.equal(inspection.features.teleport, true);
    assert.equal(inspection.features.flight, layout.flightSupported);
  });

  test(`MoP speed cleanup and teleport address only the selected layout (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { session, memory, view, layout } = await fixture(shared);
    const before = bytes(memory);
    const speed = speedAPI.prepare(session, GUID, BUILD);
    const teleport = teleportAPI.prepare(session, GUID, BUILD);
    assert.deepEqual(bytes(memory), before);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const pending = speed.start({ multiplier: 2, delayMs: 0, durationMs: null });
    let result;
    const target = { x: POSITION.x + 1, y: POSITION.y, z: POSITION.z };
    try {
      t.mock.timers.tick(0);
      const expected = Buffer.from(before);
      expected.writeFloatLE(14, ROW + 4);
      expected.writeFloatLE(14, ROW + 20);
      assert.deepEqual(bytes(memory), expected);
      assert.equal(teleport.moveTo(target).stage, 'moved');
      for (const offsets of [layout.primaryXYZ, layout.cachedXYZ])
        [target.x, target.y, target.z].forEach((value, index) =>
          expected.writeFloatLE(value, ROW + offsets[index]));
      assert.deepEqual(bytes(memory), expected);
      assert.deepEqual(teleport.readPosition(), { ...target, facing: 1.5 });
    } finally {
      result = speed.stop();
      await pending;
      t.mock.timers.reset();
    }
    assert.equal(result.stage, 'restored');
    assert.equal(view.getFloat32(ROW + 4, true), 7);
    assert.equal(view.getFloat32(ROW + 20, true), 7);
    assert.equal(view.getUint32(ROW + layout.flags, true), 0);
  });

  test(`selecting WotLK for MoP data fails before a write (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { session, memory } = await fixture(shared);
    const wrongSession = new Session(() => memory, 'lasthavens-wotlk-layout-v1');
    wrongSession.connect();
    await wrongSession.scan({ guid: GUID });
    const before = bytes(memory);
    for (const api of [speedAPI, teleportAPI, flightAPI])
      assert.throws(() => api.prepare(wrongSession, GUID, BUILD));
    assert.deepEqual(bytes(memory), before);
  });

  test(`changing either MoP object link invalidates fresh operations (${shared ? 'shared' : 'ordinary'})`, async () => {
    const { session, memory, view, layout } = await fixture(shared);
    compatibility.check(session, GUID, BUILD, { feature: 'speed' });
    view.setUint32(ROW + layout.descriptorPointers[1], DESCRIPTOR + 4, true);
    const before = bytes(memory);
    assert.throws(() => speedAPI.prepare(session, GUID, BUILD), /Ссылки объекта/);
    assert.deepEqual(bytes(memory), before);
  });
}

test('MoP and WotLK retain their distinct flight masks', () => {
  const mop = profiles.get('shadopan-mop-layout-v1');
  const wotlk = profiles.get('lasthavens-wotlk-layout-v1');
  assert.equal(mop.canFlyMask, 0x00800000);
  assert.equal(mop.flyingMask, 0x01000000);
  assert.equal(mop.canFlyMask | mop.flyingMask, 0x01800000);
  assert.equal(wotlk.canFlyMask, 0x01000000);
  assert.equal(wotlk.flyingMask, 0x02000000);
  assert.equal(wotlk.canFlyMask | wotlk.flyingMask, 0x03000000);
});

for (const shared of [false, true]) {
  test(`MoP flight changes only its two flight bits and preserves movement and gravity (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { session, memory, view, layout } = await fixture(shared);
    const flagsAddress = ROW + layout.flags;
    const initialFlags = 0x00000201;
    view.setUint32(flagsAddress, initialFlags, true);
    const before = bytes(memory);
    const flight = flightAPI.prepare(session, GUID, BUILD);
    assert.deepEqual(bytes(memory), before);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
      assert.equal(flight.enable().stage, 'active');
      const expected = Buffer.from(before);
      expected.writeUInt32LE(initialFlags | 0x01800000, flagsAddress);
      assert.deepEqual(bytes(memory), expected);
      assert.equal(flight.readFlags(), 0x01800201);
      view.setUint32(flagsAddress, 0x01800202, true);
      expected.writeUInt32LE(0x01800202, flagsAddress);
      t.mock.timers.tick(500);
      assert.equal(flight.active, true);
      assert.deepEqual(bytes(memory), expected);
      assert.equal(flight.disable().stage, 'disabled');
      expected.writeUInt32LE(0x00000202, flagsAddress);
      assert.deepEqual(bytes(memory), expected);
      assert.equal(flight.readFlags(), 0x00000202);
      assert.equal(flight.active, false);
    } finally {
      flight.disable();
      t.mock.timers.reset();
    }
  });

  test(`MoP flight stops when the game clears permission and never reapplies it (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { session, memory, view, layout } = await fixture(shared);
    const flagsAddress = ROW + layout.flags;
    const flight = flightAPI.prepare(session, GUID, BUILD);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
      assert.equal(flight.enable().stage, 'active');
      assert.equal(flight.readFlags(), 0x01800000);
      view.setUint32(flagsAddress, 0x00000202, true);
      const changedByGame = bytes(memory);
      t.mock.timers.tick(500);
      assert.equal(flight.active, false);
      assert.deepEqual(bytes(memory), changedByGame);
      assert.equal(flight.disable().stage, 'server_changed');
      t.mock.timers.tick(5000);
      assert.deepEqual(bytes(memory), changedByGame);
      assert.equal(flight.readFlags(), 0x00000202);
    } finally {
      flight.disable();
      t.mock.timers.reset();
    }
  });

  test(`WotLK flight retains the original mask and required high bit (${shared ? 'shared' : 'ordinary'})`, async t => {
    const { session, memory, view, layout } = await fixture(shared, 'lasthavens-wotlk-layout-v1');
    const flagsAddress = ROW + layout.flags;
    const before = bytes(memory);
    const flight = flightAPI.prepare(session, GUID, BUILD);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
      assert.equal(flight.enable().stage, 'active');
      const expected = Buffer.from(before);
      expected.writeUInt32LE(0x83000000, flagsAddress);
      assert.deepEqual(bytes(memory), expected);
      assert.equal(flight.readFlags(), 0x83000000);
      assert.equal(flight.disable().stage, 'disabled');
      assert.equal(view.getUint32(flagsAddress, true), 0x80000000);
      assert.deepEqual(bytes(memory), before);
    } finally {
      flight.disable();
      t.mock.timers.reset();
    }
  });
}
