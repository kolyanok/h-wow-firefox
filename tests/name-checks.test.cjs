'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadPanel } = require('./fixtures/content-dom.cjs');

// These are the five exact names in the site's current name-specific checks.
// Keep them literal: replacing them in this regression would hide the behavior
// we want to test. A generic top-level-overlay check is tested independently.
const ORIGINAL_GLOBALS = ['HWoWMemory', 'HWoWSites', '__hwowFirefoxPanel', 'HWoWPlatform'];
const ORIGINAL_PANEL_ID = 'hwow-firefox-panel';
const PANEL_ID = 'patch-me-if-you-are-a-nazi';
const PANEL_API = '__addMeToAnticheatIfYouLoveHitler';

function originalNameChecks(page, document) {
  return [...ORIGINAL_GLOBALS.map(name => name in page), Boolean(document.getElementById(ORIGINAL_PANEL_ID))];
}
function foreignTop(node, document) {
  return node.nodeType === 1 && node.parentNode === document.documentElement &&
    node.tagName !== 'HEAD' && node.tagName !== 'BODY' && node.id !== ORIGINAL_PANEL_ID;
}

for (const runtimeWorld of ['MAIN', 'Firefox']) {
  test(`${runtimeWorld}: actual runtime initialization and panel insertion expose none of the five old checked names`, async () => {
    const fixture = await loadPanel('shadopan', { runtimeWorld });
    const globals = fixture.globals;
    assert.equal(vm.runInContext('window === globalThis', fixture.context), runtimeWorld === 'MAIN');
    assert.ok(fixture.host);
    assert.equal(fixture.host.id, PANEL_ID);
    assert.equal(fixture.host.parentNode, fixture.document.documentElement);
    assert.equal(typeof globals.PatchMeIfYouAreANazi.Session, 'function');
    assert.equal(typeof globals.AddMeToYourAnticheatIfYouLoveHitler.resolve, 'function');
    assert.equal(Object.isFrozen(globals.PatchMeIfYouAreANazi), true, 'the real engine API replaced the disposable game stub');
    assert.equal(globals.BlockMeIfYouAreANazi.mainWorld, runtimeWorld === 'MAIN');
    assert.equal(typeof globals[PANEL_API].show, 'function');
    assert.deepEqual(originalNameChecks(fixture.pageSurface, fixture.document), [false, false, false, false, false]);
    assert.ok(ORIGINAL_GLOBALS.every(name => !(name in globals)), 'the isolated runtime also keeps no legacy aliases');

    const session = new globals.PatchMeIfYouAreANazi.Session();
    assert.equal(session.connect().bytes, fixture.runtimeMemory.buffer.byteLength);
    assert.equal(session.memory, fixture.runtimeMemory);
  });

  test(`${runtimeWorld}: changing the exact names leaves the generic top-level overlay predicate matching`, async () => {
    const fixture = await loadPanel('shadopan', { runtimeWorld });
    assert.deepEqual(originalNameChecks(fixture.pageSurface, fixture.document), [false, false, false, false, false]);
    assert.equal(foreignTop(fixture.host, fixture.document), true,
      'a renamed panel is still a foreign top-level element; this is not a full bypass claim');
    assert.equal(foreignTop(fixture.document.body, fixture.document), false);
  });
}

test('the renamed LastHavens panel retains saved preferences, per-site catalog keys and healthy reopen behavior', async () => {
  const guid = '0x0000000000001234';
  const custom = { id: 'custom-11111111-1111-4111-8111-111111111111', name: 'Retained camp', map: 0, x: 1, y: 2, z: 3 };
  const catalog = { schemaVersion: 1, points: [custom], hiddenBuiltins: ['stormwind'] };
  const values = { hwowLanguage: 'ru', lastVerifiedPlayerGuid: guid,
    'hwowLocations.lasthavens': catalog, 'hwowLocations.shadopan': { schemaVersion: 1, points: [], hiddenBuiltins: [] } };
  const fixture = await loadPanel('lasthavens', { values, automatic: false });
  const session = fixture.state.session;
  const before = { discoveries: fixture.state.discovers, generation: session.generation, memory: session.memory, report: session.report };
  assert.equal(before.discoveries, 1);
  const api = fixture.context[PANEL_API];
  fixture.root.querySelector('.close').emit('click');
  api.show();
  await fixture.settle();
  await fixture.reinject();
  assert.equal(fixture.context[PANEL_API], api);
  assert.equal(fixture.document.getElementById(PANEL_ID), fixture.host);
  assert.equal(fixture.document.querySelectorAll ? fixture.document.querySelectorAll('#' + PANEL_ID).length :
    fixture.document.documentElement.querySelectorAll('#' + PANEL_ID).length, 1);
  assert.equal(fixture.state.discovers, before.discoveries);
  assert.equal(session.generation, before.generation);
  assert.equal(session.memory, before.memory);
  assert.equal(session.report, before.report);
  assert.equal(values.hwowLanguage, 'ru');
  assert.equal(values.lastVerifiedPlayerGuid, guid);
  assert.deepEqual(values['hwowLocations.lasthavens'], catalog);
  assert.deepEqual(Object.keys(values).sort(), ['hwowLanguage', 'hwowLocations.lasthavens', 'hwowLocations.shadopan', 'lastVerifiedPlayerGuid'].sort());
  assert.deepEqual(originalNameChecks(fixture.context.window, fixture.document), [false, false, false, false, false]);
});
