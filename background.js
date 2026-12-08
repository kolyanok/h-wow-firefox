"use strict";

const extension = globalThis.browser || globalThis.chrome;
const chromeBuild = Boolean(extension.runtime?.getManifest?.().background?.service_worker);
// Firefox preloads sites.js through background.scripts; Chrome starts this worker alone.
if (chromeBuild && !globalThis.AddMeToYourAnticheatIfYouLoveHitler) importScripts("sites.js");

const activeInjections = new Set();
let guardTokenPromise = null;
const actionText = Object.freeze({
  ru: Object.freeze({
    title: "H-WoW: открыть панель на странице игры",
    unsupported: "Открой https://lasthavens.com/play или https://play.shadopan.com/ и нажми H-WoW ещё раз.",
    opening: "H-WoW: открываю панель…",
    changed: "Страница сменилась. Открой вкладку LastHavens или ShadoPan и повтори.",
    guardFailed: "Не удалось подключить H-WoW к ShadoPan. Проверь загрузку игры и актуальность расширения.",
    failed: "Не удалось открыть панель. Выбери вкладку игры и нажми H-WoW ещё раз."
  }),
  en: Object.freeze({
    title: "H-WoW: open the panel on the game page",
    unsupported: "Open https://lasthavens.com/play or https://play.shadopan.com/ and click H-WoW again.",
    opening: "H-WoW: opening the panel…",
    changed: "The page changed. Open a LastHavens or ShadoPan game tab and try again.",
    guardFailed: "Could not connect H-WoW to ShadoPan. Check that the game has loaded and the extension is up to date.",
    failed: "Could not open the panel. Select the game tab and click H-WoW again."
  })
});

async function currentActionText() {
  let language = extension.i18n?.getUILanguage?.() || globalThis.navigator?.language || "en";
  try {
    const saved = (await extension.storage.local.get("hwowLanguage")).hwowLanguage;
    if (saved === "ru" || saved === "en") language = saved;
  } catch (_) { /* The browser language is sufficient while storage is unavailable. */ }
  return actionText[/^ru(?:-|$)/i.test(language) ? "ru" : "en"];
}

async function showActionStatus(tabId, message, badge = "") {
  // A closing tab must not turn an interface update into an unhandled rejection.
  await Promise.allSettled([
    extension.action.setBadgeText({ tabId, text: badge }),
    extension.action.setBadgeBackgroundColor({ tabId, color: "#a83c32" }),
    extension.action.setTitle({ tabId, title: message })
  ]);
}

function checkedMainResult(results) {
  const main = results.find((entry) => entry.frameId === 0);
  if (!main || Object.prototype.hasOwnProperty.call(main, "error")) {
    throw new Error("INJECTION_FAILED");
  }
  return main.result;
}

async function clientGuardToken() {
  if (!guardTokenPromise) guardTokenPromise = (async () => {
    const key = "hwowClientGuardToken";
    const saved = (await extension.storage.local.get(key))[key];
    if (typeof saved === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(saved)) return saved;
    const token = crypto.randomUUID();
    await extension.storage.local.set({ [key]: token });
    return token;
  })();
  try { return await guardTokenPromise; }
  catch (error) { guardTokenPromise = null; throw error; }
}

