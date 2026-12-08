'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPanel } = require('./fixtures/content-dom.cjs');

function identity(fixture) {
  const state = fixture.state;
  return { session: state.session, report: state.session.report, memory: state.session.memory,
    generation: state.session.generation, connects: state.connects, discovers: state.discovers,
    cancels: state.cancels, trial: state.trial, flight: state.flight,
    speedStops: state.speedStops, flightDisables: state.flightDisables };
}
function assertSameBinding(fixture, before) {
  const state = fixture.state;
  assert.equal(state.session, before.session);
  assert.equal(state.session.report, before.report);
  assert.equal(state.session.memory, before.memory);
  assert.equal(state.session.generation, before.generation);
  assert.equal(state.connects, before.connects);
  assert.equal(state.discovers, before.discovers);
  assert.equal(state.cancels, before.cancels);
  assert.equal(state.trial, before.trial);
  assert.equal(state.flight, before.flight);
}
async function activateBoth(fixture) {
  fixture.button('Включить').emit('click');
  fixture.button('Включить полёт').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.trial.active, true);
  assert.equal(fixture.state.flight.active, true);
}

for (const site of ['shadopan', 'lasthavens']) {
  test(`${site}: reopening a healthy panel preserves the prepared binding without reconnecting`, async () => {
    const fixture = await loadPanel(site);
    const before = identity(fixture);
    fixture.context.__addMeToAnticheatIfYouLoveHitler.show();
    await fixture.settle();
    await fixture.reinject();
    assertSameBinding(fixture, before);
  });

  test(`${site}: minimize and restore preserve active speed and flight`, async () => {
    const fixture = await loadPanel(site);
    await activateBoth(fixture);
    const before = identity(fixture);
    fixture.root.querySelector('.minimize').emit('click');
    await fixture.settle();
    assert.equal(fixture.root.querySelector('.panel').hidden, true);
    assert.equal(fixture.root.querySelector('.mini').hidden, false);
    assert.notEqual(fixture.host.style.getPropertyValue('display'), 'none');
    assertSameBinding(fixture, before);
    assert.equal(fixture.state.trial.active, true);
    assert.equal(fixture.state.flight.active, true);
    assert.equal(fixture.state.speedStops, before.speedStops);
    assert.equal(fixture.state.flightDisables, before.flightDisables);
    fixture.root.querySelector('.mini').emit('click');
    await fixture.settle();
    assert.equal(fixture.root.querySelector('.panel').hidden, false);
    assert.equal(fixture.root.querySelector('.mini').hidden, true);
    assertSameBinding(fixture, before);
    assert.equal(fixture.document.activeElement.id, 'canvas');
  });

  test(`${site}: hide and extension-button reopen leave active modes and selection intact`, async () => {
    const fixture = await loadPanel(site);
    const range = fixture.root.querySelector('input[type="range"]');
    range.value = '5'; range.emit('input');
    await activateBoth(fixture);
    const before = identity(fixture);
    fixture.root.querySelector('.close').emit('click');
    await fixture.settle();
    assert.equal(fixture.host.style.getPropertyValue('display'), 'none');
    await fixture.tick();
    assertSameBinding(fixture, before);
    assert.equal(fixture.state.trial.active, true);
    assert.equal(fixture.state.flight.active, true);
    fixture.context.__addMeToAnticheatIfYouLoveHitler.show();
    await fixture.settle();
    assert.notEqual(fixture.host.style.getPropertyValue('display'), 'none');
    assertSameBinding(fixture, before);
    assert.equal(range.value, '5');
    assert.equal(fixture.state.speedStops, before.speedStops);
    assert.equal(fixture.state.flightDisables, before.flightDisables);
  });

  test(`${site}: hidden heartbeat rebinds a changed map without opening the panel`, async () => {
    const fixture = await loadPanel(site);
    fixture.root.querySelector('.close').emit('click');
    await fixture.settle();
    const discovers = fixture.state.discovers;
    fixture.state.map = site === 'shadopan' ? 870 : 571;
    await fixture.tick();
    assert.equal(fixture.state.discovers, discovers + 1);
    assert.equal(fixture.state.session.report.localPlayer.map, fixture.state.map);
    assert.equal(fixture.host.style.getPropertyValue('display'), 'none');
    fixture.context.__addMeToAnticheatIfYouLoveHitler.show();
    await fixture.settle();
    assert.equal(fixture.state.discovers, discovers + 1, 'opening after hidden recovery must not scan again');
    assert.equal(fixture.root.querySelectorAll('select')[1].value, String(fixture.state.map));
  });

  test(`${site}: explicit stop-all restores both modes while retaining a usable connection`, async () => {
    const fixture = await loadPanel(site);
    await activateBoth(fixture);
    const before = identity(fixture);
    fixture.root.querySelector('.stop-all').emit('click');
    await fixture.settle();
    assert.equal(fixture.state.trial.active, false);
    assert.equal(fixture.state.flight.active, false);
    assert.equal(before.trial.active, false);
    assert.equal(before.flight.active, false);
    assert.equal(fixture.state.session.report, before.report);
    assert.equal(fixture.state.session.memory, before.memory);
    assert.equal(fixture.state.session.generation, before.generation);
    assert.equal(fixture.state.connects, before.connects);
    assert.equal(fixture.state.discovers, before.discovers);
    assert.equal(fixture.state.cancels, before.cancels);
    assert.equal(fixture.button('Включить').disabled, false);
    assert.equal(fixture.button('Включить полёт').disabled, false);
  });
}

