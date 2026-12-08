'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPanel } = require('./fixtures/content-dom.cjs');

const empty = () => ({ schemaVersion: 1, points: [], hiddenBuiltins: [] });
const example = (name = 'Сохранённая точка', map = 0) => ({
  id: 'custom-11111111-1111-4111-8111-111111111111', name, map, x: 10, y: 20, z: 30
});
const key = fixture => 'hwowLocations.' + fixture.context.AddMeToYourAnticheatIfYouLoveHitler.current().id;
const stored = fixture => fixture.state.values[key(fixture)];
const list = fixture => fixture.root.querySelectorAll('select')[2];
const ids = fixture => list(fixture).options.map(option => option.value);
const status = fixture => fixture.root.querySelector('.catalog-status').textContent;

function name(fixture, value) {
  const input = fixture.root.querySelector('.custom-name');
  input.value = value; input.emit('input');
}
function xyz(fixture, values) {
  for (const [index, value] of values.entries()) {
    const input = fixture.root.querySelectorAll('input[type="number"]')[index];
    input.value = String(value); input.emit('input');
  }
}
function select(fixture, id) { list(fixture).value = id; list(fixture).emit('change'); }
async function click(fixture, selector) {
  const button = fixture.root.querySelector(selector);
  assert.ok(button, 'control exists: ' + selector);
  assert.equal(button.disabled, false, 'control enabled: ' + selector);
  button.emit('click');
  await fixture.settle();
}

for (const site of ['shadopan', 'lasthavens']) {
  test(`${site}: saving edited XYZ persists the current map and survives a fresh panel instance`, async () => {
    const values = { hwowLanguage: 'ru' };
    const fixture = await loadPanel(site, { values });
    name(fixture, 'Моя площадка');
    xyz(fixture, [125.5, -345.25, 67]);
    await click(fixture, '.save-custom');
    assert.equal(stored(fixture).points.length, 1);
    const point = stored(fixture).points[0];
    assert.match(point.id, /^custom-/);
    assert.deepEqual({ name: point.name, map: point.map, x: point.x, y: point.y, z: point.z },
      { name: 'Моя площадка', map: 0, x: 125.5, y: -345.25, z: 67 });
    assert.ok(ids(fixture).includes(point.id));
    const reloaded = await loadPanel(site, { values });
    assert.ok(ids(reloaded).includes(point.id));
    assert.equal(reloaded.state.catalogWrites, 0, 'loading an existing catalog never rewrites it');
  });
}

test('saving current position reads fresh coordinates rather than the visible XYZ fields', async () => {
  const fixture = await loadPanel();
  name(fixture, 'Текущая позиция');
  xyz(fixture, [-1, -2, -3]);
  fixture.state.position = { x: 41.125, y: 52.25, z: 63.5 };
  const reads = fixture.state.readPositionCalls;
  await click(fixture, '.save-current');
  const point = stored(fixture).points[0];
  assert.deepEqual([point.map, point.x, point.y, point.z], [0, 41.125, 52.25, 63.5]);
  assert.ok(fixture.state.readPositionCalls > reads);
});

for (const action of ['.save-custom', '.save-current']) {
  test(`${action}: a transition before saving prevents an incorrectly scoped point`, async () => {
    const fixture = await loadPanel();
    name(fixture, 'Не сохранять на старую карту');
    xyz(fixture, [1, 2, 3]);
    fixture.state.map = 1;
    await click(fixture, action);
    assert.equal(fixture.state.catalogWrites, 0);
    assert.equal(fixture.root.querySelector('.custom-name').value, 'Не сохранять на старую карту');
    assert.equal(stored(fixture), undefined);
    await fixture.tick();
    fixture.state.position = { x: 4, y: 5, z: 6 };
    await click(fixture, '.save-current');
    assert.equal(stored(fixture).points[0].map, 1);
  });
}

test('custom destinations follow the current-map filter, including maps without built-in points', async () => {
  const fixture = await loadPanel();
  fixture.state.map = 42;
  await fixture.tick();
  assert.deepEqual(ids(fixture), []);
  name(fixture, 'Моя точка в подземелье');
  await click(fixture, '.save-current');
  const point = stored(fixture).points[0];
  assert.equal(point.map, 42);
  assert.ok(ids(fixture).includes(point.id));
  fixture.state.map = 0;
  await fixture.tick();
  assert.ok(!ids(fixture).includes(point.id));
  fixture.state.map = 42;
  await fixture.tick();
  assert.ok(ids(fixture).includes(point.id));
});

