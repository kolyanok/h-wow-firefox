/* Structurally checked, read-only access to the client's active-player ownership chain. */
(() => {
  'use strict';
  if (globalThis.HWoWLocalPlayer) return;

  const MOP_PROFILE = 'shadopan-mop-layout-v1';
  const WOTLK_PROFILE = 'lasthavens-wotlk-layout-v1';
  const ownershipProfiles = Object.freeze({
    [MOP_PROFILE]: Object.freeze({
      minimumBytes: 0x162049c + 4, descriptorOffset: 4,
      managerGuidOffset: 232, managerMapOffset: 240 }),
    [WOTLK_PROFILE]: Object.freeze({ legacyBuild: 'ad50558279',
      minimumBytes: 0x65b89c + 128, descriptorOffset: 8,
      managerGuidOffset: 192, managerMapOffset: 200 })
  });
  // Original MoP image roots; later images may relocate both globals by whole pages.
  // Search only this bounded page-aligned window, retaining the full ownership proof.
  const MOP_MANAGER_POINTER = 0x15d57c4;
  const MOP_PLAYER_POINTER = 0x162049c;
  const MOP_ROOT_RANGE = 0x10000;
  // Legacy LastHavens globals are used only for ad50558279 without published metadata.
  const THREAD_HEAD = 0x65b89c;
  const GAME_THREAD_ID = 0x3034d4;
  const MAX_THREADS = 256;
  const MAX_OBJECTS = 8192;
  const arrayLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
  const sharedLength = typeof SharedArrayBuffer === 'undefined' ? null :
    Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength').get;

  function supports(profileId, build) {
    if (typeof profileId !== 'string' || typeof build !== 'string') return false;
    const profileAPI = globalThis.HWoWProfiles ||
      (typeof module !== 'undefined' && module.exports ? require('./profiles.js') : null);
    return Object.hasOwn(ownershipProfiles, profileId) && profileAPI?.isBuild(profileId, build) === true;
  }

  function bufferInfo(buffer) {
    try { return { bytes: arrayLength.call(buffer), shared: false }; }
    catch (_) { /* Check the shared buffer brand next. */ }
    if (sharedLength) {
      try { return { bytes: sharedLength.call(buffer), shared: true }; }
      catch (_) { /* Unknown buffer types cannot provide an ownership proof. */ }
    }
    throw new Error('Тип памяти клиента не подтверждён.');
  }

  function read(buffer, profileId, build, hints = null) {
    if (!supports(profileId, build))
      throw new Error('Автоматическое определение персонажа для этой сборки пока не поддержано.');
    const config = ownershipProfiles[profileId];
    const dynamic = profileId === WOTLK_PROFILE && hints !== null && hints !== undefined;
    if (profileId === WOTLK_PROFILE && !dynamic && build !== config.legacyBuild)
      throw new Error('Метаданные игровых потоков пока недоступны. Дождись загрузки мира.');
    const profileAPI = globalThis.HWoWProfiles ||
      (typeof module !== 'undefined' && module.exports ? require('./profiles.js') : null);
    if (!profileAPI) throw new Error('Модуль профилей клиента не загружен.');
    const layout = profileAPI.get(profileId);
    const speedOffset = config.descriptorOffset - layout.descriptorPointers[0];
    const { bytes, shared } = bufferInfo(buffer);
    if (!Number.isSafeInteger(bytes) || bytes < (dynamic ? 256 : config.minimumBytes) || bytes > 0x100000000 || bytes % 4)
      throw new Error('Размер памяти клиента не подходит для определения персонажа.');
    const view = new DataView(buffer);
    const sharedWords = shared ? new Uint32Array(buffer) : null;

    function word(offset) {
      if (!Number.isSafeInteger(offset) || offset < 0 || offset % 4 || offset > bytes - 4)
        throw new Error('Адрес объекта персонажа выходит за границы памяти.');
      return shared ? Atomics.load(sharedWords, offset / 4) >>> 0 : view.getUint32(offset, true);
    }

    function pointer(offset, size) {
      const value = word(offset);
      if (!value || value % 4 || value > bytes - size)
        throw new Error('Активный персонаж пока недоступен. Войди персонажем в игровой мир.');
      return value;
    }

    function address(value, size) {
      if (!Number.isSafeInteger(value) || value <= 0 || value % 4 || value > bytes - size)
        throw new Error('Адрес объекта персонажа выходит за границы памяти.');
      return value;
    }

    function characterSnapshot(manager, player) {
      address(player, speedOffset + 36);
      const row = player + speedOffset;
      const descriptor = pointer(player + config.descriptorOffset, layout.descriptorSize);
      return {
        manager, player, row, descriptor,
        low: word(manager + config.managerGuidOffset), high: word(manager + config.managerGuidOffset + 4),
        map: word(manager + config.managerMapOffset),
        cachedLow: word(row + layout.cachedGuid), cachedHigh: word(row + layout.cachedGuid + 4),
        secondDescriptor: word(row + layout.descriptorPointers[1]),
        descriptorLow: word(descriptor), descriptorHigh: word(descriptor + 4),
        type: word(descriptor + layout.descriptorType), entry: word(descriptor + layout.descriptorEntry),
        scaleBits: word(descriptor + layout.descriptorScale)
      };
    }

    function mopSnapshot() {
      let selected = null, originalError;
      for (let shift = -MOP_ROOT_RANGE; shift <= MOP_ROOT_RANGE; shift += 0x1000) {
        let candidate;
        try {
          const manager = pointer(MOP_MANAGER_POINTER + shift, config.managerMapOffset + 4);
          const player = pointer(MOP_PLAYER_POINTER + shift, speedOffset + 36);
          candidate = characterSnapshot(manager, player);
          validate(candidate);
        } catch (error) {
          if (shift === 0) originalError = error;
          continue;
        }
        if (selected) throw new Error('Найдено несколько объектов активного персонажа.');
        selected = { ...candidate, rootShift: shift };
      }
      if (!selected) throw originalError || new Error('Активный персонаж пока недоступен. Войди персонажем в игровой мир.');
      return selected;
    }

    function gameThread() {
      address(THREAD_HEAD, 32);
      const gameId = word(GAME_THREAD_ID);
      if (!gameId) throw new Error('Игровой поток ещё не готов. Дождись загрузки мира.');
      if (word(THREAD_HEAD) !== THREAD_HEAD)
        throw new Error('Список потоков клиента не подтверждён.');
      const first = pointer(THREAD_HEAD + 8, 32);
      const last = pointer(THREAD_HEAD + 12, 32);
      if (word(first + 12) !== THREAD_HEAD || word(last + 8) !== THREAD_HEAD)
        throw new Error('Связи списка потоков клиента изменились.');
      const seen = new Set([THREAD_HEAD]);
      let current = first;
      let selected = 0;
      while (current !== THREAD_HEAD) {
        if (seen.has(current) || seen.size > MAX_THREADS)
          throw new Error('Список потоков клиента зациклен или превышает допустимый размер.');
        seen.add(current);
        address(current, 32);
        if (word(current) !== current) throw new Error('Поток клиента больше недоступен.');
        const next = pointer(current + 8, 32);
        const previous = pointer(current + 12, 32);
        if (word(next + 12) !== current || word(previous + 8) !== current)
          throw new Error('Связи списка потоков клиента изменились.');
        const id = word(current + 24);
        if (id === gameId) {
          if (selected) throw new Error('Не удалось однозначно определить игровой поток.');
          selected = current;
        }
        current = next;
      }
      if (!selected) throw new Error('Игровой поток пока отсутствует. Войди персонажем в мир.');
      return { thread: selected, threadId: gameId };
    }

    function dynamicThreadContext() {
      const invalid = () => { throw new Error('Метаданные игровых потоков клиента не подтверждены.'); };
      if (!hints || typeof hints !== 'object' || Array.isArray(hints)) invalid();
      const data = (object, key) => {
        const descriptor = Object.getOwnPropertyDescriptor(object, key);
        if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid();
        return descriptor.value;
      };
      const pointers = data(hints, 'threadPointers');
      const debugRingAddress = data(hints, 'debugRingAddress');
      const debugRingSize = data(hints, 'debugRingSize');
      if (!Array.isArray(pointers)) invalid();
      const count = data(pointers, 'length');
      if (!count || count > MAX_THREADS) invalid();
      if (!Number.isSafeInteger(debugRingAddress) || debugRingAddress <= 0 || debugRingAddress % 4 ||
          !Number.isSafeInteger(debugRingSize) || debugRingSize < 1 || debugRingSize > 65536 ||
          debugRingAddress + 32 + debugRingSize * 16 > bytes) invalid();
      const threadPointers = [];
      const unique = new Set();
      for (let index = 0; index < count; index++) {
        const value = data(pointers, String(index));
        address(value, 32);
        if (unique.has(value)) invalid();
        unique.add(value);
        threadPointers.push(value);
      }
      return { threadPointers, gameIdAddress: debugRingAddress + 20 };
    }
    const context = dynamic ? dynamicThreadContext() : null;

    function dynamicGameThread() {
      const gameId = word(context.gameIdAddress);
      if (!gameId) throw new Error('Игровой поток ещё не готов. Дождись загрузки мира.');
      let selected = 0;
      for (const thread of context.threadPointers) {
        if (word(thread + 24) !== gameId) continue;
        if (selected) throw new Error('Не удалось однозначно определить игровой поток.');
        selected = thread;
      }
      if (!selected) throw new Error('Игровой поток пока отсутствует. Войди персонажем в мир.');
      // Start at the published worker rather than a build-specific browser-thread head.
      const seen = new Set();
      let current = selected;
      do {
        if (seen.has(current) || seen.size >= MAX_THREADS)
          throw new Error('Список потоков клиента зациклен или превышает допустимый размер.');
        seen.add(current);
        if (word(current) !== current) throw new Error('Поток клиента больше недоступен.');
        const next = pointer(current + 8, 32);
        const previous = pointer(current + 12, 32);
        if (word(next + 12) !== current || word(previous + 8) !== current)
          throw new Error('Связи списка потоков клиента изменились.');
        current = next;
      } while (current !== selected);
      return { thread: selected, threadId: gameId };
    }

    function wotlkSnapshot() {
      const owner = dynamic ? dynamicGameThread() : gameThread();
      // The browser pthread head has separate TLS storage and is never interpreted here.
      const tls = Math.floor((owner.thread + 127) / 8) * 8;
      const manager = pointer(tls + 16, config.managerMapOffset + 4);
      const low = word(manager + config.managerGuidOffset);
      const high = word(manager + config.managerGuidOffset + 4);
      if (!(low || high)) throw new Error('Клиент ещё не сообщил активного персонажа в игровом мире.');
      const linkOffset = word(manager + 164);
      if (linkOffset % 4 || linkOffset > 4096)
        throw new Error('Смещение списка объектов клиента не подтверждено.');
      let current = word(manager + 172);
      let player = 0;
      const seen = new Set();
      while (current && !(current & 1)) {
        if (seen.has(current) || seen.size >= MAX_OBJECTS)
          throw new Error('Список объектов клиента зациклен или превышает допустимый размер.');
        seen.add(current);
        address(current, Math.max(56, linkOffset + 8));
        const next = word(current + linkOffset + 4);
        if (word(current + 48) === low && word(current + 52) === high) {
          if (player) throw new Error('Найдено несколько объектов активного персонажа.');
          player = current;
        }
        current = next;
      }
      if (!player) throw new Error('Активный персонаж пока недоступен. Войди персонажем в игровой мир.');
      return { ...characterSnapshot(manager, player), ...owner, linkOffset };
    }

    const snapshot = profileId === MOP_PROFILE ? mopSnapshot : wotlkSnapshot;

    function validate(value) {
      if (!(value.low || value.high) || value.map === 0xffffffff)
        throw new Error('Клиент ещё не сообщил активного персонажа в игровом мире.');
      if (value.descriptor !== value.secondDescriptor ||
          value.low !== value.cachedLow || value.high !== value.cachedHigh ||
          value.low !== value.descriptorLow || value.high !== value.descriptorHigh)
        throw new Error('Связь активного персонажа с его GUID не подтверждена. Повтори подключение.');
      const scratch = new DataView(new ArrayBuffer(4));
      scratch.setUint32(0, value.scaleBits, true);
      const scale = scratch.getFloat32(0, true);
      if (value.type !== 25 || value.entry !== 0 || !Number.isFinite(scale) || scale < 0.1 || scale > 10)
        throw new Error('Дескриптор активного персонажа не соответствует профилю клиента.');
    }

    const first = snapshot();
    validate(first);
    const second = snapshot();
    validate(second);
    if (Object.keys(first).some(key => first[key] !== second[key]) || bufferInfo(buffer).bytes !== bytes)
      throw new Error('Активный персонаж изменился во время определения. Повтори подключение.');
    const guid = (BigInt(second.high) << 32n) | BigInt(second.low);
    return Object.freeze({
      guid: `0x${guid.toString(16).padStart(16, '0')}`,
      row: second.row, descriptor: second.descriptor,
      player: second.player, manager: second.manager, map: second.map
    });
  }

  const api = Object.freeze({ supports, read });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWLocalPlayer', { value: api });
})();