test('hiding a panel with a pending read-only probe does not cancel the probe or session', async () => {
  const fixture = await loadPanel();
  fixture.button('Проверить движение').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.probe.active, true);
  const before = identity(fixture);
  fixture.root.querySelector('.minimize').emit('click');
  fixture.root.querySelector('.close').emit('click');
  await fixture.tick();
  fixture.context.__addMeToAnticheatIfYouLoveHitler.show();
  await fixture.settle();
  assertSameBinding(fixture, before);
  assert.equal(fixture.state.probe.active, true);
  assert.equal(fixture.state.probeCancels, 0);
  assert.equal(fixture.button('Отмена').disabled, false);
  fixture.button('Отмена').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.probe.active, false);
  assert.equal(fixture.state.probeCancels, 1);
});

for (const site of ['shadopan', 'lasthavens']) {
  test(`${site}: switching tabs and returning preserves active modes and the existing binding`, async () => {
    const fixture = await loadPanel(site);
    await activateBoth(fixture);
    const before = identity(fixture);
    const starts = fixture.state.speedStarts, enables = fixture.state.flightEnables;
    fixture.root.querySelector('.minimize').emit('click');
    fixture.document.hidden = true;
    fixture.document.emit('visibilitychange');
    await fixture.settle();
    await fixture.tick();
    assertSameBinding(fixture, before);
    assert.equal(fixture.state.trial.active, true);
    assert.equal(fixture.state.flight.active, true);
    assert.equal(fixture.state.speedStops, before.speedStops);
    assert.equal(fixture.state.flightDisables, before.flightDisables);
    fixture.document.hidden = false;
    fixture.document.emit('visibilitychange');
    await fixture.settle();
    assertSameBinding(fixture, before);
    assert.equal(fixture.state.trial.active, true);
    assert.equal(fixture.state.flight.active, true);
    assert.equal(fixture.state.speedStarts, starts, 'returning must not reapply speed');
    assert.equal(fixture.state.flightEnables, enables, 'returning must not reapply flight');
    assert.equal(fixture.state.speedStops, before.speedStops);
    assert.equal(fixture.state.flightDisables, before.flightDisables);
    assert.equal(fixture.root.querySelector('.panel').hidden, true);
    assert.equal(fixture.root.querySelector('.mini').hidden, false);
  });

  test(`${site}: returning from a background tab still recovers a genuinely changed world`, async () => {
    const fixture = await loadPanel(site);
    await activateBoth(fixture);
    const before = identity(fixture);
    fixture.document.hidden = true;
    fixture.document.emit('visibilitychange');
    await fixture.settle();
    fixture.state.map = site === 'shadopan' ? 870 : 571;
    await fixture.tick();
    assert.equal(fixture.state.discovers, before.discovers, 'background recovery remains deferred');
    fixture.document.hidden = false;
    fixture.document.emit('visibilitychange');
    await fixture.settle();
    assert.equal(fixture.state.discovers, before.discovers + 1);
    assert.equal(fixture.state.session.report.localPlayer.map, fixture.state.map);
    assert.equal(before.trial.active, false, 'real world changes still retire the old controller');
    assert.equal(before.flight.active, false);
    assert.notEqual(fixture.state.trial, before.trial);
    assert.notEqual(fixture.state.flight, before.flight);
    assert.equal(fixture.state.trial.active, false, 'new world does not automatically reapply speed');
    assert.equal(fixture.state.flight.active, false);
  });
}

test('backgrounding still cancels a pending read-only movement probe without discarding the session', async () => {
  const fixture = await loadPanel();
  fixture.button('Проверить движение').emit('click');
  await fixture.settle();
  const before = identity(fixture);
  fixture.document.hidden = true;
  fixture.document.emit('visibilitychange');
  await fixture.settle();
  assert.equal(fixture.state.probe.active, false);
  assert.equal(fixture.state.probeCancels, 1);
  assertSameBinding(fixture, before);
});

