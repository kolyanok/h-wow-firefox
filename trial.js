/* Manual paired speed control. Healthy monitoring only reads; terminal cleanup restores owned words. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !(globalThis.AddMeToYourAnticheatIfYouLoveHitler ? AddMeToYourAnticheatIfYouLoveHitler.current() :
      location.origin === 'https://lasthavens.com' && location.pathname === '/play')) return;
  if (globalThis.HWoWTrial) return;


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
  const EXPECTED = [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14];
  const locks = new WeakMap();
  const arrayLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
  const sharedLength = typeof SharedArrayBuffer === 'undefined' ? null :
    Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength').get;
  const now = () => performance.now();

  function parseAddress(text) {
    if (typeof text !== 'string' || !/^0x[0-9a-f]{1,8}$/i.test(text))
      throw new Error('Некорректный адрес в отчёте. Повтори поиск.');
    const address = Number.parseInt(text.slice(2), 16);
    if (address % 4) throw new Error('Адрес в отчёте не выровнен. Повтори поиск.');
    return address;
  }

  function guidParts(text) {
    if (typeof text !== 'string' || !/^0x[0-9a-f]{16}$/i.test(text.trim()))
      throw new Error('Для теста нужен GUID из 16 шестнадцатеричных цифр.');
    const guid = BigInt(text.trim());
    if (!guid) throw new Error('Нулевой GUID не подходит.');
    return { low: Number(guid & 0xffffffffn), high: Number(guid >> 32n) };
  }

  function floatBits(value) {
    const view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, value, true);
    return view.getUint32(0, true);
  }

  function sharedBuffer(buffer) {
    try { arrayLength.call(buffer); return false; } catch (_) { /* Check shared brand next. */ }
    if (sharedLength) {
      try { sharedLength.call(buffer); return true; } catch (_) { /* Fail closed. */ }
    }
    throw new Error('Тип буфера не подтверждён. Тест недоступен.');
  }

  function prepare(session, guidText, build) {
    const layout = profiles().forSession(session);
    if (!profiles().isBuild(layout.id, build))
      throw new Error('Не удалось определить корректный идентификатор сборки.');
    if (!session || typeof session.view !== 'function' || !session.memory ||
        !session.report?.complete || !session.report.guidProvided || session.report.truncated)
      throw new Error('Сначала выполни полный поиск с GUID персонажа.');
    const little = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;
    if (!little) throw new Error('Порядок байтов этой платформы не поддержан.');
    const marker = guidParts(guidText);
    const memory = session.memory;
    const generation = session.generation;
    const report = session.report;
    const descriptors = new Set((report.descriptorCandidates || [])
      .filter(candidate => candidate.type === 25 && candidate.entry === 0 &&
        Number.isFinite(candidate.scale) && candidate.scale >= 0.1 && candidate.scale <= 10)
      .map(candidate => parseAddress(candidate.address)));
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
      throw new Error('Для теста нужна одна таблица с двумя подтверждёнными ссылками на дескриптор.');
    const { address, descriptor } = candidates[0];
    const fields = [address + 4, address + 20].map(offset => ({
      offset, originalBits: null, installedBits: null, owned: false
    }));
    let baselineBits;
    let shared;

    function checkedMemory(starting = false) {
      if (session.memory !== memory) throw new Error('Память игры изменилась. Старый адрес не используется.');
      if (starting && (session.generation !== generation || session.report !== report || !report.complete))
        throw new Error('Результат поиска устарел. Подготовь тест заново.');
      if (starting) compatibility().check(session, guidText, build, { feature: 'speed' });
      const buffer = session.view();
      if (session.memory !== memory) throw new Error('Память игры изменилась. Старый адрес не используется.');
      const view = new DataView(buffer);
      if (address < -layout.descriptorPointers[0] || address + 36 > view.byteLength || descriptor + layout.descriptorSize > view.byteLength)
        throw new Error('Подтверждённая область больше недоступна.');
      if (view.getUint32(address + layout.descriptorPointers[0], true) !== descriptor ||
          view.getUint32(address + layout.descriptorPointers[1], true) !== descriptor)
        throw new Error('Ссылки объекта изменились. Старый адрес не используется.');
      for (const offset of [address + layout.cachedGuid, descriptor]) {
        if (view.getUint32(offset, true) !== marker.low || view.getUint32(offset + 4, true) !== marker.high)
          throw new Error('GUID объекта изменился. Старый адрес не используется.');
      }
      const scale = view.getFloat32(descriptor + layout.descriptorScale, true);
      if (view.getUint32(descriptor + layout.descriptorType, true) !== 25 ||
          view.getUint32(descriptor + layout.descriptorEntry, true) !== 0 ||
          !Number.isFinite(scale) || scale < 0.1 || scale > 10)
        throw new Error('Дескриптор объекта изменился. Старый адрес не используется.');
      if (starting) {
        for (let index = 0; index < 9; index++) {
          const value = view.getFloat32(address + index * 4, true);
          if (!Number.isFinite(value) || Math.abs(value - EXPECTED[index]) > 0.003 ||
              (baselineBits && view.getUint32(address + index * 4, true) !== baselineBits[index]))
            throw new Error('Исходная таблица движения изменилась. Нужен новый поиск при обычной скорости.');
        }
        if (fields.some(field => view.getUint32(field.offset, true) !== floatBits(7)))
          throw new Error('Включение доступно только при исходных скоростях 7.');
        const facing = view.getFloat32(address + layout.facing, true);
        if (!Number.isFinite(facing) || facing < -Math.PI || facing > 2 * Math.PI)
          throw new Error('Направление персонажа не подтверждено.');
        for (const relativeOffset of layout.cachedXYZ) {
          const offset = address + relativeOffset;
          const value = view.getFloat32(offset, true);
          if (!Number.isFinite(value) || Math.abs(value) > 100000)
            throw new Error('Соседние координатные значения недопустимы.');
        }
      }
      const isShared = sharedBuffer(buffer);
      if (shared !== undefined && shared !== isShared)
        throw new Error('Тип памяти изменился. Тест остановлен.');
      return { buffer, view, shared: isShared };
    }

    const initial = checkedMemory(true);
    shared = initial.shared;
    try {
      // Read-only compatibility check and separate original-word snapshots.
      for (const field of fields) field.originalBits = readWord(initial, field.offset);
    } catch (_) {
      throw new Error('Firefox не подтвердил атомарное чтение. Тест недоступен.');
    }
    if (fields.some(field => field.originalBits !== floatBits(7)))
      throw new Error('Скорость изменилась во время подготовки. Повтори поиск.');
    baselineBits = [];
    for (let index = 0; index < 9; index++) baselineBits.push(initial.view.getUint32(address + index * 4, true));
    checkedMemory(true);

    function readWord(checked, offset) {
      return checked.shared ? Atomics.load(new Uint32Array(checked.buffer, offset, 1), 0) >>> 0 :
        checked.view.getUint32(offset, true);
    }

    function compareExchange(checked, offset, expected, replacement) {
      if (checked.shared) {
        const word = new Uint32Array(checked.buffer, offset, 1);
        return Atomics.compareExchange(word, 0, expected, replacement) >>> 0;
      }
      const previous = checked.view.getUint32(offset, true);
      if (previous === expected) checked.view.setUint32(offset, replacement, true);
      return previous;
    }

    let state = 'idle';
    let timer = null;
    let outcome = null;
    let resolveStart = null;
    let notifyStatus = () => {};
    let controller;

    function notify(value) {
      try { notifyStatus(value); } catch (_) { /* UI errors cannot skip restoration. */ }
    }

    function finish(stage, message) {
      if (outcome) return outcome;
      if (timer !== null) { clearTimeout(timer); timer = null; }
      state = 'done';
      outcome = Object.freeze({ stage, message });
      if (locks.get(memory) === controller) locks.delete(memory);
      if (resolveStart) { resolveStart(outcome); resolveStart = null; }
      notify(outcome);
      return outcome;
    }

    function restore(reason = '') {
      if (outcome) return outcome;
      if ((state === 'idle' || state === 'waiting') && !fields.some(field => field.owned))
        return finish('cancelled', 'Тест отменён до изменения скорости.');
      state = 'restoring';
      if (timer !== null) { clearTimeout(timer); timer = null; }
      let changed = reason === 'server_changed';
      let uncertain = false;
      const restored = [];
      // Reverse order also handles a partially completed two-word activation.
      for (let index = fields.length - 1; index >= 0; index--) {
        const field = fields[index];
        if (!field.owned) continue;
        let checked;
        try { checked = checkedMemory(false); } catch (_) { uncertain = true; break; }
        try {
          const previous = compareExchange(checked, field.offset, field.installedBits, field.originalBits);
          field.owned = false;
          if (previous === field.installedBits) restored.push(field);
          else changed = true;
        } catch (_) { uncertain = true; }
      }
      try {
        const checked = checkedMemory(false);
        for (const field of restored) {
          if (readWord(checked, field.offset) !== field.originalBits) changed = true;
        }
        checkedMemory(false);
      } catch (_) { uncertain = true; }
      if (uncertain)
        return finish('unconfirmed', 'Восстановление не подтверждено: память, объект или доступ изменились.');
      if (changed)
        return finish('server_changed', 'Игра изменила скорость. Её значения сохранены; остальные собственные изменения отменены.');
      if (reason === 'error')
        return finish('error', 'Включение не завершено. Собственные изменения скоростей отменены.');
      return finish('restored', 'Исходные скорости восстановлены.');
    }

    function monitor() {
      timer = null;
      if (state !== 'active') return;
      try {
        const checked = checkedMemory(false);
        let changed = false;
        for (const field of fields) {
          if (readWord(checked, field.offset) !== field.installedBits) {
            field.owned = false;
            changed = true;
          }
        }
        if (changed) {
          restore('server_changed');
          return;
        }
      } catch (_) {
        finish('unconfirmed', 'Режим остановлен: память, объект или доступ изменились. Восстановление не подтверждено.');
        return;
      }
      // No reapplication: healthy checks only read; a conflict ends the mode with owned-word cleanup.
      if (state === 'active') timer = setTimeout(monitor, 500);
    }

    controller = Object.freeze({
      get active() { return ['waiting', 'applying', 'active', 'restoring'].includes(state); },
      start({ multiplier = 2, delayMs = 3000, durationMs = 5000, onStatus = () => {} } = {}) {
        if (state !== 'idle') return Promise.reject(new Error('Этот тест уже запускался. Подготовь новый тест.'));
        if (locks.has(memory)) return Promise.reject(new Error('В этой памяти уже выполняется тест.'));
        const persistent = durationMs === null;
        if (!Number.isFinite(multiplier) || multiplier < 1.25 || multiplier > 10 ||
            !Number.isInteger(delayMs) || delayMs < 0 || delayMs > 10000 ||
            (!persistent && (!Number.isInteger(durationMs) || durationMs < 1 || durationMs > 5000)) ||
            typeof onStatus !== 'function')
          return Promise.reject(new Error('Недопустимые параметры ускорения.'));
        try { checkedMemory(true); } catch (error) { return Promise.reject(error); }
        for (const field of fields) field.installedBits = floatBits(7 * multiplier);
        notifyStatus = onStatus;
        state = 'waiting';
        locks.set(memory, controller);
        const promise = new Promise(resolve => { resolveStart = resolve; });
        notify({ stage: 'waiting', message: delayMs ?
          'Переключись в игру; скоро включится ускорение.' : 'Включение ускорения…' });
        if (state !== 'waiting') return promise;
        timer = setTimeout(() => {
          timer = null;
          if (state !== 'waiting') return;
          try {
            checkedMemory(true);
            state = 'applying';
            for (const field of fields) {
              const checked = checkedMemory(false);
              if (compareExchange(checked, field.offset, field.originalBits, field.installedBits) !== field.originalBits) {
                restore('server_changed');
                return;
              }
              field.owned = true;
            }
            const verified = checkedMemory(false);
            let changed = false;
            for (const field of fields) {
              if (readWord(verified, field.offset) !== field.installedBits) {
                field.owned = false;
                changed = true;
              }
            }
            checkedMemory(false);
            if (changed) { restore('server_changed'); return; }
            state = 'active';
            const deadline = persistent ? null : now() + durationMs;
            notify({ stage: 'active', message: persistent ?
              'Ускорение включено. Можно выключить его кнопкой; изменения игры не перезаписываются.' :
              'Ускорение включено. После короткого теста будет попытка восстановления.' });
            if (state !== 'active') return;
            if (persistent) { timer = setTimeout(monitor, 500); return; }
            timer = setTimeout(() => {
              timer = null;
              const remaining = deadline - now();
              if (remaining > 1) timer = setTimeout(restore, remaining);
              else restore();
            }, Math.max(0, deadline - now()));
          } catch (_) {
            if (fields.some(field => field.owned)) restore('error');
            else finish('error', 'Проверка перед стартом не прошла. Скорость не изменена.');
          }
        }, delayMs);
        return promise;
      },
      stop() {
        if (outcome) return outcome;
        return restore();
      }
    });
    return controller;
  }

  const api = Object.freeze({ prepare });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWTrial', { value: api });
})();
