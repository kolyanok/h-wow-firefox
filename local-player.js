/* Build-specific, read-only access to the client's active-player ownership chain. */
(() => {
  'use strict';
  if (globalThis.HWoWLocalPlayer) return;

  const PROFILE = 'shadopan-mop-layout-v1';
  const BUILD = 'ff0e47602830';
  // Derived from this build's named ClntObjMgrGetActivePlayer_79ABCA and
  // ClntObjMgrGetActivePlayerObj_404F84 functions, then verified in the running client.
  const MANAGER_POINTER = 0x15d57c4;
  const PLAYER_POINTER = 0x162049c;
  const SPEED_OFFSET = 2220;
  const arrayLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
  const sharedLength = typeof SharedArrayBuffer === 'undefined' ? null :
    Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength').get;

  function supports(profileId, build) {
    return profileId === PROFILE && build === BUILD;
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

  function read(buffer, profileId, build) {
    if (!supports(profileId, build))
      throw new Error('Автоматическое определение персонажа для этой сборки пока не поддержано.');
    const { bytes, shared } = bufferInfo(buffer);
    if (!Number.isSafeInteger(bytes) || bytes < PLAYER_POINTER + 4 || bytes > 0x100000000 || bytes % 4)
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

    function snapshot() {
      const manager = pointer(MANAGER_POINTER, 244);
      const player = pointer(PLAYER_POINTER, SPEED_OFFSET + 36);
      const row = player + SPEED_OFFSET;
      const descriptor = pointer(player + 4, 32);
      return {
        manager, player, row, descriptor,
        low: word(manager + 232), high: word(manager + 236), map: word(manager + 240),
        cachedLow: word(player + 40), cachedHigh: word(player + 44),
        secondDescriptor: word(row - 92),
        descriptorLow: word(descriptor), descriptorHigh: word(descriptor + 4),
        type: word(descriptor + 16), entry: word(descriptor + 20),
        scaleBits: word(descriptor + 28)
      };
    }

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
