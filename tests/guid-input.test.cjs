'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const modulePath = path.resolve(__dirname, '../guid-input.js');
const { normalize } = require(modulePath);
const GUID = '0x112233445566aabb';

test('normalizes exact mixed-case GUIDs and surrounding whitespace without numeric precision loss', () => {
  assert.equal(normalize(' \n0X112233445566AAbB\t'), GUID);
  assert.equal(normalize('0xFFFFFFFFFFFFFFFF'), '0xffffffffffffffff');
  assert.equal(normalize('0x0000000000000001'), '0x0000000000000001');
});

test('extracts one GUID from quoted /dump output and timestamped multiline chat', () => {
  assert.equal(normalize('/dump [1]="0x112233445566AABB"'), GUID);
  assert.equal(normalize('[20:55:00] Dump: value=UnitGUID("player")\n[20:55:00] [1]="0x112233445566AABB"'), GUID);
  assert.equal(normalize('GUID персонажа: «0x112233445566aabb».'), GUID);
});

test('identical repeated GUIDs are accepted regardless of case', () => {
  assert.equal(normalize(`"${GUID}"\n[1]="0X112233445566AABB"\n[2]="${GUID}"`), GUID);
});

test('different valid GUIDs are ambiguous instead of selecting the first', () => {
  assert.throws(() => normalize(`${GUID}\n0x112233445566aabc`), /несколько разных GUID/);
});

test('zero, incomplete, overlong, nonhex and embedded GUID-like tokens are rejected', () => {
  for (const invalid of [
    '0x0000000000000000', '0x', '0x112233445566aab', '0x112233445566aabb0',
    '0x112233445566aabg', '0x112233445566aabbG', '0x112233445566aabb_',
    'prefix0x112233445566aabb', '_0x112233445566aabb', 'я0x112233445566aabb',
    '0x112233445566aabbя', '0x112233445566aabb\u0301', '0x11223344-5566aabb',
    '0x11223344.5566aabb', '0x112233445566 aa', '112233445566aabb'
  ]) assert.throws(() => normalize(invalid), Error, invalid);
});

test('a valid GUID does not hide a second malformed or zero token in copied text', () => {
  for (const invalid of ['0x123', '0x112233445566aabb00', '0x112233445566aabg',
    '0x0000000000000000', `prefix${GUID}`, '0x']) {
    assert.throws(() => normalize(`${GUID}\n[2]="${invalid}"`), Error, invalid);
    assert.throws(() => normalize(`"${invalid}"\n${GUID}`), Error, invalid);
  }
});

test('empty, missing and non-string inputs fail without coercing arbitrary objects', () => {
  let coerced = false;
  const object = { toString() { coerced = true; return GUID; } };
  for (const input of ['', ' \n\t', 'Dump: value=nil', null, undefined, 123, object])
    assert.throws(() => normalize(input));
  assert.equal(coerced, false);
});

test('input length is capped at 8192 characters, including whitespace', () => {
  assert.equal(normalize(' '.repeat(8192 - GUID.length) + GUID), GUID);
  assert.throws(() => normalize(' '.repeat(8193 - GUID.length) + GUID), /8192/);
  assert.throws(() => normalize(`${GUID}${' '.repeat(8192)}`), /8192/);
});

test('browser UMD exposes only a frozen normalizer and repeated loading is harmless', () => {
  const source = fs.readFileSync(modulePath, 'utf8');
  const context = vm.createContext({});
  vm.runInContext(source, context);
  const api = context.HWoWGuidInput;
  assert.equal(api.normalize(GUID), GUID);
  assert.deepEqual(Object.keys(api), ['normalize']);
  assert.equal(Object.isFrozen(api), true);
  vm.runInContext(source, context);
  assert.equal(context.HWoWGuidInput, api);
});

test('AMD branch returns the same narrow API without creating a browser global', () => {
  let api;
  const define = (dependencies, factory) => { assert.equal(dependencies.length, 0); api = factory(); };
  define.amd = {};
  const context = vm.createContext({ define });
  vm.runInContext(fs.readFileSync(modulePath, 'utf8'), context);
  assert.equal(api.normalize(GUID), GUID);
  assert.equal(context.HWoWGuidInput, undefined);
});