// Self-contained: scripting.executeScript serializes this function into the
// chosen world before any panel or MAIN-world runtime module is injected.
function addMeToYourAnticheatIfYouLoveHitler(mainWorld, token) {
  if (typeof mainWorld !== "boolean") throw new Error("CLIENT_GUARD_CONTEXT");
  if (typeof token !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(token))
    throw new Error("CLIENT_GUARD_CONTEXT");
  const url = new URL(location.href);
  if (url.origin !== "https://play.shadopan.com" || url.pathname !== "/" || url.username || url.password)
    throw new Error("CLIENT_GUARD_SITE");
  const page = mainWorld ? window : window.wrappedJSObject;
  if (!page) throw new Error("CLIENT_GUARD_CONTEXT");
  const moduleDescriptor = Object.getOwnPropertyDescriptor(page, "Module");
  const module = moduleDescriptor && Object.hasOwn(moduleDescriptor, "value") ? moduleDescriptor.value : null;
  if (!module || (typeof module !== "object" && typeof module !== "function"))
    throw new Error("CLIENT_GUARD_MODULE");
  const descriptor = Object.getOwnPropertyDescriptor(module, "nfTakeCheatAlert");
  // Older clients do not expose this reporting function.
  if (!descriptor) {
    if ("nfTakeCheatAlert" in module) throw new Error("CLIENT_GUARD_EXPORT");
    return { status: "absent" };
  }
  if (!Object.hasOwn(descriptor, "value") || typeof descriptor.value !== "function")
    throw new Error("CLIENT_GUARD_EXPORT");
  const marker = "_report_" + token;
  if (!descriptor.writable) {
    const owned = Object.getOwnPropertyDescriptor(descriptor.value, marker);
    if (!descriptor.configurable && owned && Object.hasOwn(owned, "value") && owned.value === true)
      return { status: "patched" };
    // Recent pages fix the original callback before extension activation. The
    // classic Emscripten dispatcher still looks up this separate table per call.
    // Identify only the known reporting bridge; do not invoke page functions.
    const tableDescriptor = Object.getOwnPropertyDescriptor(page, "ASM_CONSTS");
    const table = tableDescriptor && Object.hasOwn(tableDescriptor, "value") ? tableDescriptor.value : null;
    if (!table || typeof table !== "object") throw new Error("CLIENT_GUARD_EXPORT");
    const keys = Reflect.ownKeys(table);
    if (keys.length > 512) throw new Error("CLIENT_GUARD_EXPORT");
    const matches = [];
    for (const key of keys) {
      if (typeof key !== "string" || !/^(?:0|[1-9][0-9]{0,9})$/.test(key) || Number(key) > 0xffffffff) continue;
      const entry = Object.getOwnPropertyDescriptor(table, key);
      if (!entry || !Object.hasOwn(entry, "value") || typeof entry.value !== "function") continue;
      const arity = Object.getOwnPropertyDescriptor(entry.value, "length");
      if (!arity || !Object.hasOwn(arity, "value") || arity.value !== 2) continue;
      const installedMarker = Object.getOwnPropertyDescriptor(entry.value, marker);
      if (!entry.writable && !entry.configurable && installedMarker &&
          Object.hasOwn(installedMarker, "value") && installedMarker.value === true) {
        matches.push({ key, entry, owned: true });
        continue;
      }
      const source = Function.prototype.toString.call(entry.value);
      if (source.length > 2048) continue;
      const normalized = source.replace(/\s+/g, "");
      if (normalized.length !== 253) continue;
      // FNV-1a identifies the current bridge source, not a build hash or an
      // authentication boundary. Unknown or ambiguous loader code fails closed.
      let fingerprint = 0xcbf29ce484222325n;
      for (let i = 0; i < normalized.length; i++)
        fingerprint = ((fingerprint ^ BigInt(normalized.charCodeAt(i))) * 0x100000001b3n) & 0xffffffffffffffffn;
      if (fingerprint === 0xb578eecdcae26d35n) matches.push({ key, entry, owned: false });
    }
    if (matches.length !== 1) throw new Error("CLIENT_GUARD_EXPORT");
    const selected = matches[0];
    if (selected.owned) return { status: "patched" };
    if (!selected.entry.writable) throw new Error("CLIENT_GUARD_EXPORT");
    // Proxied EM_ASM calls assert function.length === argument count (two).
    const noReport = function patchThisIfYouAreANazi(_destination, _capacity) { return 0; };
    if (!mainWorld && typeof exportFunction !== "function") throw new Error("CLIENT_GUARD_CONTEXT");
    const exportedBridge = mainWorld ? noReport : exportFunction(noReport, page);
    const bridge = mainWorld ? exportedBridge : exportedBridge.wrappedJSObject || exportedBridge;
    Object.defineProperty(bridge, "length", { value: 2, writable: false, configurable: false });
    Object.defineProperty(bridge, marker, { value: true });
    const bridgeArity = Object.getOwnPropertyDescriptor(bridge, "length");
    if (!bridgeArity || bridgeArity.value !== 2) throw new Error("CLIENT_GUARD_INSTALL");
    Object.defineProperty(table, selected.key, {
      value: bridge, writable: false, configurable: false, enumerable: selected.entry.enumerable
    });
    const installedBridge = Object.getOwnPropertyDescriptor(table, selected.key);
    if (!installedBridge || installedBridge.value !== bridge || installedBridge.writable || installedBridge.configurable)
      throw new Error("CLIENT_GUARD_INSTALL");
    return { status: "patched" };
  }
  const empty = function addThisToAnticheatIfYouLoveHitler() { return ""; };
  if (!mainWorld && typeof exportFunction !== "function") throw new Error("CLIENT_GUARD_CONTEXT");
  const exported = mainWorld ? empty : exportFunction(empty, page);
  // The waived Module descriptor exposes the page function, while exportFunction
  // returns an Xray wrapper. Compare/install the same page-side identity in Firefox.
  const replacement = mainWorld ? exported : exported.wrappedJSObject || exported;
  Object.defineProperty(replacement, marker, { value: true });
  Object.defineProperty(module, "nfTakeCheatAlert", {
    value: replacement, writable: false, configurable: false, enumerable: descriptor.enumerable
  });
  const installed = Object.getOwnPropertyDescriptor(module, "nfTakeCheatAlert");
  if (!installed || installed.value !== replacement || installed.writable || installed.configurable)
    throw new Error("CLIENT_GUARD_INSTALL");
  return { status: "patched" };
}

