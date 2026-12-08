/* The page-facing bridge has access only to current-site GUID/catalog and language preferences. */
(() => {
  'use strict';
  const site = globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current();
  if (!site || globalThis.__hwowChromeStorageInstalled) return;
  const extension = globalThis.browser || globalThis.chrome;
  if (!extension?.runtime?.id || !extension.storage?.local) return;
  Object.defineProperty(globalThis, '__hwowChromeStorageInstalled', { value: true });

  const CHANNEL = 'hwow-preferences-v1';
  const guidKey = site.id === 'lasthavens' ? 'lastVerifiedPlayerGuid' :
    'lastVerifiedPlayerGuid.' + site.id;
  const catalogKey = `hwowLocations.${site.id}`;
  const allowedKeys = new Set(['hwowLanguage', guidKey, catalogKey]);
  let queue = Promise.resolve();

  function keys(value) {
    const result = typeof value === 'string' ? [value] : value;
    if (!Array.isArray(result) || !result.length || result.length > allowedKeys.size ||
        !result.every(key => typeof key === 'string' && allowedKeys.has(key)))
      throw new Error('Unsupported preference key.');
    return [...new Set(result)];
  }
  function validValue(key, value) {
    if (key === 'hwowLanguage') return value === 'ru' || value === 'en';
    return typeof value === 'string' && /^0x[0-9a-f]{16}$/i.test(value) && BigInt(value) !== 0n;
  }
  function catalogValue(value) {
    const validate = globalThis.HWoWCustomLocations?.validateState;
    if (typeof validate !== 'function') throw new Error('Custom teleport locations are unavailable.');
    // The isolated copy validates and clones; MAIN never receives arbitrary storage access.
    return validate(value);
  }
  async function execute(message) {
    switch (message.method) {
      case 'get': {
        const requested = keys(message.value);
        const values = await extension.storage.local.get(requested);
        const result = {};
        for (const key of requested) {
          if (!Object.hasOwn(values, key)) continue;
          // A corrupt catalog must surface as a load failure, not an empty list that may overwrite it.
          if (key === catalogKey) result[key] = catalogValue(values[key]);
          else if (validValue(key, values[key])) result[key] = values[key];
        }
        return result;
      }
      case 'set': {
        const values = message.value;
        if (!values || typeof values !== 'object' || Array.isArray(values))
          throw new Error('Unsupported preference values.');
        const requested = keys(Object.keys(values));
        const canonical = requested.map(key => {
          if (key === catalogKey) return [key, catalogValue(values[key])];
          if (!validValue(key, values[key])) throw new Error('Unsupported preference value.');
          return [key, values[key]];
        });
        await extension.storage.local.set(Object.fromEntries(canonical));
        return null;
      }
      case 'remove':
        await extension.storage.local.remove(keys(message.value));
        return null;
      default:
        throw new Error('Unsupported preference operation.');
    }
  }
  window.addEventListener('message', event => {
    const message = event.data;
    if (event.source !== window || event.origin !== location.origin ||
        !message || message.channel !== CHANNEL || message.direction !== 'request' ||
        !Number.isSafeInteger(message.id) || message.id < 1 ||
        !globalThis.AddMeToYourAnticheatIfYouLoveHitler.current()) return;
    queue = queue.catch(() => {}).then(async () => {
      let response;
      try { response = { result: await execute(message) }; }
      catch (error) { response = { error: error.message || 'Preferences are unavailable.' }; }
      window.postMessage({ channel: CHANNEL, direction: 'response', id: message.id, ...response }, location.origin);
    });
  });
})();

