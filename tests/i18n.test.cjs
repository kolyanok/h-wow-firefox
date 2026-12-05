'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname, '../i18n.js'), 'utf8');

function load(language = 'en-US', extra = {}) {
  const context = vm.createContext({ navigator: { language }, ...extra });
  vm.runInContext(source, context);
  return { api: context.HWoWI18n, context };
}

test('uses the browser language and exposes the saved language preference key', () => {
  assert.equal(load('ru-RU').api.language, 'ru');
  assert.equal(load('ru').api.defaultLanguage, 'ru');
  assert.equal(load('en-GB').api.language, 'en');
  assert.equal(load('de-DE').api.language, 'en');
  assert.equal(load().api.preferenceKey, 'hwowLanguage');
});

test('translates UI, nested errors and interpolated status without modifying unknown data', () => {
  const { api } = load();
  assert.equal(api.t('Включить полёт'), 'Enable flight');
  assert.equal(api.t('Свои точки'), 'Custom locations');
  assert.equal(api.t('Сохранить XYZ'), 'Save XYZ');
  assert.equal(api.t('Сохранить позицию'), 'Save position');
  assert.equal(api.t('Вернуть удалённую'), 'Undo deletion');
  assert.equal(api.t('Вернуть стандартные'), 'Restore built-ins');
  assert.equal(api.t('Сохранённый каталог точек повреждён или имеет неподдерживаемый формат.'),
    'The saved location catalog is damaged or has an unsupported format.');
  assert.equal(api.t('Метаданные игровых потоков пока недоступны. Дождись загрузки мира.'),
    'Game-thread metadata is not available yet. Wait for the world to load.');
  assert.equal(api.t('Метаданные игровых потоков клиента не подтверждены.'),
    "The client's game-thread metadata has not been confirmed.");
  assert.equal(api.t('Память TLS игрового потока не подтверждена.'),
    "The game thread's TLS memory has not been confirmed.");
  assert.equal(api.t('Свернуть панель'), 'Minimize panel');
  assert.equal(api.t('Развернуть панель'), 'Expand panel');
  assert.equal(api.t('Выключить всё'), 'Disable all');
  assert.equal(api.t('Скрытие панели не выключает функции.'), 'Hiding the panel keeps features running.');
  assert.equal(api.translate('  Подключиться\n'), '  Connect\n');
  assert.equal(api.t('Полёт не подтверждён: Память игры изменилась. Старый адрес не используется.'),
    'Flight unconfirmed: Game memory changed. The old address will not be used.');
  assert.equal(api.t('Автопроверка: Якорь таблицы движения R+16 не совпадает с известным профилем.'),
    'Automatic check: Movement table anchor R+16 does not match the known profile.');
  assert.equal(api.t('Поиск персонажа… 37%'), 'Finding character… 37%');
  assert.equal(api.t('Ускорение 2,00× включено. Кнопка «Выключить» возвращает обычную скорость.'),
    'Speed 2.00× enabled. Click Disable to restore normal speed.');
  assert.equal(api.t('Текущая карта: {name} (map {id}).', { name: 'Northrend', id: 571 }),
    'Current map: Northrend (map 571).');
  assert.equal(api.t('Карта {id}', { id: 870 }), 'Map 870');
  assert.equal(api.t('Карта {id}'), 'Map {id}');
  const unknown = 'My character: Йорик /dump UnitGUID("player") 0x112233445566aabb';
  assert.equal(api.t(unknown), unknown);
  api.setLanguage('ru');
  assert.equal(api.t('Включить полёт'), 'Включить полёт');
  assert.equal(api.t('Карта {id}', { id: 571 }), 'Карта 571');
});

test('repeated injection preserves language and existing API', () => {
  const { api, context } = load();
  api.setLanguage('ru');
  vm.runInContext(source, context);
  assert.equal(context.HWoWI18n, api);
  assert.equal(context.HWoWI18n.language, 'ru');
  assert.equal(Object.isFrozen(api), true);
  assert.throws(() => api.setLanguage('fr'), { name: 'RangeError' });
  assert.equal(api.language, 'ru');
});

test('language subscribers can unsubscribe and are notified only when language changes', () => {
  const { api } = load();
  const seen = [];
  const unsubscribe = api.subscribe(language => seen.push(language));
  api.setLanguage('ru');
  api.setLanguage('ru');
  api.setLanguage('en');
  unsubscribe();
  api.setLanguage('ru');
  assert.deepEqual(seen, ['ru', 'en']);
});

// These small DOM fixtures exercise the observer/source bookkeeping without a browser dependency.
class Text {
  constructor(data) { this.nodeType = 3; this.data = data; }
}
class Element {
  constructor(tagName, ...children) {
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.childNodes = children;
    this.attributes = new Map();
    this.value = '';
  }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  hasAttribute(name) { return this.attributes.has(name); }
}

