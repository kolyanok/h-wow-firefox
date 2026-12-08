'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sites = require('../sites.js');

test('routes only the two exact HTTPS game pages', () => {
  assert.equal(sites.resolve('https://lasthavens.com/play?test=1#game').id, 'lasthavens');
  assert.equal(sites.resolve('https://play.shadopan.com/?gpu=webgl2').id, 'shadopan');
  for (const url of [undefined, '', '/play', 'http://play.shadopan.com/',
    'https://shadopan.com/', 'https://play.shadopan.com:444/',
    'https://play.shadopan.com/other', 'https://lasthavens.com/play/',
    'https://lasthavens.com/play/other', 'https://lasthavens.com/',
    'https://user@play.shadopan.com/', 'https://user:pass@lasthavens.com/play',
    'https://play.shadopan.com.evil.example/', 'file:///play']) {
    assert.equal(sites.resolve(url), null, String(url));
  }
  assert.ok(Object.isFrozen(sites.resolve('https://play.shadopan.com/')));
});

const documentFor = (scripts = [], meta = '') => ({
  scripts: scripts.map(src => ({ src })),
  querySelector: () => ({ content: meta })
});

test('identifies same-origin hashed loaders and ShadoPan metadata', () => {
  const last = sites.resolve('https://lasthavens.com/play');
  const shado = sites.resolve('https://play.shadopan.com/');
  assert.equal(sites.build(documentFor(['https://lasthavens.com/builds/a22f80cc8c/Wow.js?test']), last), 'a22f80cc8c');
  assert.equal(sites.build(documentFor(['/builds/ff0e47602830/wow.js?test#worker']), shado), 'ff0e47602830');
  assert.equal(sites.build(documentFor([], 'ff0e47602830'), shado), 'ff0e47602830');
  assert.equal(sites.build(documentFor(['/builds/ff0e47602830/wow.js'], '1234567890'), shado), 'ff0e47602830');
  for (const build of ['abcdef', '3bc3d80ed', 'a'.repeat(10), 'a'.repeat(64)]) {
    assert.equal(sites.build(documentFor([`/builds/${build}/wow.js?test#worker`]), shado), build);
    assert.equal(sites.build(documentFor([], build), shado), build);
  }
  assert.equal(sites.build(documentFor(['/builds/abcdef/wow.js'], '3bc3d80ed'), shado), 'abcdef');
  for (const build of ['abcdef', '3bc3d80ed'])
    assert.equal(sites.build(documentFor([`/builds/${build}/Wow.js`]), last), '');
  assert.equal(sites.build(documentFor(['/builds/aaaaaaaaaa/Wow.js']), last), 'aaaaaaaaaa');
  for (const src of ['', 'https://evil.example/builds/ff0e47602830/wow.js',
    'https://lasthavens.com/builds/ff0e47602830/Wow.js',
    'https://user@play.shadopan.com/builds/ff0e47602830/wow.js',
    '/builds/too-short/wow.js', '/builds/ff0e47602830/wow.js/other']) {
    assert.equal(sites.build(documentFor([src]), shado), '', src);
  }
  assert.equal(sites.build(documentFor([], 'ff0e47602830'), last), '');
  assert.equal(sites.build(documentFor([], 'FF0E47602830'), shado), '');
  for (const build of ['', 'abcde', '3BC3D80ED', '3bc3d80eg', 'a'.repeat(65),
    ' 3bc3d80ed', '3bc3d80ed ']) {
    assert.equal(sites.build(documentFor([`/builds/${build}/wow.js`]), shado), '', build);
    assert.equal(sites.build(documentFor([], build), shado), '', build);
  }
  assert.equal(sites.build(documentFor([], '3bc3d80ed\n'), shado), '');
});
