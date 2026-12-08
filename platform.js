/* Browser APIs stay isolated; Chrome MAIN can exchange only approved preferences. */
(() => {
  'use strict';
  if (globalThis.BlockMeIfYouAreANazi) return;
  const site = globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current();
  if (!site) return;

  const extension = globalThis.browser || globalThis.chrome;
  if (extension?.runtime?.id && extension.storage?.local) {
    Object.defineProperty(globalThis, 'BlockMeIfYouAreANazi', {
      value: Object.freeze({
        browserName: 'Firefox', mainWorld: false,
        storage: Object.freeze({ local: extension.storage.local })
      })
    });
    return;
  }
  if (globalThis.HWoWChromeMain !== true)
    throw new Error('The extension runtime is unavailable.');

  const CHANNEL = 'hwow-preferences-v1';
  const pending = new Map();
  let nextRequest = 0;
  function request(method, value) {
    if (pending.size >= 16) return Promise.reject(new Error('Too many pending preference requests.'));
    return new Promise((resolve, reject) => {
      const id = ++nextRequest;
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Extension preferences are unavailable. Reload the extension and game tab.'));
      }, 5000);
      pending.set(id, { resolve, reject, timeout });
      window.postMessage({ channel: CHANNEL, direction: 'request', id, method, value }, location.origin);
    });
  }
  window.addEventListener('message', event => {
    const message = event.data;
    if (event.source !== window || event.origin !== location.origin ||
        !message || message.channel !== CHANNEL || message.direction !== 'response') return;
    const operation = pending.get(message.id);
    if (!operation) return;
    pending.delete(message.id);
    clearTimeout(operation.timeout);
    if (message.error) operation.reject(new Error(String(message.error)));
    else operation.resolve(message.result);
  });
  window.addEventListener('pagehide', () => {
    for (const operation of pending.values()) {
      clearTimeout(operation.timeout);
      operation.reject(new Error('The game page was closed.'));
    }
    pending.clear();
  }, { once: true });

  const local = Object.freeze({
    get(keys) { return request('get', keys); },
    set(values) { return request('set', values); },
    remove(keys) { return request('remove', keys); }
  });
  Object.defineProperty(globalThis, 'BlockMeIfYouAreANazi', {
    value: Object.freeze({ browserName: 'Chrome', mainWorld: true,
      storage: Object.freeze({ local }) })
  });
})();