test('deleting a built-in point hides it persistently and undo restores it', async () => {
  const fixture = await loadPanel();
  assert.ok(ids(fixture).includes('stormwind'));
  select(fixture, 'stormwind');
  await click(fixture, '.delete-location');
  assert.ok(!ids(fixture).includes('stormwind'));
  assert.ok(stored(fixture).hiddenBuiltins.includes('stormwind'));
  const reloaded = await loadPanel('shadopan', { values: fixture.state.values });
  assert.ok(!ids(reloaded).includes('stormwind'));
  await click(fixture, '.undo-location');
  assert.ok(ids(fixture).includes('stormwind'));
  assert.ok(!stored(fixture).hiddenBuiltins.includes('stormwind'));
});

test('custom delete and undo restore the canonical record read during the storage transaction', async () => {
  const point = example('Ранняя подпись');
  const fixture = await loadPanel('shadopan', { catalogState: { ...empty(), points: [point] } });
  select(fixture, point.id);
  const updated = { ...point, name: 'Обновлено другой вкладкой', x: 1234.5 };
  fixture.state.values[key(fixture)] = { ...empty(), points: [updated] };
  await click(fixture, '.delete-location');
  assert.deepEqual(stored(fixture).points, []);
  assert.ok(!ids(fixture).includes(point.id));
  await click(fixture, '.undo-location');
  assert.deepEqual(stored(fixture).points[0], updated, 'undo must not resurrect the stale visible record');
  assert.ok(ids(fixture).includes(point.id));
});

test('restoring default destinations keeps every custom destination', async () => {
  const point = example();
  const fixture = await loadPanel('shadopan', { catalogState: { ...empty(), points: [point], hiddenBuiltins: ['stormwind', 'ironforge'] } });
  assert.ok(!ids(fixture).includes('stormwind'));
  assert.ok(ids(fixture).includes(point.id));
  await click(fixture, '.restore-defaults');
  assert.deepEqual(stored(fixture).points, [point]);
  assert.deepEqual(stored(fixture).hiddenBuiltins, []);
  assert.ok(ids(fixture).includes('stormwind'));
  assert.ok(ids(fixture).includes('ironforge'));
  assert.ok(ids(fixture).includes(point.id));
});

test('catalogs and hidden built-ins remain separate between the two game sites', async () => {
  const values = { hwowLanguage: 'ru' };
  const mop = await loadPanel('shadopan', { values });
  name(mop, 'Только ShadoPan');
  await click(mop, '.save-current');
  const mopId = stored(mop).points[0].id;
  select(mop, 'stormwind');
  await click(mop, '.delete-location');
  const wrath = await loadPanel('lasthavens', { values });
  assert.ok(!ids(wrath).includes(mopId));
  assert.ok(ids(wrath).includes('stormwind'));
  name(wrath, 'Только LastHavens');
  await click(wrath, '.save-current');
  const wrathId = stored(wrath).points[0].id;
  const mopReload = await loadPanel('shadopan', { values });
  assert.ok(ids(mopReload).includes(mopId));
  assert.ok(!ids(mopReload).includes(wrathId));
  assert.ok(!ids(mopReload).includes('stormwind'));
});

test('failed Save XYZ preserves typed form, persisted state and visible options', async () => {
  const fixture = await loadPanel();
  const before = ids(fixture);
  name(fixture, 'Не потерять введённое');
  xyz(fixture, [101, 202, 303]);
  fixture.state.failCatalogSet = true;
  await click(fixture, '.save-custom');
  assert.equal(fixture.state.catalogWrites, 0);
  assert.equal(stored(fixture), undefined);
  assert.deepEqual(ids(fixture), before);
  assert.equal(fixture.root.querySelector('.custom-name').value, 'Не потерять введённое');
  assert.deepEqual(fixture.root.querySelectorAll('input[type="number"]').slice(0, 3).map(input => input.value), ['101', '202', '303']);
  assert.match(status(fixture), /Fixture catalog storage write failed/);
  fixture.state.failCatalogSet = false;
  await click(fixture, '.save-custom');
  assert.equal(stored(fixture).points[0].name, 'Не потерять введённое');
});

test('a failed delete preserves the previous successful undo operation', async () => {
  const point = example();
  const fixture = await loadPanel('shadopan', { catalogState: { ...empty(), points: [point] } });
  select(fixture, point.id);
  await click(fixture, '.delete-location');
  fixture.state.failCatalogSet = true;
  select(fixture, 'stormwind');
  await click(fixture, '.delete-location');
  assert.ok(ids(fixture).includes('stormwind'));
  assert.deepEqual(stored(fixture).hiddenBuiltins, []);
  fixture.state.failCatalogSet = false;
  await click(fixture, '.undo-location');
  assert.deepEqual(stored(fixture).points, [point]);
});

