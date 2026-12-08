'use strict';

// Creates a disposable, self-contained UI fixture for native browser interaction.
// Run: node tests/create-panel-fixture.cjs /tmp/hwow-panel-fixture.html
const fs = require('node:fs');
const path = require('node:path');
const installFixture = require('./fixtures/content-ui-setup.cjs');
const project = path.resolve(__dirname, '..');
const destination = path.resolve(process.argv[2] || path.join(project, '../panel-lifecycle-fixture.html'));
const scripts = ['i18n.js', 'locations.js', 'custom-locations.js', 'custom-location-store.js', 'panel-input.js', 'content.js'];
const script = text => '<script>\n' + text.replace(/<\/script/gi, '<\\/script') + '\n</script>';
const setup = `(${installFixture.toString()})('ru');
  globalThis.fixtureErrors = [];
  addEventListener('error', event => fixtureErrors.push(event.message));
  addEventListener('unhandledrejection', event => fixtureErrors.push(String(event.reason)));
  globalThis.AddMeToYourAnticheatIfYouLoveHitler = {
    current: () => ({ id:'shadopan', title:'ShadoPan fixture', profileId:'shadopan-mop-layout-v1' }),
    build: () => 'ff0e47602830'
  };`;
const controls = `
  for (const button of document.querySelectorAll('[data-map]')) button.onclick = () => { testFixture.map = Number(button.dataset.map); };
  document.getElementById('fixture-reopen').onclick = () => __addMeToAnticheatIfYouLoveHitler.show();
  document.getElementById('fixture-inject').onclick = () => __addMeToAnticheatIfYouLoveHitler.show();
  document.getElementById('fixture-ru').onclick = () => HWoWI18n.setLanguage('ru');
  document.getElementById('fixture-en').onclick = () => HWoWI18n.setLanguage('en');
  let lastPaste = 'none';
  addEventListener('paste', event => {
    const target = event.composedPath()[0];
    queueMicrotask(() => { lastPaste = (target.tagName || target.nodeName) + ' / ' + (event.clipboardData?.getData('text/plain').length || 0) + ' chars / prevented=' + event.defaultPrevented; });
  }, true);
  setInterval(() => {
    const root = testPanelRoot, state = testFixture;
    const panel = root.querySelector('.panel'), mini = root.querySelector('.mini');
    const host = document.getElementById('patch-me-if-you-are-a-nazi');
    const selects = root.querySelectorAll('select');
    document.getElementById('fixture-state').textContent = [
      'Panel hidden: ' + (host.style.getPropertyValue('display') === 'none'),
      'Panel minimized: ' + Boolean(panel.hidden),
      'Mini hidden: ' + Boolean(mini?.hidden),
      'Speed active: ' + Boolean(state.trial?.active),
      'Flight active: ' + Boolean(state.flight?.active),
      'Connections: ' + state.connects + ' / Discoveries: ' + state.discovers + ' / Session generation: ' + state.session?.generation,
      'Speed starts/stops: ' + state.speedStarts + '/' + state.speedStops + ' / Flight enables/disables: ' + state.flightEnables + '/' + state.flightDisables,
      'Current map: ' + state.session?.report?.localPlayer?.map + ' / Catalog map: ' + selects[1]?.value,
      'Language: ' + HWoWI18n.language + ' / Preference: ' + state.values.hwowLanguage,
      'Focus: ' + document.activeElement.tagName + (document.activeElement.id ? '#' + document.activeElement.id : ''),
      'Last paste: ' + lastPaste,
      'Errors: ' + (fixtureErrors.length ? fixtureErrors.join(' | ') : 'none')
    ].join('\\n');
  }, 200);`;
const html = `<!doctype html><html><head><meta charset="utf-8"><title>H-WoW panel lifecycle fixture</title>
<style>body{margin:0;background:#18212b;color:#eef4fa;font:16px/1.5 system-ui}main{max-width:720px;padding:24px}h1{font-size:25px;margin:0 0 10px}button,input{font:inherit;padding:7px;margin:4px}pre{font:14px/1.6 ui-monospace;white-space:pre-wrap;background:#101820;padding:15px;border-radius:10px}canvas{display:block;background:#263d38;border:2px solid #729f8c;width:620px;height:180px;margin:10px 0}label{display:block}</style>
</head><body><main><h1>H-WoW panel lifecycle fixture</h1><p>No game client is loaded. Memory and controllers are disposable test stubs.</p>
<div><button data-map="0">Map 0</button><button data-map="1">Map 1</button><button data-map="870">Map 870</button><button data-map="999999">Map 999999</button></div>
<div><button id="fixture-reopen">Reopen panel</button><button id="fixture-inject">Repeat extension click</button><button id="fixture-ru">RU</button><button id="fixture-en">EN</button></div>
<label>External paste target <input id="external-paste" placeholder="External field"></label><pre id="fixture-state">Initializing…</pre>
<canvas id="canvas" tabindex="0" aria-label="Fixture game canvas"></canvas></main>
${script(setup)}\n${scripts.map(name => script(fs.readFileSync(path.join(project, name), 'utf8'))).join('\n')}\n${script(controls)}
</body></html>`;
fs.writeFileSync(destination, html);
console.log(destination);
