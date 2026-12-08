/* Fresh, read-only structural compatibility checks. No grants are cached by build ID. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !(globalThis.AddMeToYourAnticheatIfYouLoveHitler ? AddMeToYourAnticheatIfYouLoveHitler.current() :
      location.origin === 'https://lasthavens.com' && location.pathname === '/play')) return;
  if (globalThis.HWoWCompatibility) return;


  function profiles() {
    if (globalThis.HWoWProfiles) return globalThis.HWoWProfiles;
    if (typeof module !== 'undefined' && module.exports) return require('./profiles.js');
    throw new Error('Модуль профилей клиента не загружен.');
  }

  const BASELINE_BITS = 0x40e00000;
  const ANCHORS = [[0, 2.5], [2, 4.5], [3, 4.722222], [4, 2.5], [6, 4.5], [7, Math.PI], [8, 3.14]];
  const FEATURES = ['speed', 'flight', 'teleport'];

  function diagnostics() {
    if (globalThis.HWoWProfileDiagnostics) return globalThis.HWoWProfileDiagnostics;
    if (typeof module !== 'undefined' && module.exports) return require('./profile-diagnostics.js');
    throw new Error('Модуль диагностики профиля не загружен.');
  }

  function commonReason(snapshot, layout) {
    if (snapshot?.mode !== 'read_only' || !snapshot.checks?.stableIdentity ||
        !snapshot.checks.descriptorGuidMatches || !snapshot.checks.cachedGuidMatches ||
        !snapshot.checks.descriptorPointersMatch)
      return 'Не подтверждена связь таблицы движения с GUID персонажа.';
    if (!Array.isArray(snapshot.speedTable) || snapshot.speedTable.length !== 9 ||
        !Array.isArray(snapshot.speedBits) || snapshot.speedBits.length !== 9)
      return 'Таблица движения не содержит девять проверяемых полей.';
    for (const [index, expected] of ANCHORS) {
      const value = snapshot.speedTable[index];
      if (!Number.isFinite(value) || Math.abs(value - expected) > 0.00005)
        return `Якорь таблицы движения R+${index * 4} не совпадает с известным профилем.`;
    }
    const angleValid = value => Number.isFinite(value) && value >= -Math.PI && value <= 2 * Math.PI;
    if (!angleValid(snapshot.facing) || !angleValid(snapshot.copiedFacing))
      return 'Одно из двух полей направления не содержит допустимый угол.';
    const angularDelta = Math.abs(Math.atan2(Math.sin(snapshot.facing - snapshot.copiedFacing),
      Math.cos(snapshot.facing - snapshot.copiedFacing)));
    if (angularDelta > 0.02)
      return 'Два поля направления расходятся более чем на 0,02 радиана. Остановись и повтори проверку.';
    const validXYZ = point => point && [point.x, point.y, point.z].every(Number.isFinite) &&
      Math.abs(point.x) <= 50000 && Math.abs(point.y) <= 50000 && Math.abs(point.z) <= 20000;
    if (!validXYZ(snapshot.primaryXYZ) || !validXYZ(snapshot.cachedXYZ))
      return 'Одна из двух координатных копий выходит за допустимые границы.';
    const separation = Math.hypot(snapshot.primaryXYZ.x - snapshot.cachedXYZ.x,
      snapshot.primaryXYZ.y - snapshot.cachedXYZ.y, snapshot.primaryXYZ.z - snapshot.cachedXYZ.z);
    if (separation > 64)
      return 'Координатные копии расходятся более чем на 64 единицы. Остановись и повтори проверку.';
    if (!Number.isInteger(snapshot.flags) || snapshot.flags < 0 || snapshot.flags > 0xffffffff ||
        ((snapshot.flags & layout.requiredFlagBits) >>> 0) !== layout.requiredFlagBits)
      return 'Поле флагов движения не содержит обязательный старший бит известного профиля.';
    return '';
  }

  function featureReason(snapshot, feature, allowActiveSpeed, layout) {
    if (feature === 'flight' && !layout.flightSupported)
      return 'Полёт для этого клиента ещё не проверен.';
    if (snapshot.speedBits[1] === BASELINE_BITS && snapshot.speedBits[5] === BASELINE_BITS) return '';
    if (feature === 'speed' || !allowActiveSpeed)
      return 'Нужны исходные скорости бега и полёта 7. Выключи ускорение и повтори проверку.';
    if (snapshot.speedBits[1] !== snapshot.speedBits[5])
      return 'Скорости бега и полёта различаются; активное ускорение не соответствует профилю.';
    const speed = snapshot.speedTable[1];
    if (!Number.isFinite(speed) || speed < 7 || speed > 70)
      return 'Активная скорость должна быть одинаковой для бега и полёта и находиться в пределах 7…70.';
    return '';
  }

  function check(session, guid, build, options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options))
      throw new Error('Некорректные параметры проверки совместимости.');
    const { feature = 'speed', allowActiveSpeed = false } = options;
    if (!FEATURES.includes(feature)) throw new Error('Неизвестная функция для проверки совместимости.');
    if (typeof allowActiveSpeed !== 'boolean') throw new Error('allowActiveSpeed должен быть логическим значением.');
    const layout = profiles().forSession(session);
    // Never read a previous profileSnapshot or grant based on a known hash.
    const snapshot = diagnostics().capture(session, guid, build);
    const reason = commonReason(snapshot, layout) || featureReason(snapshot, feature, allowActiveSpeed, layout);
    if (reason) throw new Error(reason);
    return Object.freeze({
      mode: 'read_only', profile: layout.id, build, feature, row: snapshot.row,
      descriptor: snapshot.descriptor, generation: snapshot.generation,
      activeSpeed: snapshot.speedBits[1] !== BASELINE_BITS,
      match: 'fresh_structure'
    });
  }

  function inspect(session, guid, build) {
    const features = { speed: false, flight: false, teleport: false };
    const featureReasons = { speed: '', flight: '', teleport: '' };
    try {
      const layout = profiles().forSession(session);
      const snapshot = diagnostics().capture(session, guid, build);
      const common = commonReason(snapshot, layout);
      for (const feature of FEATURES) {
        const reason = common || featureReason(snapshot, feature, feature !== 'speed', layout);
        featureReasons[feature] = reason;
        features[feature] = !reason;
      }
      const compatible = FEATURES.some(feature => features[feature]);
      return { compatible, reason: compatible ? '' : featureReasons.speed,
        profile: compatible ? layout.id : null, features, featureReasons };
    } catch (error) {
      const reason = error?.message || 'Не удалось прочитать профиль персонажа.';
      for (const feature of FEATURES) featureReasons[feature] = reason;
      return { compatible: false, reason, profile: null, features, featureReasons };
    }
  }

  const api = Object.freeze({ check, inspect });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWCompatibility', { value: api });
})();
