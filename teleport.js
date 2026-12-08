/* Explicit current-map XYZ operations. Preparation and position reads never write. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !(globalThis.AddMeToYourAnticheatIfYouLoveHitler ? AddMeToYourAnticheatIfYouLoveHitler.current() :
      location.origin === 'https://lasthavens.com' && location.pathname === '/play')) return;
  if (globalThis.HWoWTeleport) return;


  function profiles() {
    if (globalThis.HWoWProfiles) return globalThis.HWoWProfiles;
    if (typeof module !== 'undefined' && module.exports) return require('./profiles.js');
    throw new Error('Модуль профилей клиента не загружен.');
  }

  function compatibility() {
    if (globalThis.HWoWCompatibility) return globalThis.HWoWCompatibility;
    if (typeof module !== 'undefined' && module.exports) return require('./compatibility.js');
    throw new Error('Модуль проверки совместимости не загружен.');
  }
  const operations = new WeakSet();
  const arrayLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
  const sharedLength = typeof SharedArrayBuffer === 'undefined' ? null :
    Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength').get;

  function parseAddress(text) {
    if (typeof text !== 'string' || !/^0x[0-9a-f]{1,8}$/i.test(text))
      throw new Error('Некорректный адрес в отчёте. Повтори поиск.');
    const value = Number.parseInt(text.slice(2), 16);
    if (value % 4) throw new Error('Адрес в отчёте не выровнен.');
    return value;
  }

  function guidParts(text) {
    if (typeof text !== 'string' || !/^0x[0-9a-f]{16}$/i.test(text.trim()))
      throw new Error('Нужен GUID из 16 шестнадцатеричных цифр.');
    const value = BigInt(text.trim());
    if (!value) throw new Error('Нулевой GUID не подходит.');
    return { low: Number(value & 0xffffffffn), high: Number(value >> 32n) };
  }

  function positionValues(input) {
    if (!input || typeof input !== 'object') throw new Error('Нужны координаты X, Y и Z.');
    const { x, y, z } = input;
    if (![x, y, z].every(Number.isFinite) || Math.abs(x) > 50000 ||
        Math.abs(y) > 50000 || Math.abs(z) > 20000)
      throw new Error('Нужны конечные числа: |X| и |Y| не больше 50000, |Z| не больше 20000.');
    return { x, y, z };
  }

  function toBits(value) {
    const view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, value, true);
    return view.getUint32(0, true);
  }

  function fromBits(value) {
    const view = new DataView(new ArrayBuffer(4));
    view.setUint32(0, value, true);
    return view.getFloat32(0, true);
  }

  function isShared(buffer) {
    try { arrayLength.call(buffer); return false; } catch (_) { /* Check shared brand. */ }
    if (sharedLength) {
      try { sharedLength.call(buffer); return true; } catch (_) { /* Fail closed. */ }
    }
    throw new Error('Тип буфера не подтверждён.');
  }

  function prepare(session, guidText, build) {
    const layout = profiles().forSession(session);
    if (!profiles().isBuild(layout.id, build))
      throw new Error('Не удалось определить корректный идентификатор сборки.');
    if (!session || typeof session.view !== 'function' || !session.memory ||
        !session.report?.complete || !session.report.guidProvided || session.report.truncated)
      throw new Error('Сначала выполни полный поиск с GUID персонажа.');
    if (new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] !== 4)
      throw new Error('Порядок байтов этой платформы не поддержан.');
    compatibility().check(session, guidText, build, { feature: 'teleport', allowActiveSpeed: true });
    const marker = guidParts(guidText);
    const memory = session.memory;
    const generation = session.generation;
    const report = session.report;
    const descriptors = new Set((report.descriptorCandidates || [])
      .filter(item => item.type === 25 && item.entry === 0 &&
        Number.isFinite(item.scale) && item.scale >= 0.1 && item.scale <= 10)
      .map(item => parseAddress(item.address)));
    const candidates = [];
    for (const row of report.speedCandidates || []) {
      const address = parseAddress(row.address);
      const links = row.descriptorLinks || [];
      const first = links.filter(link => link.distanceToSpeed === layout.descriptorPointers[0]);
      const second = links.filter(link => link.distanceToSpeed === layout.descriptorPointers[1]);
      if (first.length !== 1 || second.length !== 1) continue;
      const descriptor = parseAddress(first[0].descriptorAddress);
      if (descriptor !== parseAddress(second[0].descriptorAddress) || !descriptors.has(descriptor) ||
          parseAddress(first[0].pointerAddress) !== address + layout.descriptorPointers[0] ||
          parseAddress(second[0].pointerAddress) !== address + layout.descriptorPointers[1]) continue;
      candidates.push({ address, descriptor });
    }
    if (candidates.length !== 1)
      throw new Error('Нужна одна таблица с двумя подтверждёнными ссылками на дескриптор.');
    const { address, descriptor } = candidates[0];
    // Update both the current transform and the movement-position cache.
    const offsets = [...layout.primaryXYZ, ...layout.cachedXYZ].map(offset => address + offset);
    let shared;
    let active = false;

    function checkedMemory(fresh = false) {
      if (session.memory !== memory) throw new Error('Память игры изменилась. Старые адреса не используются.');
      if (fresh && (session.generation !== generation || session.report !== report || !report.complete))
        throw new Error('Результат поиска устарел. Подготовь перемещение заново.');
      const buffer = session.view();
      if (session.memory !== memory) throw new Error('Память игры изменилась. Старые адреса не используются.');
      const view = new DataView(buffer);
      if (address < -layout.descriptorPointers[0] || address + 36 > view.byteLength || descriptor + layout.descriptorSize > view.byteLength)
        throw new Error('Подтверждённая область больше недоступна.');
      if (view.getUint32(address + layout.descriptorPointers[0], true) !== descriptor ||
          view.getUint32(address + layout.descriptorPointers[1], true) !== descriptor)
        throw new Error('Ссылки объекта изменились. Старые адреса не используются.');
      for (const offset of [address + layout.cachedGuid, descriptor]) {
        if (view.getUint32(offset, true) !== marker.low || view.getUint32(offset + 4, true) !== marker.high)
          throw new Error('GUID объекта изменился. Старые адреса не используются.');
      }
      const scale = view.getFloat32(descriptor + layout.descriptorScale, true);
      if (view.getUint32(descriptor + layout.descriptorType, true) !== 25 || view.getUint32(descriptor + layout.descriptorEntry, true) !== 0 ||
          !Number.isFinite(scale) || scale < 0.1 || scale > 10)
        throw new Error('Дескриптор объекта изменился. Старые адреса не используются.');
      const currentShared = isShared(buffer);
      if (shared !== undefined && shared !== currentShared) throw new Error('Тип памяти изменился.');
      return { buffer, view, shared: currentShared };
    }

    function readWord(checked, offset) {
      return checked.shared ? Atomics.load(new Uint32Array(checked.buffer, offset, 1), 0) >>> 0 :
        checked.view.getUint32(offset, true);
    }

    function snapshot(checked) {
      const bits = offsets.map(offset => readWord(checked, offset));
      const position = positionValues({ x: fromBits(bits[0]), y: fromBits(bits[1]), z: fromBits(bits[2]) });
      const cached = positionValues({ x: fromBits(bits[3]), y: fromBits(bits[4]), z: fromBits(bits[5]) });
      const facing = fromBits(readWord(checked, address + layout.facing));
      if (!Number.isFinite(facing) || facing < -Math.PI || facing > 2 * Math.PI)
        throw new Error('Направление персонажа не подтверждено.');
      return { bits, position, cached, facing };
    }

    function compareExchange(checked, offset, expected, replacement) {
      if (checked.shared)
        return Atomics.compareExchange(new Uint32Array(checked.buffer, offset, 1), 0, expected, replacement) >>> 0;
      const previous = checked.view.getUint32(offset, true);
      if (previous === expected) checked.view.setUint32(offset, replacement, true);
      return previous;
    }

    const initial = checkedMemory(true);
    shared = initial.shared;
    // Atomics.load is also the read-only Firefox compatibility probe for shared XYZ.
    try { snapshot(initial); } catch (error) {
      throw new Error(`Координаты пока недоступны: ${error.message}`);
    }
    checkedMemory(true);

    function readPosition() {
      const value = snapshot(checkedMemory(true));
      checkedMemory(true);
      return { ...value.position, facing: value.facing };
    }

    function diagnosePosition() {
      const value = snapshot(checkedMemory(true));
      checkedMemory(true);
      return { current: value.position, cached: value.cached,
        separation: Math.hypot(value.position.x - value.cached.x,
          value.position.y - value.cached.y, value.position.z - value.cached.z) };
    }

    function moveTo(input) {
      let target;
      try { target = positionValues(input); } catch (error) {
        return { stage: 'error', message: error.message, before: null };
      }
      if (active || operations.has(memory))
        return { stage: 'error', message: 'В этой памяти уже выполняется перемещение.', before: null };
      const targetBits = [toBits(target.x), toBits(target.y), toBits(target.z)];
      const desired = [...targetBits, ...targetBits];
      active = true;
      operations.add(memory);
      let before = null;
      const owned = [];
      try {
        // Preflight precedes the six-word transaction; partial XYZ updates are
        // expected inside it and are checked by the existing identity/CAS guards.
        compatibility().check(session, guidText, build, { feature: 'teleport', allowActiveSpeed: true });
        const first = snapshot(checkedMemory(true));
        before = first.position;
        for (let index = 0; index < offsets.length; index++) {
          const checked = checkedMemory(true);
          if (first.bits[index] === desired[index]) continue;
          const previous = compareExchange(checked, offsets[index], first.bits[index], desired[index]);
          if (previous !== first.bits[index]) throw new Error('Игра изменила координаты во время перемещения.');
          owned.push({ offset: offsets[index], original: first.bits[index], installed: desired[index] });
        }
        const after = snapshot(checkedMemory(true));
        checkedMemory(true);
        if (!after.bits.every((value, index) => value === desired[index]))
          throw new Error('Игра обновила координаты после записи.');
        return {
          stage: 'moved', before, after: after.position,
          message: owned.length ?
            'Текущая позиция и её копия обновлены. Нужна проверка после следующего кадра.' :
            'Координаты уже совпадают; записей не потребовалось.'
        };
      } catch (error) {
        let restored = 0, changed = 0, uncertain = false;
        // Neither position copy is an atomic vector. Roll back only owned words.
        for (let index = owned.length - 1; index >= 0; index--) {
          let checked;
          try { checked = checkedMemory(false); } catch (_) { uncertain = true; break; }
          const item = owned[index];
          try {
            if (compareExchange(checked, item.offset, item.installed, item.original) === item.installed) restored++;
            else changed++;
          } catch (_) { uncertain = true; }
        }
        let after;
        try {
          const checked = checkedMemory(false);
          for (const item of owned) {
            if (readWord(checked, item.offset) !== item.original) changed++;
          }
          try { after = snapshot(checked).position; } catch (_) { /* Invalid game values are not exported. */ }
          checkedMemory(false);
        } catch (_) { uncertain = true; }
        const result = { before };
        if (after && !uncertain) result.after = after;
        if (uncertain) return { ...result, stage: 'unconfirmed',
          message: 'Операция остановлена. Память, объект или доступ изменились; полный откат не подтверждён.' };
        if (!before) return { ...result, stage: 'error',
          message: error.message || 'Проверка перед перемещением не прошла; координаты не изменены.' };
        if (owned.length && restored === owned.length && !changed) return { ...result, stage: 'rolled_back',
          message: 'Операция прервана; собственные изменения отменены. Обновления игры сохранены.' };
        return { ...result, stage: 'server_changed',
          message: 'Игра изменила координаты. Её значения сохранены; перемещение не подтверждено.' };
      } finally {
        active = false;
        operations.delete(memory);
      }
    }

    return Object.freeze({ readPosition, diagnosePosition, moveTo, get active() { return active; } });
  }

  const api = Object.freeze({ prepare });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWTeleport', { value: api });
})();
