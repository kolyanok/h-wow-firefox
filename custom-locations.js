/* Persistent user destinations and reversible built-in removal; never touches game memory. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current()) return;
  if (globalThis.HWoWCustomLocations) return;
  const catalog = globalThis.HWoWLocations ||
    (typeof module !== 'undefined' && module.exports ? require('./locations.js') : null);
  if (!catalog) throw new Error('Модуль каталога точек не загружен.');

  const limits = Object.freeze({ maxPoints: 200, maxNameLength: 80, maxMapId: 65535,
    maxBytes: 64 * 1024, maxX: 50000, maxY: 50000, maxZ: 20000 });
  const builtinIDs = new Set(catalog.locations.map(point => point.id));
  const customID = /^custom-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const empty = Object.freeze({ schemaVersion: 1, points: Object.freeze([]), hiddenBuiltins: Object.freeze([]) });

  function invalid() { throw new Error('Сохранённый каталог точек повреждён или имеет неподдерживаемый формат.'); }
  function plain(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
    const prototype = Object.getPrototypeOf(value);
    // Accept ordinary objects from another realm and explicit null-prototype records.
    if (prototype !== null) {
      const constructor = Object.getOwnPropertyDescriptor(prototype, 'constructor');
      const name = constructor && Object.hasOwn(constructor, 'value') &&
        typeof constructor.value === 'function' && Object.getOwnPropertyDescriptor(constructor.value, 'name');
      if (Object.getPrototypeOf(prototype) !== null || !name || name.value !== 'Object') invalid();
    }
    return value;
  }
  function fields(value, names) {
    plain(value);
    const keys = Reflect.ownKeys(value);
    if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid();
    const result = {};
    for (const name of names) {
      const descriptor = Object.getOwnPropertyDescriptor(value, name);
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid();
      result[name] = descriptor.value;
    }
    return result;
  }
  function array(value, maximum) {
    if (!Array.isArray(value)) invalid();
    const count = Object.getOwnPropertyDescriptor(value, 'length')?.value;
    if (!Number.isSafeInteger(count) || count < 0 || count > maximum || Reflect.ownKeys(value).length !== count + 1) invalid();
    const result = [];
    for (let index = 0; index < count; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid();
      result.push(descriptor.value);
    }
    return result;
  }
  function point(value) {
    const input = fields(value, ['id', 'name', 'map', 'x', 'y', 'z']);
    if (typeof input.id !== 'string' || !customID.test(input.id)) invalid();
    if (typeof input.name !== 'string') invalid();
    const name = input.name.trim();
    if (!name || name.length > limits.maxNameLength || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(input.name))
      throw new Error('Название точки должно содержать от 1 до 80 символов без переносов строк.');
    if (!Number.isSafeInteger(input.map) || input.map < 0 || input.map > limits.maxMapId)
      throw new Error('Для сохранения точки нужна текущая карта персонажа.');
    if (![input.x, input.y, input.z].every(Number.isFinite) || Math.abs(input.x) > limits.maxX ||
        Math.abs(input.y) > limits.maxY || Math.abs(input.z) > limits.maxZ)
      throw new Error('Нужны конечные числа: |X| и |Y| не больше 50000, |Z| не больше 20000.');
    return Object.freeze({ id: input.id.toLowerCase(), name, map: input.map, x: input.x, y: input.y, z: input.z });
  }
  function utf8Length(text) {
    let bytes = 0;
    for (let index = 0; index < text.length; index++) {
      const code = text.charCodeAt(index);
      if (code < 0x80) bytes++;
      else if (code < 0x800) bytes += 2;
      else if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length &&
          text.charCodeAt(index + 1) >= 0xdc00 && text.charCodeAt(index + 1) <= 0xdfff) {
        bytes += 4; index++;
      } else bytes += 3;
    }
    return bytes;
  }
  function validateState(value) {
    const input = fields(value, ['schemaVersion', 'points', 'hiddenBuiltins']);
    if (input.schemaVersion !== 1) invalid();
    const points = array(input.points, limits.maxPoints).map(point);
    if (new Set(points.map(item => item.id)).size !== points.length) invalid();
    const hiddenBuiltins = array(input.hiddenBuiltins, builtinIDs.size);
    if (!hiddenBuiltins.every(id => typeof id === 'string' && builtinIDs.has(id)) ||
        new Set(hiddenBuiltins).size !== hiddenBuiltins.length) invalid();
    const state = { schemaVersion: 1, points: Object.freeze(points), hiddenBuiltins: Object.freeze(hiddenBuiltins) };
    if (utf8Length(JSON.stringify(state)) > limits.maxBytes)
      throw new Error('Каталог своих точек превышает допустимый размер.');
    return Object.freeze(state);
  }
  function createPoint(input, id) {
    const values = fields(input, ['name', 'map', 'x', 'y', 'z']);
    if (id === undefined) {
      if (typeof globalThis.crypto?.randomUUID !== 'function')
        throw new Error('Не удалось создать идентификатор точки.');
      id = 'custom-' + globalThis.crypto.randomUUID();
    }
    return point({ id, ...values });
  }
  function add(state, value) {
    const current = validateState(state), destination = point(value);
    if (current.points.length >= limits.maxPoints) throw new Error('Можно сохранить не больше 200 своих точек.');
    if (current.points.some(item => item.id === destination.id)) throw new Error('Точка с таким идентификатором уже существует.');
    return validateState({ schemaVersion: 1, points: [...current.points, destination], hiddenBuiltins: current.hiddenBuiltins });
  }
  function remove(state, id) {
    const current = validateState(state);
    if (typeof id !== 'string') invalid();
    if (current.points.some(item => item.id === id))
      return validateState({ schemaVersion: 1, points: current.points.filter(item => item.id !== id), hiddenBuiltins: current.hiddenBuiltins });
    if (!builtinIDs.has(id)) throw new Error('Точка не найдена.');
    if (current.hiddenBuiltins.includes(id)) return current;
    return validateState({ schemaVersion: 1, points: current.points, hiddenBuiltins: [...current.hiddenBuiltins, id] });
  }
  function restore(state, value) {
    const current = validateState(state);
    if (typeof value === 'string') {
      if (!builtinIDs.has(value)) throw new Error('Точка не найдена.');
      return validateState({ schemaVersion: 1, points: current.points, hiddenBuiltins: current.hiddenBuiltins.filter(id => id !== value) });
    }
    const destination = point(value);
    const existing = current.points.find(item => item.id === destination.id);
    if (existing) {
      if (JSON.stringify(existing) === JSON.stringify(destination)) return current;
      throw new Error('Точка с таким идентификатором уже существует.');
    }
    return add(current, destination);
  }
  function restoreBuiltins(state) {
    const current = validateState(state);
    return validateState({ schemaVersion: 1, points: current.points, hiddenBuiltins: [] });
  }
  function filter(state, profileId, map, query = '') {
    const current = validateState(state);
    if (!catalog.forClient(profileId).length || typeof query !== 'string' ||
        (typeof map !== 'number' && typeof map !== 'string') ||
        (typeof map === 'string' && !/^\d+$/.test(map.trim()))) return Object.freeze([]);
    const mapID = Number(map);
    if (!Number.isSafeInteger(mapID) || mapID < 0 || mapID > limits.maxMapId) return Object.freeze([]);
    const metadata = catalog.maps.find(item => item.mapID === mapID);
    const mapName = metadata?.name || `Карта ${mapID}`;
    const mapNameEn = metadata?.nameEn || `Map ${mapID}`;
    const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const custom = current.points.filter(item => item.map === mapID && terms.every(term =>
      [item.name, mapName, mapNameEn, 'Мои точки', 'My locations'].join(' ').toLocaleLowerCase().includes(term)))
      .map(item => Object.freeze({ ...item, custom: true, nameEn: item.name, mapName, mapNameEn,
        category: 'Мои точки', categoryEn: 'My locations', note: 'Своя точка.', noteEn: 'Custom location.', aliases: Object.freeze([]) }));
    const hidden = new Set(current.hiddenBuiltins);
    return Object.freeze([...custom, ...catalog.filter(profileId, mapID, query).filter(item => !hidden.has(item.id))]);
  }

  const api = Object.freeze({ empty, limits, validateState, normalize: validateState, createPoint, add, remove, restore, restoreBuiltins, filter });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWCustomLocations', { value: api });
})();
