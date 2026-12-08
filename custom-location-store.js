/* Persistent catalog transactions. Reads and writes are serialized without touching game memory. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current()) return;
  if (globalThis.HWoWCustomLocationStore) return;
  const model = globalThis.HWoWCustomLocations ||
    (typeof module !== 'undefined' && module.exports ? require('./custom-locations.js') : null);
  if (!model) throw new Error('Модуль каталога точек не загружен.');

  // Only used where Web Locks is unavailable. Browser tabs normally use native,
  // same-origin Web Locks; this fallback coordinates stores in this JS realm.
  const fallbackQueues = new Map();
  function fallbackLock(name, operation) {
    const previous = fallbackQueues.get(name) || Promise.resolve();
    const result = previous.catch(() => {}).then(operation);
    const settled = result.then(() => {}, () => {});
    fallbackQueues.set(name, settled);
    void settled.then(() => {
      if (fallbackQueues.get(name) === settled) fallbackQueues.delete(name);
    });
    return result;
  }

  function create(storage, key, { locks = globalThis.navigator?.locks } = {}) {
    if (!storage || typeof storage.get !== 'function' || typeof storage.set !== 'function')
      throw new Error('Хранилище своих точек недоступно.');
    if (typeof key !== 'string' || !/^hwowLocations\.(lasthavens|shadopan)$/.test(key))
      throw new Error('Ключ каталога точек не поддержан.');
    if (locks != null && typeof locks.request !== 'function')
      throw new Error('Блокировка каталога точек недоступна.');
    const lockName = 'hwow-catalog:' + key;
    // Firefox's WebIDL callback conversion cannot consume a content-script Promise
    // (Mozilla bug 1873028). Both callback and lifetime signal need the page realm;
    // catalog values and errors stay local. Xray window.Promise stays pristine.
    const LockPromise = globalThis.window?.Promise || Promise;
    let tail = Promise.resolve();

    async function withNativeLock(operation) {
      let value, failure, failed = false;
      const callback = () => new LockPromise(resolve => {
        Promise.resolve().then(operation).then(result => {
          value = result;
          resolve();
        }, error => {
          failed = true; failure = error;
          resolve();
        });
      });
      // No defineAs: only the native lock manager receives this function; no
      // storage operation or preference API is installed on the page's globals.
      const nativeCallback = typeof globalThis.exportFunction === 'function' && globalThis.window ?
        globalThis.exportFunction(callback, globalThis.window) : callback;
      await locks.request(lockName, { mode: 'exclusive' }, nativeCallback);
      if (failed) throw failure;
      return value;
    }

    function enqueue(operation) {
      const result = tail.catch(() => {}).then(() => locks == null ?
        fallbackLock(lockName, operation) : withNativeLock(operation));
      // A rejected operation is reported to its caller, while later operations
      // can retry using a fresh read rather than inheriting a poisoned queue.
      tail = result.then(() => {}, () => {});
      return result;
    }

    async function readCurrent() {
      const result = await storage.get(key);
      if (!result || typeof result !== 'object' || Array.isArray(result))
        throw new Error('Хранилище своих точек недоступно.');
      const descriptor = Object.getOwnPropertyDescriptor(result, key);
      if (descriptor && !Object.hasOwn(descriptor, 'value'))
        throw new Error('Хранилище своих точек недоступно.');
      return descriptor?.value === undefined ? model.empty : model.validateState(descriptor.value);
    }

    function mutate(change, resultFor = state => state) {
      return enqueue(async () => {
        const current = await readCurrent();
        const next = model.validateState(change(current));
        await storage.set({ [key]: next });
        return resultFor(next, current);
      });
    }

    return Object.freeze({
      load() { return enqueue(readCurrent); },
      add(point) { return mutate(state => model.add(state, point)); },
      remove(id) {
        return mutate(state => model.remove(state, id), (state, previous) => {
          const removed = previous.points.find(point => point.id === id) ||
            (previous.hiddenBuiltins.includes(id) ? null : id);
          return Object.freeze({ state, removed });
        });
      },
      restore(pointOrBuiltinId) { return mutate(state => model.restore(state, pointOrBuiltinId)); },
      restoreBuiltins() { return mutate(state => model.restoreBuiltins(state)); }
    });
  }

  const api = Object.freeze({ create });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWCustomLocationStore', { value: api });
})();
