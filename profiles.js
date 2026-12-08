/* Verified field layouts are kept separate from client build identifiers. */
(() => {
  'use strict';
  if (globalThis.HWoWProfiles) return;

  function freezeLayout(layout) {
    for (const value of Object.values(layout)) {
      if (Array.isArray(value)) Object.freeze(value);
    }
    return Object.freeze(layout);
  }

  const layouts = Object.freeze({
    'lasthavens-wotlk-layout-v1': freezeLayout({
      id: 'lasthavens-wotlk-layout-v1',
      descriptorPointers: [-2064, -104],
      cachedGuid: -2024,
      descriptorType: 8,
      descriptorEntry: 12,
      descriptorScale: 16,
      descriptorSize: 20,
      primaryXYZ: [-128, -124, -120],
      cachedXYZ: [-68, -64, -60],
      facing: -56,
      copiedFacing: -112,
      flags: -76,
      requiredFlagBits: 0x80000000,
      flightSupported: true,
      canFlyMask: 0x01000000,
      flyingMask: 0x02000000,
      transportMask: 0x00000200
    }),
    'shadopan-mop-layout-v1': freezeLayout({
      id: 'shadopan-mop-layout-v1',
      descriptorPointers: [-2216, -92],
      cachedGuid: -2180,
      descriptorType: 16,
      descriptorEntry: 20,
      descriptorScale: 28,
      descriptorSize: 32,
      primaryXYZ: [-116, -112, -108],
      cachedXYZ: [-68, -64, -60],
      facing: -56,
      copiedFacing: -100,
      flags: -76,
      requiredFlagBits: 0,
      flightSupported: true,
      canFlyMask: 0x00800000,
      flyingMask: 0x01000000,
      transportMask: 0
    })
  });

  function get(id = 'lasthavens-wotlk-layout-v1') {
    if (!Object.hasOwn(layouts, id)) throw new Error('Профиль клиента не поддержан.');
    return layouts[id];
  }

  function forSession(session) {
    return get(session?.layout?.id);
  }

  function isBuild(id, value) {
    if (typeof id !== 'string' || !Object.hasOwn(layouts, id) || typeof value !== 'string') return false;
    // The ShadoPan loader accepts short hexadecimal build IDs. A build ID only
    // identifies the loader; fresh ownership and structure checks still grant features.
    return (id === 'shadopan-mop-layout-v1' ? /^[a-f0-9]{6,64}$/ : /^[a-f0-9]{10,64}$/).test(value);
  }

  const api = Object.freeze({ get, forSession, isBuild });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWProfiles', { value: api });
})();
