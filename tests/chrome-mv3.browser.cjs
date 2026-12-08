/* Optional MV3 integration smoke test. Requires Puppeteer and Chrome/Chromium with
 * unpacked-extension support. Run: node tests/chrome-mv3.browser.cjs
 * HWOW_PUPPETEER may name a Puppeteer module path; CHROME_BINARY may name a browser.
 * HWOW_SMOKE_OUTPUT_DIR optionally retains fixture screenshots and a JSON report.
 *
 * All requests are intercepted. Both supported URLs serve synthetic game fixtures
 * with empty disposable WebAssembly.Memory; this never accesses a real game.
 * A unique temporary extension copy/profile is removed even after failure.
 *
 * Only the temporary test manifest gains supported-origin host permissions, because
 * CDP calling patchMeIfYouAreANazi does not provide a user toolbar click's activeTab grant.
 * This verifies real worker/world/storage behavior, not toolbar permission granting.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const puppeteer = require(process.env.HWOW_PUPPETEER || 'puppeteer');
const root = path.resolve(__dirname, '..');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'hwow-mv3-smoke-'));
const extensionDirectory = path.join(temporary, 'extension');
let browser;
(async () => {
  fs.mkdirSync(extensionDirectory);
  for (const name of fs.readdirSync(root)) {
    if (name.endsWith('.js')) fs.copyFileSync(path.join(root, name), path.join(extensionDirectory, name));
  }
  fs.cpSync(path.join(root, 'icons'), path.join(extensionDirectory, 'icons'), { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.chrome.json')));
  // CDP does not synthesize the user toolbar click that grants activeTab. Fixture-only origin grant.
  manifest.host_permissions = ['https://play.shadopan.com/*', 'https://lasthavens.com/*'];
  fs.writeFileSync(path.join(extensionDirectory, 'manifest.json'), JSON.stringify(manifest));
  browser = await puppeteer.launch({
    ...(process.env.CHROME_BINARY ? { executablePath: process.env.CHROME_BINARY } : {}),
    headless: true,
    userDataDir: path.join(temporary, 'profile'),
    ignoreDefaultArgs: ['--disable-extensions'],
    args: ['--disable-extensions-except=' + extensionDirectory, '--load-extension=' + extensionDirectory],
    timeout: 20000
  });
  const workerTarget = await browser.waitForTarget(target => target.type() === 'service_worker' &&
    target.url().startsWith('chrome-extension://'), { timeout: 15000 });
  const worker = await workerTarget.worker();
  assert.equal(await worker.evaluate(() => typeof patchMeIfYouAreANazi), 'function');
  const results = [];
  for (const [url, memoryName, guidKey] of [
    ['https://play.shadopan.com/', 'nfMemory', 'lastVerifiedPlayerGuid.shadopan'],
    ['https://lasthavens.com/play', 'wasmMemory', 'lastVerifiedPlayerGuid']
  ]) {
    const errors = [];
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewport({ width: 1050, height: 1000 });
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (request.isNavigationRequest()) {
        void request.respond({ status: 200, contentType: 'text/html', body:
          '<!doctype html><html><head><title>H-WoW synthetic game fixture</title></head><body><canvas id="canvas" tabindex="0"></canvas></body></html>' });
      } else void request.respond({ status: 204, body: '' });
    });
    await page.evaluateOnNewDocument(name => {
      Object.defineProperty(globalThis, name, { value: new WebAssembly.Memory({ initial: 1 }) });
      const attachShadow = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function(options) {
        const shadow = attachShadow.call(this, options);
        if (this.id === 'patch-me-if-you-are-a-nazi') globalThis.__fixturePanelRoot = shadow;
        return shadow;
      };
    }, memoryName);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const tabId = await worker.evaluate(async value => (await chrome.tabs.query({})).find(tab => tab.url === value)?.id, url);
    assert.ok(Number.isInteger(tabId), 'fixture tab ID');
    await worker.evaluate(async (id, value) => patchMeIfYouAreANazi({ id, url: value }), tabId, url);
    await page.waitForFunction(() => Boolean(globalThis.__fixturePanelRoot), { timeout: 10000 });
    const main = await page.evaluate(async ({ name, key }) => {
      await BlockMeIfYouAreANazi.storage.local.set({ hwowLanguage: 'en', [key]: '0x1122334455667788' });
      const preferences = await BlockMeIfYouAreANazi.storage.local.get(['hwowLanguage', key]);
      let rejected = false;
      try { await BlockMeIfYouAreANazi.storage.local.get('secret'); } catch (_) { rejected = true; }
      HWoWI18n.setLanguage('en');
      const session = new PatchMeIfYouAreANazi.Session();
      const report = session.connect();
      const root = globalThis.__fixturePanelRoot;
      const button = root.querySelector('button.primary');
      const rect = button.getBoundingClientRect();
      return { browserName: BlockMeIfYouAreANazi.browserName, mainWorld: BlockMeIfYouAreANazi.mainWorld,
        preferences, rejected, bytes: report.bytes, mode: report.mode,
        header: root.querySelector('h1').textContent,
        isolatedAPIsAbsent: !globalThis.chrome?.storage && !globalThis.chrome?.runtime?.id,
        memoryUnchanged: new Uint8Array(globalThis[name].buffer).every(value => value === 0),
        connectPoint: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } };
    }, { name: memoryName, key: guidKey });
    assert.equal(main.browserName, 'Chrome');
    assert.equal(main.mainWorld, true);
    assert.equal(main.header, 'H-WoW · Chrome');
    assert.equal(main.bytes, 65536);
    assert.equal(main.mode, 'read_only');
    assert.equal(main.preferences.hwowLanguage, 'en');
    assert.equal(main.preferences[guidKey], '0x1122334455667788');
    assert.equal(main.rejected, true);
    assert.equal(main.isolatedAPIsAbsent, true);
    assert.equal(main.memoryUnchanged, true);
    await page.mouse.click(main.connectPoint.x, main.connectPoint.y);
    await page.waitForFunction(() => /connected/i.test(globalThis.__fixturePanelRoot.querySelector('#status').textContent), { timeout: 5000 });
    const ui = await page.evaluate(name => ({
      status: globalThis.__fixturePanelRoot.querySelector('#status').textContent,
      memoryUnchanged: new Uint8Array(globalThis[name].buffer).every(value => value === 0)
    }), memoryName);
    assert.equal(ui.memoryUnchanged, true);
    const persisted = await worker.evaluate(async key => chrome.storage.local.get(['hwowLanguage', key]), guidKey);
    assert.equal(persisted.hwowLanguage, 'en');
    assert.equal(persisted[guidKey], '0x1122334455667788');
    assert.deepEqual(errors, []);
    if (process.env.HWOW_SMOKE_OUTPUT_DIR) {
      fs.mkdirSync(process.env.HWOW_SMOKE_OUTPUT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(process.env.HWOW_SMOKE_OUTPUT_DIR,
        'hwow-chrome-mv3-' + (memoryName === 'nfMemory' ? 'shadopan' : 'lasthavens') + '.png') });
    }
    results.push({ url, ...main, ui, pageErrors: errors });
    await page.close();
  }
  const output = { browserVersion: await browser.version(), fixtureOnlyHostGrant: manifest.host_permissions,
    productHasHostPermissions: Object.hasOwn(JSON.parse(fs.readFileSync(path.join(root, 'manifest.chrome.json'))), 'host_permissions'), results };
  if (process.env.HWOW_SMOKE_OUTPUT_DIR)
    fs.writeFileSync(path.join(process.env.HWOW_SMOKE_OUTPUT_DIR, 'hwow-chrome-mv3-result.json'), JSON.stringify(output, null, 2));
  console.log(JSON.stringify(output, null, 2));
})().catch(error => { console.error(error.stack); process.exitCode = 1; }).finally(async () => {
  try { if (browser) await browser.close(); }
  finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});