function domFixture() {
  const observers = [];
  class MutationObserver {
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe(root, options) { this.root = root; this.options = options; this.connected = true; }
    disconnect() { this.connected = false; }
    flush() { if (this.connected) this.callback([]); }
  }
  const { api } = load('en-US', { MutationObserver });
  const label = new Text('Подключиться');
  const status = new Text('Поиск персонажа… 0%');
  const input = new Element('input');
  input.setAttribute('placeholder', 'Поиск локации');
  input.setAttribute('aria-label', 'Поиск точки телепорта');
  input.value = 'Включить полёт';
  const report = new Element('textarea', new Text('Включить полёт'));
  report.value = JSON.stringify({ message: 'Включить полёт', guid: '0x112233445566aabb' });
  report.setAttribute('aria-label', 'Отчёт H-WoW');
  const code = new Element('code', new Text('Включить полёт'));
  const userText = new Element('span', new Text('Подключиться'));
  userText.setAttribute('data-hwow-no-i18n', '');
  const root = { nodeType: 11, childNodes: [label, status, input, report, code, userText] };
  const binding = api.bind(root);
  return { api, binding, observers, root, label, status, input, report, code, userText };
}

test('bind translates UI attributes but leaves user values, report JSON and command text intact', () => {
  const { label, status, input, report, code, userText, observers } = domFixture();
  assert.equal(label.data, 'Connect');
  assert.equal(status.data, 'Finding character… 0%');
  assert.equal(input.getAttribute('placeholder'), 'Search locations');
  assert.equal(input.getAttribute('aria-label'), 'Search teleport locations');
  assert.equal(input.value, 'Включить полёт');
  assert.equal(report.getAttribute('aria-label'), 'H-WoW report');
  assert.equal(report.childNodes[0].data, 'Включить полёт');
  assert.equal(JSON.parse(report.value).message, 'Включить полёт');
  assert.equal(code.childNodes[0].data, 'Включить полёт');
  assert.equal(userText.childNodes[0].data, 'Подключиться');
  assert.equal(observers.length, 1);
  assert.equal(observers[0].options.characterData, true);
});

test('language changes restore original text and updates are translated without observer loops', () => {
  const { api, observers, label, status, input, root } = domFixture();
  api.setLanguage('ru');
  assert.equal(label.data, 'Подключиться');
  assert.equal(input.getAttribute('placeholder'), 'Поиск локации');
  status.data = 'Поиск персонажа… 61%';
  observers[0].flush();
  assert.equal(status.data, 'Поиск персонажа… 61%');
  api.setLanguage('en');
  assert.equal(status.data, 'Finding character… 61%');
  for (let index = 0; index < 3; index++) observers[0].flush();
  api.setLanguage('ru');
  assert.equal(status.data, 'Поиск персонажа… 61%');
  api.setLanguage('en');
  status.data = 'Персонаж найден. Доступные функции готовы.';
  input.setAttribute('placeholder', 'Например: 1.234567');
  const inserted = new Text('Включить полёт');
  root.childNodes.push(inserted);
  observers[0].flush();
  assert.equal(status.data, 'Character found. Available features are ready.');
  assert.equal(input.getAttribute('placeholder'), 'Example: 1.234567');
  assert.equal(inserted.data, 'Enable flight');
  api.setLanguage('ru');
  assert.equal(status.data, 'Персонаж найден. Доступные функции готовы.');
  assert.equal(input.getAttribute('placeholder'), 'Например: 1.234567');
  assert.equal(inserted.data, 'Включить полёт');
});

test('disconnect stops observing and prevents later language updates to the removed UI', () => {
  const { api, binding, observers, label } = domFixture();
  binding.disconnect();
  binding.disconnect();
  assert.equal(observers[0].connected, false);
  api.setLanguage('ru');
  assert.equal(label.data, 'Connect');
  label.data = 'Включить полёт';
  observers[0].flush();
  binding.refresh();
  assert.equal(label.data, 'Включить полёт');
});

test('Russian UI and memory error literals all have an English translation', () => {
  const { api } = load();
  const files = ['content.js', 'engine.js', 'local-player.js', 'player-context.js', 'compatibility.js', 'trial.js', 'flight.js',
    'teleport.js', 'movement-probe.js', 'profile-diagnostics.js', 'guid-input.js', 'custom-locations.js', 'custom-location-store.js'];
  const missing = new Set();
  for (const file of files) {
    const content = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
    for (const match of content.matchAll(/'((?:\\.|[^'\\\r\n])*)'|"((?:\\.|[^"\\\r\n])*)"/g)) {
      if (!/[А-Яа-яЁё]/.test(match[0])) continue;
      const value = vm.runInNewContext(match[0]);
      if (/[А-Яа-яЁё]/.test(api.t(value))) missing.add(file + ': ' + value);
    }
  }
  assert.deepEqual([...missing], []);
});
