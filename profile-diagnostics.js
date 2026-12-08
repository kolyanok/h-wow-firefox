/* Fixed-field profile diagnostics only. This module never returns a write controller. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !(globalThis.AddMeToYourAnticheatIfYouLoveHitler ? AddMeToYourAnticheatIfYouLoveHitler.current() :
      location.origin === 'https://lasthavens.com' && location.pathname === '/play')) return;
  if (globalThis.HWoWProfileDiagnostics) return;


  function profiles() {
    if (globalThis.HWoWProfiles) return globalThis.HWoWProfiles;
    if (typeof module !== 'undefined' && module.exports) return require('./profiles.js');
    throw new Error('Модуль профилей клиента не загружен.');
  }

  const arrayLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
  const sharedLength = typeof SharedArrayBuffer === 'undefined' ? null :
    Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength').get;
  const baseline = [2.5, 7, 4.5, 4.722222, 2.5, 7, 4.5, Math.PI, 3.14];
  const hex = value => `0x${value.toString(16)}`;

  function address(value) {
    if (typeof value !== 'string' || !/^0x[0-9a-f]{1,8}$/i.test(value))
      throw new Error('Некорректный адрес в отчёте. Повтори поиск.');
    const number = Number.parseInt(value.slice(2), 16);
    if (number % 4) throw new Error('Адрес в отчёте не выровнен.');
    return number;
  }

  function guidParts(value) {
    if (typeof value !== 'string' || !/^0x[0-9a-f]{16}$/i.test(value.trim()))
      throw new Error('Нужен полный GUID персонажа.');
    const number = BigInt(value.trim());
    if (!number) throw new Error('Нулевой GUID не подходит.');
    return { low: Number(number & 0xffffffffn), high: Number(number >> 32n),
      text: `0x${number.toString(16).padStart(16, '0')}` };
  }

  function sharedBuffer(buffer) {
    try { arrayLength.call(buffer); return false; } catch (_) { /* Check the shared brand next. */ }
    if (sharedLength) {
      try { sharedLength.call(buffer); return true; } catch (_) { /* Reject unknown buffers. */ }
    }
    throw new Error('Тип памяти не подтверждён.');
  }

  function floatFromBits(bits) {
    // This is a local four-byte scratch buffer, never the game's memory.
    const scratch = new DataView(new ArrayBuffer(4));
    scratch.setUint32(0, bits, true);
    const value = scratch.getFloat32(0, true);
    return Number.isFinite(value) ? value : null;
  }

  function capture(session, guidText, build) {
    const layout = profiles().forSession(session);
    if (!profiles().isBuild(layout.id, build))
      throw new Error('Не удалось определить корректный идентификатор сборки.');
    if (!session || typeof session.view !== 'function' || !session.memory ||
        !session.report?.complete || !session.report.guidProvided || session.report.truncated)
      throw new Error('Сначала выполни полный поиск с GUID персонажа.');
    if (new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] !== 4)
      throw new Error('Порядок байтов платформы не поддержан.');
    const marker = guidParts(guidText);
    const memory = session.memory, report = session.report, generation = session.generation;
    const descriptors = new Set((report.descriptorCandidates || [])
      .filter(item => item.type === 25 && item.entry === 0 &&
        Number.isFinite(item.scale) && item.scale >= 0.1 && item.scale <= 10)
      .map(item => address(item.address)));
    const rows = [];
    for (const candidate of report.speedCandidates || []) {
      const row = address(candidate.address);
      const first = (candidate.descriptorLinks || []).filter(link => link.distanceToSpeed === layout.descriptorPointers[0]);
      const second = (candidate.descriptorLinks || []).filter(link => link.distanceToSpeed === layout.descriptorPointers[1]);
      if (first.length !== 1 || second.length !== 1) continue;
      const descriptor = address(first[0].descriptorAddress);
      if (!descriptors.has(descriptor) || descriptor !== address(second[0].descriptorAddress) ||
          address(first[0].pointerAddress) !== row + layout.descriptorPointers[0] || address(second[0].pointerAddress) !== row + layout.descriptorPointers[1]) continue;
      rows.push({ row, descriptor });
    }
    if (rows.length !== 1)
      throw new Error('Нужна одна таблица с двумя подтверждёнными ссылками на дескриптор.');
    const { row, descriptor } = rows[0];

    function sessionCurrent() {
      if (session.memory !== memory || session.report !== report || session.generation !== generation ||
          !report.complete || !report.guidProvided || report.truncated)
        throw new Error('Состояние игры или результат поиска изменились. Повтори поиск.');
    }

    function checkedView() {
      sessionCurrent();
      const buffer = session.view();
      sessionCurrent();
      const view = new DataView(buffer);
      if (row < -layout.descriptorPointers[0] || row + 36 > view.byteLength || descriptor + layout.descriptorSize > view.byteLength)
        throw new Error('Область профиля больше недоступна.');
      const shared = sharedBuffer(buffer);
      return { buffer, view, shared };
    }

    function word(checked, offset) {
      return checked.shared ? Atomics.load(new Uint32Array(checked.buffer, offset, 1), 0) >>> 0 :
        checked.view.getUint32(offset, true);
    }

    function identity(checked) {
      const firstPointer = word(checked, row + layout.descriptorPointers[0]), secondPointer = word(checked, row + layout.descriptorPointers[1]);
      const cachedLow = word(checked, row + layout.cachedGuid), cachedHigh = word(checked, row + layout.cachedGuid + 4);
      const descriptorLow = word(checked, descriptor), descriptorHigh = word(checked, descriptor + 4);
      const type = word(checked, descriptor + layout.descriptorType), entry = word(checked, descriptor + layout.descriptorEntry);
      const scaleBits = word(checked, descriptor + layout.descriptorScale), scale = floatFromBits(scaleBits);
      if (firstPointer !== descriptor || secondPointer !== descriptor)
        throw new Error('Ссылки объекта изменились. Профиль не подтверждён.');
      if (cachedLow !== marker.low || cachedHigh !== marker.high ||
          descriptorLow !== marker.low || descriptorHigh !== marker.high)
        throw new Error('GUID объекта изменился. Профиль не подтверждён.');
      if (type !== 25 || entry !== 0 || scale === null || scale < 0.1 || scale > 10)
        throw new Error('Заголовок дескриптора изменился. Профиль не подтверждён.');
      return { scale, scaleBits };
    }

    const first = checkedView();
    const before = identity(first);
    const speedBits = Array.from({ length: 9 }, (_, index) => word(first, row + index * 4));
    const primaryBits = layout.primaryXYZ.map(offset => word(first, row + offset));
    const cachedBits = layout.cachedXYZ.map(offset => word(first, row + offset));
    const facingBits = word(first, row + layout.facing), copiedFacingBits = word(first, row + layout.copiedFacing);
    const flags = word(first, row + layout.flags);
    const last = checkedView();
    if (first.buffer !== last.buffer || first.shared !== last.shared || first.view.byteLength !== last.view.byteLength)
      throw new Error('Буфер памяти изменился во время снимка. Повтори проверку.');
    const after = identity(last);
    if (before.scaleBits !== after.scaleBits)
      throw new Error('Заголовок дескриптора изменился во время снимка. Повтори проверку.');
    const final = checkedView();
    if (final.buffer !== first.buffer || final.shared !== first.shared)
      throw new Error('Буфер памяти изменился во время снимка. Повтори проверку.');

    const speedTable = speedBits.map(floatFromBits);
    const xyz = bits => Object.fromEntries(['x', 'y', 'z'].map((axis, index) => [axis, floatFromBits(bits[index])]));
    const primaryXYZ = xyz(primaryBits), cachedXYZ = xyz(cachedBits);
    const facing = floatFromBits(facingBits), copiedFacing = floatFromBits(copiedFacingBits);
    const inBounds = value => [value.x, value.y, value.z].every(Number.isFinite) &&
      Math.abs(value.x) <= 50000 && Math.abs(value.y) <= 50000 && Math.abs(value.z) <= 20000;
    const angleValid = value => Number.isFinite(value) && value >= -Math.PI && value <= 2 * Math.PI;
    return {
      build, mode: 'read_only', row: hex(row), descriptor: hex(descriptor),
      referenceProfile: layout.id === 'lasthavens-wotlk-layout-v1' ? 'a22f80cc8c' : layout.id, generation, bytes: first.view.byteLength, shared: first.shared,
      guid: marker.text, cachedGuid: marker.text, descriptorGuid: marker.text,
      descriptorHeader: { type: 25, entry: 0, scale: after.scale },
      speedTable, speedBits, primaryXYZ, cachedXYZ, facing, copiedFacing, flags,
      fieldOffsets: { speedTable: 0, primaryXYZ: [...layout.primaryXYZ], cachedXYZ: [...layout.cachedXYZ],
        facing: layout.facing, copiedFacing: layout.copiedFacing, flags: layout.flags,
        cachedGuid: layout.cachedGuid, descriptorPointers: [...layout.descriptorPointers] },
      fieldBits: { primaryXYZ: primaryBits, cachedXYZ: cachedBits, facing: facingBits, copiedFacing: copiedFacingBits },
      checks: {
        stableIdentity: true, descriptorGuidMatches: true, cachedGuidMatches: true, descriptorPointersMatch: true,
        baselineSpeedTable: speedTable.every((value, index) => Number.isFinite(value) && Math.abs(value - baseline[index]) < 0.003),
        runBaseline7: speedBits[1] === 0x40e00000, flightBaseline7: speedBits[5] === 0x40e00000,
        primaryXYZInBounds: inBounds(primaryXYZ), cachedXYZInBounds: inBounds(cachedXYZ),
        facingInBounds: angleValid(facing), copiedFacingInBounds: angleValid(copiedFacing)
      }
    };
  }

  const api = Object.freeze({ capture });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWProfileDiagnostics', { value: api });
})();
