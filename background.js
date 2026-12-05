"use strict";

const extension = globalThis.browser || globalThis.chrome;
const chromeBuild = Boolean(extension.runtime?.getManifest?.().background?.service_worker);
// Firefox preloads sites.js through background.scripts; Chrome starts this worker alone.
if (chromeBuild && !globalThis.HWoWSites) importScripts("sites.js");

const activeInjections = new Set();
const actionText = Object.freeze({
  ru: Object.freeze({
    title: "H-WoW: открыть панель на странице игры",
    unsupported: "Открой https://lasthavens.com/play или https://play.shadopan.com/ и нажми H-WoW ещё раз.",
    opening: "H-WoW: открываю панель…",
    changed: "Страница сменилась. Открой вкладку LastHavens или ShadoPan и повтори.",
    failed: "Не удалось открыть панель. Выбери вкладку игры и нажми H-WoW ещё раз."
  }),
  en: Object.freeze({
    title: "H-WoW: open the panel on the game page",
    unsupported: "Open https://lasthavens.com/play or https://play.shadopan.com/ and click H-WoW again.",
    opening: "H-WoW: opening the panel…",
    changed: "The page changed. Open a LastHavens or ShadoPan game tab and try again.",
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

async function openPanel(tab) {
  const tabId = tab.id;
  if (!Number.isInteger(tabId) || activeInjections.has(tabId)) return;
  const text = await currentActionText();
  if (activeInjections.has(tabId)) return;
  const site = HWoWSites.resolve(tab.url);
  if (!site) {
    await showActionStatus(tabId, text.unsupported, "!");
    return;
  }

  activeInjections.add(tabId);
  try {
    await showActionStatus(tabId, text.opening, "…");
    const target = { tabId, frameIds: [0] };
    const verified = checkedMainResult(await extension.scripting.executeScript({
      target,
      func: () => location.href
    }));
    if (HWoWSites.resolve(verified)?.id !== site.id) {
      await showActionStatus(tabId, text.changed, "!");
      return;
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
    await showActionStatus(tabId, text.failed, "!");
  } finally {
    activeInjections.delete(tabId);
  }
}

extension.action.onClicked.addListener((tab) => {
  void openPanel(tab).catch(() => {
    // A removed tab or unloaded extension needs no further action.
  });
});
