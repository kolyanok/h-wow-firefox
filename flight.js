/* Flight capability for the structurally matched client layout. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !(globalThis.AddMeToYourAnticheatIfYouLoveHitler ? AddMeToYourAnticheatIfYouLoveHitler.current() :
      location.origin === 'https://lasthavens.com' && location.pathname === '/play')) return;
  if (globalThis.HWoWFlight) return;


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
  const RESTORE_ATTEMPTS = 4;
  const locks = new WeakMap();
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

  function isShared(buffer) {
    try { arrayLength.call(buffer); return false; } catch (_) { /* Check shared brand. */ }
    if (sharedLength) {
      try { sharedLength.call(buffer); return true; } catch (_) { /* Fail closed. */ }
    }
    throw new Error('Тип буфера не подтверждён.');
  }

  function createAPI(relativeOffset) {
    function prepare(session, guidText, build) {
      const layout = profiles().forSession(session);
      const CAN_FLY = layout.canFlyMask;
      const FLYING = layout.flyingMask;
      const FLIGHT_MASK = CAN_FLY | FLYING;
      const ON_TRANSPORT = layout.transportMask;
      if (!profiles().isBuild(layout.id, build))
        throw new Error('Не удалось определить корректный идентификатор сборки.');
      const flagsOffset = relativeOffset === undefined ? layout.flags : relativeOffset;
      if (!Number.isInteger(flagsOffset) || flagsOffset % 4 || flagsOffset < -4096 || flagsOffset > -4)
        throw new Error('Смещение флагов движения ещё не проверено для этой сборки.');
      if (!session || typeof session.view !== 'function' || !session.memory ||
          !session.report?.complete || !session.report.guidProvided || session.report.truncated)
        throw new Error('Сначала выполни полный поиск с GUID персонажа.');
      if (new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] !== 4)
        throw new Error('Порядок байтов этой платформы не поддержан.');
      compatibility().check(session, guidText, build, { feature: 'flight', allowActiveSpeed: true });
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
      const flagsAddress = address + flagsOffset;
      let shared;

      function checkedMemory(fresh = false) {
        if (session.memory !== memory) throw new Error('Память игры изменилась. Старый адрес не используется.');
        if (fresh && (session.generation !== generation || session.report !== report || !report.complete))
          throw new Error('Результат поиска устарел. Подготовь полёт заново.');
        const buffer = session.view();
        if (session.memory !== memory) throw new Error('Память игры изменилась. Старый адрес не используется.');
        const view = new DataView(buffer);
        if (address < -layout.descriptorPointers[0] || address + 36 > view.byteLength || descriptor + layout.descriptorSize > view.byteLength ||
            flagsAddress < 0 || flagsAddress + 4 > view.byteLength)
          throw new Error('Подтверждённая область больше недоступна.');
        if (view.getUint32(address + layout.descriptorPointers[0], true) !== descriptor ||
            view.getUint32(address + layout.descriptorPointers[1], true) !== descriptor)
          throw new Error('Ссылки объекта изменились. Старый адрес не используется.');
        for (const offset of [address + layout.cachedGuid, descriptor]) {
          if (view.getUint32(offset, true) !== marker.low || view.getUint32(offset + 4, true) !== marker.high)
            throw new Error('GUID объекта изменился. Старый адрес не используется.');
        }
        const scale = view.getFloat32(descriptor + layout.descriptorScale, true);
        if (view.getUint32(descriptor + layout.descriptorType, true) !== 25 || view.getUint32(descriptor + layout.descriptorEntry, true) !== 0 ||
            !Number.isFinite(scale) || scale < 0.1 || scale > 10)
          throw new Error('Дескриптор объекта изменился. Старый адрес не используется.');
        const currentShared = isShared(buffer);
        if (shared !== undefined && shared !== currentShared) throw new Error('Тип памяти изменился.');
        return { buffer, view, shared: currentShared };
      }

      function readWord(checked) {
        return checked.shared ? Atomics.load(new Uint32Array(checked.buffer, flagsAddress, 1), 0) >>> 0 :
          checked.view.getUint32(flagsAddress, true);
      }

      function compareExchange(checked, expected, replacement) {
        if (checked.shared)
          return Atomics.compareExchange(new Uint32Array(checked.buffer, flagsAddress, 1), 0, expected, replacement) >>> 0;
        const previous = checked.view.getUint32(flagsAddress, true);
        if (previous === expected) checked.view.setUint32(flagsAddress, replacement, true);
        return previous;
      }

      const initial = checkedMemory(true);
      shared = initial.shared;
      try { readWord(initial); } catch (_) {
        throw new Error('Firefox не подтвердил чтение флагов движения. Полёт недоступен.');
      }
      checkedMemory(true);
      let state = 'idle';
      let timer = null;
      let originalMask = 0;
      let outcome = null;
      let notifyStatus = () => {};
      let notificationDepth = 0;
      let controller;

      function notify(value) {
        notificationDepth++;
        try { notifyStatus(value); } catch (_) { /* UI failures cannot interrupt cleanup. */ }
        finally { notificationDepth--; }
      }

      function finish(stage, message) {
        if (timer !== null) { clearTimeout(timer); timer = null; }
        state = 'done';
        const result = Object.freeze({ stage, message });
        outcome = result;
        if (locks.get(memory) === controller) locks.delete(memory);
        notify(result);
        return result;
      }

      function monitor() {
        timer = null;
        if (state !== 'active') return;
        try {
          const flags = readWord(checkedMemory(false));
          if (!(flags & CAN_FLY)) {
            finish('server_changed', 'Игра сняла разрешение полёта. Её флаги сохранены; режим отключён.');
            return;
          }
        } catch (_) {
          finish('unconfirmed', 'Память, объект или доступ изменились. Восстановление флагов не подтверждено.');
          return;
        }
        // Landing may clear FLYING. CAN_FLY remains enabled without any reapplication.
        if (state === 'active') timer = setTimeout(monitor, 500);
      }

      function disable() {
        if (state === 'enabling' || state === 'disabling')
          return { stage: 'error', message: 'Изменение флагов уже выполняется.' };
        if (state !== 'active') return outcome || { stage: 'unchanged', message: 'Полёт расширением не включён.' };
        state = 'disabling';
        for (let attempt = 0; attempt < RESTORE_ATTEMPTS; attempt++) {
          try {
            const checked = checkedMemory(false);
            const current = readWord(checked);
            if (!(current & CAN_FLY))
              return finish('server_changed', 'Игра уже сняла разрешение полёта. Её флаги сохранены.');
            const desired = ((current & ~FLIGHT_MASK) | originalMask) >>> 0;
            if (desired !== current && compareExchange(checked, current, desired) !== current) continue;
            const after = readWord(checkedMemory(false));
            if ((after & FLIGHT_MASK) !== originalMask)
              return finish('server_changed', 'Игра обновила флаги после восстановления. Её состояние сохранено.');
            return finish('disabled', 'Исходные флаги полёта восстановлены. В воздухе персонаж может начать падать.');
          } catch (_) {
            return finish('unconfirmed', 'Восстановление не подтверждено: память, объект или доступ изменились.');
          }
        }
        // Keep ownership and its read-only monitor so disabling can be retried.
        const result = { stage: 'unconfirmed', message: 'Флаги постоянно меняются. Режим ещё активен; повтори выключение.' };
        notify(result);
        state = 'active';
        return result;
      }

      function enable({ onStatus = () => {} } = {}) {
        if (notificationDepth)
          return { stage: 'error', message: 'Включение из уведомления недоступно. Используй отдельное действие.' };
        if (state === 'active') return { stage: 'active', message: 'Полёт уже включён расширением.' };
        if (state === 'enabling' || state === 'disabling' || locks.has(memory))
          return { stage: 'error', message: 'В этой памяти уже выполняется управление полётом.' };
        if (typeof onStatus !== 'function') return { stage: 'error', message: 'Некорректный обработчик состояния.' };
        notifyStatus = onStatus;
        outcome = null;
        state = 'enabling';
        locks.set(memory, controller);
        try {
          compatibility().check(session, guidText, build, { feature: 'flight', allowActiveSpeed: true });
          const checked = checkedMemory(true);
          const current = readWord(checked);
          if (current & ON_TRANSPORT)
            return finish('error', 'Сначала сойди с транспорта: включение полёта сейчас недоступно.');
          originalMask = current & FLIGHT_MASK;
          if (originalMask === FLIGHT_MASK)
            return finish('unchanged', 'Полёт уже разрешён игрой; изменений нет.');
          if (originalMask === FLYING)
            return finish('error', 'Состояние полёта без разрешения противоречиво. Дождись обновления состояния игры.');
          const desired = (current | FLIGHT_MASK) >>> 0;
          if (compareExchange(checked, current, desired) !== current)
            return finish('server_changed', 'Игра изменила флаги до включения. Её состояние сохранено.');
          state = 'active';
          const after = readWord(checkedMemory(false));
          if (!(after & CAN_FLY))
            return finish('server_changed', 'Игра сняла разрешение полёта. Повторной записи нет.');
          const result = { stage: 'active', message: 'Полёт включён. При выключении в воздухе персонаж может начать падать.' };
          notify(result);
          if (state === 'active') timer = setTimeout(monitor, 500);
          return state === 'active' ? result : outcome;
        } catch (error) {
          return finish('unconfirmed', `Полёт не подтверждён: ${error.message}`);
        }
      }

      controller = Object.freeze({
        enable, disable,
        readFlags() { return readWord(checkedMemory(state !== 'active')); },
        get active() { return state === 'active' || state === 'disabling'; }
      });
      return controller;
    }
    return Object.freeze({ prepare });
  }

  const api = createAPI();
  if (typeof module !== 'undefined' && module.exports)
    module.exports = Object.freeze({ ...api, createForTests: relativeOffset => createAPI(relativeOffset) });
  else Object.defineProperty(globalThis, 'HWoWFlight', { value: api });
})();
