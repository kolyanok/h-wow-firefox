/* Exact game-page routing and local loader identification. */
(() => {
  'use strict';
  if (globalThis.AddMeToYourAnticheatIfYouLoveHitler) return;

  const sites = Object.freeze({
    lasthavens: Object.freeze({ id: 'lasthavens', title: 'LastHavens',
      memoryName: 'wasmMemory', profileId: 'lasthavens-wotlk-layout-v1' }),
    shadopan: Object.freeze({ id: 'shadopan', title: 'ShadoPan',
      memoryName: 'nfMemory', profileId: 'shadopan-mop-layout-v1' })
  });
  const origins = Object.freeze({
    lasthavens: 'https://lasthavens.com',
    shadopan: 'https://play.shadopan.com'
  });

  function resolve(value) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value);
      if (url.username || url.password) return null;
      if (url.origin === origins.lasthavens && url.pathname === '/play') return sites.lasthavens;
      if (url.origin === origins.shadopan && url.pathname === '/') return sites.shadopan;
    } catch (_) { /* Invalid addresses are unsupported. */ }
    return null;
  }

  function current() {
    return typeof location === 'undefined' ? null : resolve(location.href);
  }

  function build(document, site = current()) {
    const origin = origins[site?.id];
    if (!origin || !document) return '';
    const profiles = globalThis.HWoWProfiles ||
      (typeof module !== 'undefined' && module.exports ? require('./profiles.js') : null);
    if (!profiles) return '';
    // Identify the script actually loaded before falling back to page metadata.
    for (const script of document.scripts || []) {
      if (!script.src) continue;
      try {
        const url = new URL(script.src, `${origin}/`);
        if (url.origin !== origin || url.username || url.password) continue;
        const match = url.pathname.match(/^\/builds\/([a-f0-9]{6,64})\/(?:Wow|wow)\.js$/);
        if (match && profiles.isBuild(site.profileId, match[1])) return match[1];
      } catch (_) { /* Inline or malformed script references provide no build. */ }
    }
    if (site.id === 'shadopan') {
      const value = document.querySelector('meta[name="nf-build"]')?.content;
      if (profiles.isBuild(site.profileId, value)) return value;
    }
    return '';
  }

  const api = Object.freeze({ resolve, current, build });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'AddMeToYourAnticheatIfYouLoveHitler', { value: api });
})();
