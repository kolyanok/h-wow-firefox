"use strict";

const activeInjections = new Set();
const defaultTitle = "H-WoW: открыть панель на странице игры";

function isGameURL(value) {
  try {
    const url = new URL(value);
    return url.origin === "https://lasthavens.com" && url.pathname === "/play";
  } catch {
    return false;
  }
}

async function showActionStatus(tabId, message, badge = "") {
  // A closing tab must not turn an interface update into an unhandled rejection.
  await Promise.allSettled([
    browser.action.setBadgeText({ tabId, text: badge }),
    browser.action.setBadgeBackgroundColor({ tabId, color: "#a83c32" }),
    browser.action.setTitle({ tabId, title: message })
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

  if (!isGameURL(tab.url)) {
    await showActionStatus(tabId, "Открой https://lasthavens.com/play и нажми H-WoW ещё раз.", "!");
    return;
  }

  activeInjections.add(tabId);
  try {
    await showActionStatus(tabId, "H-WoW: открываю панель…", "…");
    const target = { tabId, frameIds: [0] };
    const verified = checkedMainResult(await browser.scripting.executeScript({
      target,
      func: () => location.origin === "https://lasthavens.com" && location.pathname === "/play"
    }));
    if (verified !== true) {
      await showActionStatus(tabId, "Страница сменилась. Открой https://lasthavens.com/play и повтори.", "!");
      return;
    }

    // Local files execute in the isolated content-script world, in this order.
    // Each file also verifies the current origin/path before doing any work.
    checkedMainResult(await browser.scripting.executeScript({
      target,
      files: ["engine.js", "profile-diagnostics.js", "compatibility.js", "trial.js", "teleport.js", "movement-probe.js", "flight.js", "guid-input.js", "locations.js", "content.js"]
    }));
    await showActionStatus(tabId, defaultTitle);
  } catch {
    await showActionStatus(tabId, "Не удалось открыть панель. Выбери вкладку игры и нажми H-WoW ещё раз.", "!");
  } finally {
    activeInjections.delete(tabId);
  }
}

browser.action.onClicked.addListener((tab) => {
  void openPanel(tab).catch(() => {
    // A removed tab or unloaded extension needs no further action.
  });
});