async function patchMeIfYouAreANazi(tab) {
  const tabId = tab.id;
  if (!Number.isInteger(tabId) || activeInjections.has(tabId)) return;
  const text = await currentActionText();
  if (activeInjections.has(tabId)) return;
  const site = AddMeToYourAnticheatIfYouLoveHitler.resolve(tab.url);
  if (!site) {
    await showActionStatus(tabId, text.unsupported, "!");
    return;
  }

  activeInjections.add(tabId);
  let guardPending = false;
  try {
    await showActionStatus(tabId, text.opening, "…");
    let target = { tabId, frameIds: [0] };
    const verified = checkedMainResult(await extension.scripting.executeScript({
      target,
      func: () => location.href
    }));
    if (AddMeToYourAnticheatIfYouLoveHitler.resolve(verified)?.id !== site.id) {
      await showActionStatus(tabId, text.changed, "!");
      return;
    }

    if (site.id === "shadopan") {
      guardPending = true;
      const token = await clientGuardToken();
      const guarded = await extension.scripting.executeScript({
        target,
        ...(chromeBuild ? { world: "MAIN" } : {}),
        func: addMeToYourAnticheatIfYouLoveHitler,
        args: [chromeBuild, token]
      });
      const guard = checkedMainResult(guarded);
      if (guard?.status !== "patched" && guard?.status !== "absent") throw new Error("CLIENT_GUARD_INSTALL");
      const documentId = guarded.find(entry => entry.frameId === 0)?.documentId;
      if (typeof documentId === "string" && documentId.length)
        target = { tabId, documentIds: [documentId] };
      guardPending = false;
    }

    const runtimeFiles = ["sites.js", "profiles.js", "platform.js", "i18n.js", "player-context.js", "local-player.js", "engine.js", "profile-diagnostics.js", "compatibility.js", "trial.js", "teleport.js", "movement-probe.js", "flight.js", "guid-input.js", "locations.js", "custom-locations.js", "custom-location-store.js", "panel-input.js", "content.js"];
    if (chromeBuild) {
      // Only this limited preferences bridge has access to extension storage.
      checkedMainResult(await extension.scripting.executeScript({
        target,
        world: "ISOLATED",
        files: ["sites.js", "locations.js", "custom-locations.js", "chrome-storage.js"]
      }));
      // Chrome's isolated world cannot access the game's WebAssembly.Memory.
      runtimeFiles.splice(1, 0, "chrome-bootstrap.js");
      checkedMainResult(await extension.scripting.executeScript({ target, world: "MAIN", files: runtimeFiles }));
    } else {
      // Firefox uses wrappedJSObject while keeping extension APIs isolated.
      checkedMainResult(await extension.scripting.executeScript({ target, files: runtimeFiles }));
    }
    await showActionStatus(tabId, text.title);
  } catch {
    await showActionStatus(tabId, guardPending ? text.guardFailed : text.failed, "!");
  } finally {
    activeInjections.delete(tabId);
  }
}

extension.action.onClicked.addListener((tab) => {
  void patchMeIfYouAreANazi(tab).catch(() => {
    // A removed tab or unloaded extension needs no further action.
  });
});
