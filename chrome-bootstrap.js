/* Marks the explicitly injected Chrome MAIN-world runtime. */
(() => {
  'use strict';
  if (!globalThis.HWoWSites?.current()) return;
  if (!Object.hasOwn(globalThis, 'HWoWChromeMain'))
    Object.defineProperty(globalThis, 'HWoWChromeMain', { value: true });
})();