test('a no-op deletion of an already-hidden built-in preserves the previous custom undo', async () => {
  const point = example('Предыдущее удаление');
  const fixture = await loadPanel('shadopan', { catalogState: { ...empty(), points: [point] } });
  select(fixture, point.id);
  await click(fixture, '.delete-location');
  assert.deepEqual(stored(fixture).points, []);
  assert.equal(fixture.root.querySelector('.undo-location').disabled, false);

  // Another tab hides this built-in after our list was rendered. The fresh
  // removal transaction reports removed:null because it has nothing to undo.
  select(fixture, 'stormwind');
  fixture.state.values[key(fixture)] = { ...empty(), hiddenBuiltins: ['stormwind'] };
  await click(fixture, '.delete-location');
  assert.ok(!ids(fixture).includes('stormwind'));
  assert.equal(fixture.root.querySelector('.undo-location').disabled, false);
  await click(fixture, '.undo-location');
  assert.deepEqual(stored(fixture).points, [point]);
  assert.deepEqual(stored(fixture).hiddenBuiltins, ['stormwind'], 'undo must preserve the removal made by another tab');
});

test('saving publishes the destination only after its storage write completes', async () => {
  const fixture = await loadPanel();
  name(fixture, 'Ожидающая запись');
  xyz(fixture, [7, 8, 9]);
  fixture.state.deferCatalogSet = true;
  await click(fixture, '.save-custom');
  assert.equal(typeof fixture.state.finishCatalogSet, 'function');
  assert.equal(stored(fixture), undefined);
  assert.equal(fixture.state.catalogWrites, 0);
  assert.ok(!list(fixture).options.some(option => option.textContent === 'Ожидающая запись'));
  assert.equal(fixture.root.querySelector('.save-custom').disabled, true);
  fixture.state.deferCatalogSet = false;
  fixture.state.finishCatalogSet();
  await fixture.settle();
  assert.equal(fixture.state.catalogWrites, 1);
  assert.equal(stored(fixture).points[0].name, 'Ожидающая запись');
  assert.ok(ids(fixture).includes(stored(fixture).points[0].id));
});

test('empty coordinate fields are rejected rather than silently saved as zero', async () => {
  const fixture = await loadPanel();
  name(fixture, 'Пустая координата');
  xyz(fixture, ['', 2, 3]);
  const button = fixture.root.querySelector('.save-custom');
  if (!button.disabled) button.emit('click');
  await fixture.settle();
  assert.equal(fixture.state.catalogWrites, 0);
  assert.equal(stored(fixture), undefined);
  assert.equal(fixture.root.querySelector('.custom-name').value, 'Пустая координата');
});

test('catalog controls and coordinate fill wait for the initial storage load', async () => {
  const fixture = await loadPanel('shadopan', { deferCatalogGet: true });
  for (const selector of ['.save-custom', '.save-current', '.delete-location', '.restore-defaults'])
    assert.equal(fixture.root.querySelector(selector).disabled, true, selector);
  assert.equal(fixture.button('Подставить координаты').disabled, true);
  assert.equal(fixture.state.catalogWrites, 0);
  fixture.state.deferCatalogGet = false;
  fixture.state.finishCatalogGet();
  await fixture.settle();
  assert.ok(ids(fixture).includes('stormwind'));
  assert.equal(fixture.button('Подставить координаты').disabled, false);
});

test('an invalid saved catalog stays untouched until a successful explicit reload', async () => {
  const invalid = { schemaVersion: 99, points: [], hiddenBuiltins: [] };
  const fixture = await loadPanel('shadopan', { catalogState: invalid });
  assert.deepEqual(stored(fixture), invalid);
  assert.equal(fixture.state.catalogWrites, 0);
  assert.equal(fixture.root.querySelector('.save-custom').disabled, true);
  assert.equal(fixture.button('Подставить координаты').disabled, true);
  assert.match(status(fixture), /повреждён|формат/i);
  fixture.state.values[key(fixture)] = empty();
  await click(fixture, '.retry-catalog');
  assert.ok(ids(fixture).includes('stormwind'));
  assert.equal(fixture.state.catalogWrites, 0, 'retry is a read rather than a reset');
});

test('a failed catalog read offers retry without reconnecting the game', async () => {
  const fixture = await loadPanel('shadopan', { failCatalogGet: true });
  const discovers = fixture.state.discovers;
  const connects = fixture.state.connects;
  assert.equal(fixture.state.catalogWrites, 0);
  assert.match(status(fixture), /Fixture catalog storage read failed/);
  fixture.state.failCatalogGet = false;
  await click(fixture, '.retry-catalog');
  assert.ok(ids(fixture).includes('stormwind'));
  assert.equal(fixture.state.discovers, discovers);
  assert.equal(fixture.state.connects, connects);
});
