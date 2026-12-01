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
  await page.evaluateOnNewDocument(language => {
    Object.defineProperty(navigator, 'language', { get: () => 'ru-RU' });
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (options) {
      const root = attach.call(this, options);
      if (this.id === 'hwow-firefox-panel') globalThis.testPanelRoot = root;
      return root;
    };
    const values = { hwowLanguage: language };
    const state = globalThis.testFixture = { map: 0, discovers: 0, values };
    globalThis.HWoWPlatform = { browserName: 'Chrome', mainWorld: true, storage: { local: {
      async get(keys) {
        return Object.fromEntries((Array.isArray(keys) ? keys : [keys])
          .filter(key => Object.hasOwn(values, key)).map(key => [key, values[key]]));
      },
      async set(input) { Object.assign(values, input); },
      async remove(key) { delete values[key]; }
    } } };
    globalThis.HWoWLocalPlayer = { supports: () => true };
    globalThis.HWoWMemory = { Session: class {
      constructor() { this.generation = 0; state.session = this; }
      cancel() { this.generation++; }
      connect() {
        this.cancel(); this.memory = {}; this.report = { complete: false };
        return this.report;
      }
      view() {
        if (!this.memory) throw new Error('Fixture is disconnected');
        if (this.report?.localPlayer && this.report.localPlayer.map !== state.map)
          throw new Error('Fixture map changed');
        return this.memory;
      }
      discoverPlayer() {
        state.discovers++;
        this.report = { complete: true, guidProvided: true, truncated: false,
          guid: '0x0000000000001234', localPlayer: { map: state.map },
          speedCandidateCount: 1, speedCandidates: [], descriptorCandidates: [] };
        return this.report;
      }
    } };
    globalThis.HWoWProfileDiagnostics = { capture: session => { session.view(); return {}; } };
    globalThis.HWoWCompatibility = { inspect: () => ({ compatible: true }) };
    globalThis.HWoWTrial = { prepare() {
      let complete, notify = () => {};
      return { active: false,
        start({ onStatus }) {
          this.active = true; notify = onStatus;
          notify({ stage: 'active' });
          return new Promise(resolve => { complete = resolve; });
        },
        stop() {
          this.active = false;
          const result = { stage: 'restored' };
          notify(result); complete?.(result); return result;
        }
      };
    } };
    globalThis.HWoWFlight = { prepare: () => ({ active: false,
      enable({ onStatus }) {
        this.active = true;
        const result = { stage: 'active', message: 'Полёт включён.' };
        onStatus(result); return result;
      },
      disable() { this.active = false; return { stage: 'disabled', message: 'Исходные флаги полёта восстановлены.' }; }
    }) };
    globalThis.HWoWTeleport = { prepare() {
      let position = { x: 1, y: 2, z: 3 };
      return { readPosition: () => ({ ...position }),
        diagnosePosition: () => ({ current: { ...position }, cached: { ...position }, separation: 0 }),
        moveTo(target) {
          const before = position; position = { ...target };
          return { stage: 'moved', before, after: { ...position } };
        }
      };
    } };
    globalThis.HWoWMotionProbe = {};
    globalThis.HWoWGuidInput = { normalize: value => value };
  }, savedLanguage);
  await page.goto(url);
  for (const name of ['sites.js', 'i18n.js', 'locations.js', 'panel-input.js', 'content.js'])
    await page.addScriptTag({ path: source(name) });
  await page.waitForFunction(() => testPanelRoot && testFixture.session?.report?.complete &&
    HWoWI18n.language === testFixture.values.hwowLanguage);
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
    console.log('Content UI browser checks passed — maps, client families, RU/EN, preference and clipboard focus.');
  } finally {
    await browser?.close();
    await fs.rm(profile, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