test('an unconfirmed stop-all flight restoration retains the controller and retry buttons', async () => {
  const fixture = await loadPanel();
  await activateBoth(fixture);
  const before = identity(fixture);
  fixture.state.blockFlightDisable = true;
  fixture.root.querySelector('.stop-all').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.trial.active, false);
  assert.equal(fixture.state.flight, before.flight);
  assert.equal(fixture.state.flight.active, true);
  assert.equal(fixture.root.querySelector('.stop-all').disabled, false);
  assert.equal(fixture.button('Выключить полёт').disabled, false);
  assert.equal(fixture.state.session.report, before.report);
  assert.equal(fixture.state.session.generation, before.generation);
  assert.equal(fixture.state.cancels, before.cancels);
  fixture.state.blockFlightDisable = false;
  fixture.root.querySelector('.stop-all').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.flight.active, false);
  assert.equal(fixture.state.discovers, before.discovers);
  assert.equal(fixture.state.connects, before.connects);
});

test('a thrown speed restoration leaves stop-all available for retry without losing the binding', async () => {
  const fixture = await loadPanel();
  await activateBoth(fixture);
  const before = identity(fixture);
  fixture.state.throwSpeedStop = true;
  fixture.root.querySelector('.stop-all').emit('click');
  await fixture.settle();
  assertSameBinding(fixture, before);
  assert.equal(fixture.state.trial.active, true);
  assert.equal(fixture.state.flight.active, true);
  assert.equal(fixture.root.querySelector('.stop-all').disabled, false);
  assert.match(fixture.root.getElementById('status').textContent, /Fixture speed restoration failed/);
  fixture.state.throwSpeedStop = false;
  fixture.root.querySelector('.stop-all').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.trial.active, false);
  assert.equal(fixture.state.flight.active, false);
});

test('hiding during a pending stop-all does not cancel restoration or enable concurrent actions', async () => {
  const fixture = await loadPanel();
  await activateBoth(fixture);
  fixture.state.deferSpeedStop = true;
  fixture.root.querySelector('.stop-all').emit('click');
  await fixture.settle();
  const before = identity(fixture);
  assert.equal(fixture.root.querySelector('.stop-all').disabled, true);
  fixture.root.querySelector('.close').emit('click');
  fixture.context.__addMeToAnticheatIfYouLoveHitler.show();
  await fixture.tick();
  assertSameBinding(fixture, before);
  assert.equal(fixture.state.trial.active, true);
  assert.equal(fixture.state.flight.active, true);
  assert.equal(fixture.button('Включить').disabled, true);
  assert.equal(fixture.button('Включить полёт').disabled, true);
  fixture.state.finishSpeedStop();
  await fixture.settle();
  assert.equal(fixture.state.trial.active, false);
  assert.equal(fixture.state.flight.active, false);
  assert.equal(fixture.state.session.report, before.report);
  assert.equal(fixture.state.session.generation, before.generation);
});

test('manual GUID binding survives hide/reopen and validates the established GUID', async () => {
  const fixture = await loadPanel('lasthavens', { automatic: false });
  const guid = fixture.root.querySelector('input[type="text"]');
  const originalGuid = '0x0000000000001234';
  guid.value = originalGuid;
  fixture.button('Подключиться').emit('click');
  fixture.button('Найти персонажа').emit('click');
  await fixture.settle();
  assert.equal(fixture.state.discovers, 1);
  await activateBoth(fixture);
  const before = identity(fixture);
  guid.value = '0x0000000000005678';
  fixture.root.querySelector('.close').emit('click');
  fixture.context.__addMeToAnticheatIfYouLoveHitler.show();
  await fixture.settle();
  assertSameBinding(fixture, before);
  assert.equal(fixture.state.diagnosticGuids.at(-1), originalGuid);
  assert.equal(fixture.state.trial.active, true);
  assert.equal(fixture.state.flight.active, true);
});

test('page exit still stops controllers and cancels the session even from a background tab', async () => {
  const fixture = await loadPanel();
  await activateBoth(fixture);
  const before = identity(fixture);
  fixture.document.hidden = true;
  fixture.document.emit('visibilitychange');
  await fixture.settle();
  assert.equal(before.trial.active, true);
  assert.equal(before.flight.active, true);
  await fixture.pagehide();
  assert.equal(before.trial.active, false);
  assert.equal(before.flight.active, false);
  assert.ok(fixture.state.cancels > before.cancels);
});
