/* The page-facing bridge has access only to current-site GUID and language preferences. */
(() => {
  'use strict';
  const site = globalThis.HWoWSites?.current();
  if (!site || globalThis.__hwowChromeStorageInstalled) return;
  const extension = globalThis.browser || globalThis.chrome;
  if (!extension?.runtime?.id || !extension.storage?.local) return;
  Object.defineProperty(globalThis, '__hwowChromeStorageInstalled', { value: true });

  const CHANNEL = 'hwow-preferences-v1';
  const guidKey = site.id === 'lasthavens' ? 'lastVerifiedPlayerGuid' :
    'lastVerifiedPlayerGuid.' + site.id;
  const allowedKeys = new Set(['hwowLanguage', guidKey]);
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
  async function execute(message) {
    switch (message.method) {
      case 'get': {
        const requested = keys(message.value);
        const values = await extension.storage.local.get(requested);
        const result = {};
        for (const key of requested)
          if (Object.hasOwn(values, key) && validValue(key, values[key])) result[key] = values[key];
        return result;
      }
      case 'set': {
        const values = message.value;
        if (!values || typeof values !== 'object' || Array.isArray(values))
          throw new Error('Unsupported preference values.');
        const requested = keys(Object.keys(values));
        if (!requested.every(key => validValue(key, values[key])))
          throw new Error('Unsupported preference value.');
        await extension.storage.local.set(Object.fromEntries(requested.map(key => [key, values[key]])));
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
        !globalThis.HWoWSites.current()) return;
    queue = queue.catch(() => {}).then(async () => {
      let response;
      try { response = { result: await execute(message) }; }
      catch (error) { response = { error: error.message || 'Preferences are unavailable.' }; }
      window.postMessage({ channel: CHANNEL, direction: 'response', id: message.id, ...response }, location.origin);
    });
  });
})();

