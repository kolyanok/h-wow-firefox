/* Read only the loader's published pthread/debug-ring addresses; never call game code. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current()) return;
  if (globalThis.HWoWPlayerContext) return;

  const PROFILE = 'lasthavens-wotlk-layout-v1';
  const MAX_THREADS = 256;
  const MAX_RING_ENTRIES = 65536;
  const ADDRESS_SPACE = 0x100000000;

  function invalid() { throw new Error('Список потоков клиента не подтверждён.'); }
  function record(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
    return value;
  }
  function ownData(object, name) {
    const descriptor = Object.getOwnPropertyDescriptor(object, name);
    if (descriptor && !Object.hasOwn(descriptor, 'value')) invalid();
    return descriptor;
  }
  function defaultPage() {
    if (typeof window === 'undefined') return null;
    // The marker is installed by our Chrome MAIN bootstrap. Never guess the world.
    if (globalThis.BlockMeIfYouAreANazi?.mainWorld === true) return window;
    // Firefox provides this native Xray waiver in the isolated extension world.
    return window.wrappedJSObject || null;
  }

  function read(profileId, page) {
    if (profileId !== PROFILE) return null;
    if (typeof location !== 'undefined' && !globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current()) return null;
    if (page === undefined) page = defaultPage();
    if (page == null) return null;
    record(page);
    const threadsDescriptor = ownData(page, 'PThread');
    const ringDescriptor = ownData(page, 'wowDebugRing');
    if (!threadsDescriptor || !ringDescriptor) return null;

    const threads = record(threadsDescriptor.value);
    const mapDescriptor = ownData(threads, 'pthreads');
    if (!mapDescriptor) return null;
    const map = record(mapDescriptor.value);
    const names = Reflect.ownKeys(map);
    if (names.length > MAX_THREADS)
      throw new Error('Список потоков клиента зациклен или превышает допустимый размер.');
    const threadPointers = names.map(name => {
      // Inspect the descriptor, never the worker object or any of its properties.
      if (typeof name !== 'string' || !ownData(map, name) || !/^[1-9]\d{0,9}$/.test(name)) invalid();
      const pointer = Number(name);
      if (!Number.isSafeInteger(pointer) || pointer >= ADDRESS_SPACE || pointer % 4) invalid();
      return pointer;
    });

    const ring = ringDescriptor.value;
    if (!Array.isArray(ring)) invalid();
    const length = ownData(ring, 'length');
    const address = ownData(ring, '0');
    const size = ownData(ring, '1');
    if (length?.value !== 2 || !address || !size) invalid();
    const debugRingAddress = address.value, debugRingSize = size.value;
    if (!Number.isSafeInteger(debugRingAddress) || debugRingAddress <= 0 ||
        debugRingAddress % 4 || !Number.isSafeInteger(debugRingSize) ||
        debugRingSize < 1 || debugRingSize > MAX_RING_ENTRIES ||
        debugRingAddress + 32 + debugRingSize * 16 > ADDRESS_SPACE) invalid();

    return Object.freeze({ threadPointers: Object.freeze(threadPointers),
      debugRingAddress, debugRingSize });
  }

  const api = Object.freeze({ read });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWPlayerContext', { value: api });
})();
