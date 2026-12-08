'use strict';

// Optional browser integration check. Run with Node after installing Puppeteer.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const os = require('node:os');
const puppeteer = require('puppeteer');
const source = name => path.resolve(__dirname, '..', name);

async function fixture(browser, url, savedLanguage = 'ru') {
  const context = await browser.createBrowserContext();
  const origin = new URL(url).origin;
  await context.overridePermissions(origin, ['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewport({ width: 1280, height: 1000 });
  await page.setRequestInterception(true);
  page.on('request', request => request.respond({ status: 200, contentType: 'text/html', body:
    '<!doctype html><html><head><meta name="nf-build" content="ff0e47602830"></head>' +
    '<body><canvas id="canvas" tabindex="0" style="width:700px;height:700px"></canvas></body></html>' }));
  await page.evaluateOnNewDocument(require('./fixtures/content-ui-setup.cjs'), savedLanguage);
  await page.goto(url);
  for (const name of ['sites.js', 'i18n.js', 'locations.js', 'custom-locations.js', 'custom-location-store.js', 'panel-input.js', 'content.js'])
    await page.addScriptTag({ path: source(name) });
  await page.waitForFunction(() => testPanelRoot && testFixture.session?.report?.complete &&
    HWoWI18n.language === testFixture.values.hwowLanguage &&
    !testPanelRoot.querySelector('.custom-name').disabled);
  return { page, context, errors };
}

async function ui(page) {
  return page.evaluate(() => {
    const root = testPanelRoot;
    const selects = root.querySelectorAll('select');
    const map = selects[1];
    const locations = selects[2];
    return { language: selects[0].value, map: map.value, mapText: map.textContent,
      mapDisabled: map.disabled, ids: [...locations.options].map(option => option.value),
      names: [...locations.options].map(option => option.textContent),
      headings: [...root.querySelectorAll('h2')].map(node => node.textContent),
      searchPlaceholder: root.querySelector('input[type="search"]').placeholder,
      preference: testFixture.values.hwowLanguage,
      focusedCanvas: document.activeElement?.id === 'canvas',
      status: root.getElementById('status').textContent,
      text: root.textContent };
  });
}

async function changeMap(page, map) {
  await page.evaluate(value => { testFixture.map = value; }, map);
  await page.waitForFunction(value => {
    const select = testPanelRoot.querySelectorAll('select')[1];
    return select?.value === String(value) && testFixture.session.report?.localPlayer?.map === value;
  }, {}, map);
}

async function selectLanguage(page, language) {
  const select = await page.evaluateHandle(() => testPanelRoot.querySelector('select.language'));
  await select.focus();
  await page.keyboard.press(language === 'en' ? 'End' : 'Home');
  await page.keyboard.press('Enter');
  await select.dispose();
  await page.waitForFunction(value => HWoWI18n.language === value &&
    testFixture.values.hwowLanguage === value, {}, language);
}

async function clickPanel(page, selector) {
  const control = await page.evaluateHandle(value => testPanelRoot.querySelector(value), selector);
  await control.click();
  await control.dispose();
}

async function clickText(page, text) {
  const control = await page.evaluateHandle(value => [...testPanelRoot.querySelectorAll('button')]
    .find(button => button.textContent === value), text);
  await control.click();
  await control.dispose();
}

async function lifecycle(page) {
  return page.evaluate(() => ({
    connects: testFixture.connects, discovers: testFixture.discovers,
    generation: testFixture.session.generation, cancels: testFixture.cancels,
    speed: testFixture.trial.active, flight: testFixture.flight.active,
    speedStops: testFixture.speedStops, flightDisables: testFixture.flightDisables,
    hidden: document.getElementById('patch-me-if-you-are-a-nazi').style.getPropertyValue('display') === 'none',
    minimized: testPanelRoot.querySelector('.panel').hidden,
    miniHidden: testPanelRoot.querySelector('.mini').hidden,
    panelWidth: testPanelRoot.querySelector('.panel').getBoundingClientRect().width,
    map: testFixture.session.report.localPlayer.map
  }));
}

async function checkPresentationLifecycle(page) {
  const connected = await lifecycle(page);
  assert.ok(connected.panelWidth <= 320, 'expanded panel should fit the compact desktop width');
  await clickText(page, 'Включить');
  await clickText(page, 'Включить полёт');
  const active = await lifecycle(page);
  assert.equal(active.speed, true);
  assert.equal(active.flight, true);
  await clickPanel(page, '.minimize');
  let current = await lifecycle(page);
  assert.equal(current.minimized, true);
  assert.equal(current.miniHidden, false);
  assert.equal(current.speed, true);
  assert.equal(current.flight, true);
  assert.equal(current.discovers, active.discovers);
  assert.equal(current.generation, active.generation);
  assert.equal(current.speedStops, active.speedStops);
  assert.equal(current.flightDisables, active.flightDisables);
  await clickPanel(page, '.mini');
  current = await lifecycle(page);
  assert.equal(current.minimized, false);
  assert.equal(current.miniHidden, true);
  assert.equal(current.discovers, active.discovers);
  await clickPanel(page, '.close');
  current = await lifecycle(page);
  assert.equal(current.hidden, true);
  assert.equal(current.speed, true);
  assert.equal(current.flight, true);
  await page.evaluate(() => __addMeToAnticheatIfYouLoveHitler.show());
  current = await lifecycle(page);
  assert.equal(current.hidden, false);
  assert.equal(current.speed, true);
  assert.equal(current.flight, true);
  assert.equal(current.discovers, active.discovers);
  assert.equal(current.generation, active.generation);
  await page.addScriptTag({ path: source('content.js') });
  current = await lifecycle(page);
  assert.equal(current.discovers, active.discovers, 'repeat extension clicks do not reconnect');
  assert.equal(current.speed, true);
  assert.equal(current.flight, true);
  await clickPanel(page, '.stop-all');
  await page.waitForFunction(() => !testFixture.trial.active && !testFixture.flight.active);
  current = await lifecycle(page);
  assert.equal(current.connects, active.connects);
  assert.equal(current.discovers, active.discovers);
  assert.equal(current.generation, active.generation);
  await clickPanel(page, '.close');
  await changeMap(page, 0);
  current = await lifecycle(page);
  assert.equal(current.hidden, true, 'hidden recovery must not reveal the panel');
  assert.equal(current.map, 0);
  assert.equal(current.discovers, active.discovers + 1);
  await page.evaluate(() => __addMeToAnticheatIfYouLoveHitler.show());
  current = await lifecycle(page);
  assert.equal(current.discovers, active.discovers + 1, 'hidden recovery is retained when reopening');
}

async function main() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'hwow-browser-ui-'));
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true, userDataDir: profile,
      args: ['--disable-crash-reporter', '--disable-breakpad', '--no-sandbox'] });
    const mop = await fixture(browser, 'https://play.shadopan.com/');
    const page = mop.page;
    let state = await ui(page);
    assert.equal(state.map, '0');
    assert.equal(state.mapDisabled, true);
    assert.ok(state.ids.includes('stormwind'));
    assert.ok(state.headings.includes('Ускорение'));

    await changeMap(page, 1);
    state = await ui(page);
    assert.ok(state.ids.length > 0);
    assert.ok(!state.ids.includes('orgrimmar'), 'MoP must exclude the WotLK city preset');
    assert.ok(!state.ids.includes('auberdine'), 'MoP must exclude the destroyed WotLK town');
    assert.ok(state.ids.includes('orgrimmar-borean-zeppelin'));

    await changeMap(page, 870);
    state = await ui(page);
    assert.ok(state.ids.includes('shrine-seven-stars'));
    assert.ok(state.ids.includes('shrine-two-moons'));
    assert.ok(state.mapText.includes('Пандария'));

    await selectLanguage(page, 'en');
    state = await ui(page);
    assert.equal(state.preference, 'en');
    assert.ok(state.headings.includes('Speed'));
    assert.ok(state.headings.includes('Flight'));
    assert.ok(state.mapText.includes('Pandaria'));
    assert.ok(state.names.includes('Shrine of Seven Stars'));
    assert.equal(state.searchPlaceholder, 'Search locations');
    await selectLanguage(page, 'ru');
    state = await ui(page);
    assert.equal(state.preference, 'ru');
    assert.ok(state.headings.includes('Ускорение'));
    assert.ok(state.names.includes('Святилище Семи Звёзд'));

    await changeMap(page, 999999);
    state = await ui(page);
    assert.deepEqual(state.ids, []);
    assert.ok(state.mapText.includes('999999'));
    assert.ok(state.text.includes('Нет точек для текущей карты.'));

    const summary = await page.evaluateHandle(() => [...testPanelRoot.querySelectorAll('summary')]
      .find(node => node.textContent === 'Телепорт по XYZ'));
    await summary.click();
    await summary.dispose();
    const details = await page.evaluate(() => {
      const search = testPanelRoot.querySelector('input[type="search"]');
      return { open: search.closest('details').open, focused: document.activeElement.id };
    });
    assert.equal(details.open, true, 'pointer summary clicks retain the native details toggle');
    assert.equal(details.focused, 'canvas');

    // A real pointer click must hand focus back even when it starts in a panel field.
    await page.evaluate(() => {
      testPanelRoot.querySelector('input[type="search"]').focus();
    });
    const preset = await page.evaluateHandle(() => [...testPanelRoot.querySelectorAll('.presets button')]
      .find(button => button.textContent === '5×'));
    await preset.click();
    await preset.dispose();
    assert.equal((await ui(page)).focusedCanvas, true);

    // Clipboard commands execute entirely in this fixture, with no game code loaded.
    await page.evaluate(async () => {
      const field = testPanelRoot.querySelector('input[type="search"]');
      await navigator.clipboard.writeText('fixture paste');
      field.focus();
      field.select();
    });
    const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
    await page.keyboard.down(modifier);
    await page.keyboard.press('v');
    await page.keyboard.up(modifier);
    await page.waitForFunction(() => testPanelRoot.querySelector('input[type="search"]').value === 'fixture paste');
    const pasted = await page.evaluate(() => {
      const field = testPanelRoot.querySelector('input[type="search"]');
      return { value: field.value, focused: testPanelRoot.activeElement === field };
    });
    assert.equal(pasted.value, 'fixture paste');
    assert.equal(pasted.focused, true);
    await checkPresentationLifecycle(page);
    assert.deepEqual(mop.errors, []);
    await mop.context.close();

    const last = await fixture(browser, 'https://lasthavens.com/play', 'en');
    await changeMap(last.page, 1);
    state = await ui(last.page);
    assert.equal(state.language, 'en', 'saved preference overrides the browser locale');
    assert.ok(state.ids.includes('orgrimmar'));
    assert.ok(state.ids.includes('auberdine'));
    assert.ok(!state.ids.includes('orgrimmar-borean-zeppelin'), 'WotLK must exclude the MoP dock');
    await changeMap(last.page, 870);
    assert.deepEqual((await ui(last.page)).ids, []);
    assert.deepEqual(last.errors, []);
    await last.context.close();
    console.log('Content UI browser checks passed — maps, families, RU/EN, clipboard, compact panel and persistent hide/restore.');
  } finally {
    await browser?.close();
    await fs.rm(profile, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
