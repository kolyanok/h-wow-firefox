(() => {
  'use strict';
  const site = globalThis.HWoWSites?.current();
  if (!site) return;
  if (globalThis.__hwowFirefoxPanel) { globalThis.__hwowFirefoxPanel.show(); return; }
  if (!globalThis.HWoWMemory) throw new Error('Не загружен модуль подключения.');

  const session = new HWoWMemory.Session();
  const browserName = HWoWPlatform.browserName;
  const storage = HWoWPlatform.storage.local;
  const automaticGuid = HWoWLocalPlayer.supports(site.profileId, HWoWSites.build(document, site));
  document.getElementById('hwow-firefox-panel')?.remove();
  const host = document.createElement('div');
  host.id = 'hwow-firefox-panel';
  host.style.cssText = 'all:initial!important;position:fixed!important;top:20px!important;right:20px!important;z-index:2147483647!important;';
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { color-scheme:dark; } * {box-sizing:border-box} [hidden]{display:none!important}
    .panel{width:min(370px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow:auto;padding:22px;border:1px solid #4d483b;border-radius:18px;background:#191a1e;color:#f6f3e9;box-shadow:0 18px 60px #0009;font:14px/1.45 system-ui,sans-serif}
    header{display:flex;align-items:center;justify-content:space-between;gap:8px} h1{font-size:23px;letter-spacing:-.7px;margin:0} .gold{color:#f6be55}
    .tag{font:600 10px/1.4 system-ui;letter-spacing:1px;color:#e1b25d;text-transform:uppercase;margin:7px 0 21px}
    h2{font-size:15px;margin:0 0 7px} p{margin:8px 0;color:#c6c4be} .hint{font-size:12px;color:#979993}
    .box{padding:14px;background:#25262b;border:1px solid #393a40;border-radius:12px;margin:12px 0}
    button,input,textarea,select{font:inherit;color:inherit;border:1px solid #505157;border-radius:8px;background:#303137;padding:9px 11px} select{width:100%;margin-top:8px;min-width:0}
    button{cursor:pointer} button:hover{background:#44454d} button:disabled{opacity:.45;cursor:default} button.primary{background:#deb054;border-color:#deb054;color:#201b12;font-weight:650} button.primary:hover{background:#f2c573}
    button.close{padding:1px 7px;border:0;font-size:23px;background:none;color:#999} .row{display:flex;gap:8px;margin-top:10px}.row>*{flex:1} input{width:100%;font:12px ui-monospace,monospace;margin-top:8px}
    label{font-size:12px;color:#c6c4be} code{font:11px ui-monospace,monospace;user-select:all;display:block;padding:8px;background:#111217;border-radius:6px;overflow-wrap:anywhere}
    #status{font-size:13px;white-space:pre-line} #status[data-error=true]{color:#ffb1a2} textarea{width:100%;height:130px;resize:vertical;font:10px/1.5 ui-monospace,monospace;margin-top:8px} details summary{cursor:pointer;color:#c6c4be;font-size:12px}
    .multiplier{font-size:42px;font-weight:650;letter-spacing:-1.5px;line-height:1.2;margin:12px 0;color:#f6be55}.presets{gap:4px}.presets button{padding:6px 3px;font-size:11px}.presets button[aria-pressed=true]{color:#201b12;background:#deb054;border-color:#deb054} .language{width:auto;margin:0;padding:5px;font-size:12px} input[type=range]{accent-color:#deb054;padding:0;margin:10px 0 0}
  `;
  root.append(style);
  function el(tag, text, parent, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    (parent || root).append(node); return node;
  }
  const panel = el('section', '', root, 'panel');
  panel.setAttribute('aria-label', `H-WoW ${browserName}`);
  const header = el('header', '', panel);
  el('h1', `H-WoW · ${browserName}`, header, 'gold');
  const language = el('select', '', header, 'language');
  language.setAttribute('aria-label', 'Язык');
  for (const [value, name] of [['ru', 'RU'], ['en', 'EN']]) {
    const option = el('option', name, language); option.value = value;
  }
  language.value = HWoWI18n.language;
  const close = el('button', '×', header, 'close'); close.setAttribute('aria-label', 'Скрыть панель');
  el('div', `${site.title} / 0.11.0`, panel, 'tag');
  const buildStatus = el('p', 'Сборка клиента: определяю…', panel, 'hint');
  const compatibilityStatus = el('p', 'Автопроверка совместимости — после поиска персонажа.', panel, 'hint');
  const status = el('p', 'Проверь доступ к памяти открытого клиента.', panel); status.id = 'status'; status.setAttribute('role', 'status');
  const connection = el('details', '', panel, 'box'); connection.open = true;
  const connectionSummary = el('summary', 'Подключение к игре', connection);
  const connect = el('button', 'Подключиться', connection, 'primary'); connect.style.marginTop = '12px';
  const box = el('div', '', connection); box.style.marginTop = '12px';
  el('h2', 'Персонаж', box);
  el('p', automaticGuid ? 'Текущий персонаж определяется автоматически через менеджер объектов игры.' :
    'Первый раз вставь GUID или целую строку из чата. Сохранённый ID используется для автоматического подключения при открытии панели.', box, 'hint');
  const label = el('label', 'GUID персонажа', box);
  const guid = el('input', '', label); guid.type = 'text'; guid.maxLength = 8192; guid.placeholder = '0x0000000000001234 или строка из чата'; guid.autocomplete = 'off'; guid.spellcheck = false;
  guid.readOnly = automaticGuid;
  const guidButtons = el('div', '', box, 'row');
  const pasteGuid = el('button', 'Вставить GUID', guidButtons);
  pasteGuid.setAttribute('data-hwow-preserve-focus', '');
  const forgetGuid = el('button', 'Забыть ID', guidButtons);
  guidButtons.hidden = automaticGuid;
  const guidStatus = el('p', automaticGuid ? 'GUID будет прочитан при подключении.' :
    'Можно вставить через кнопку или ⌘V / Ctrl+V. Браузер может показать меню «Вставить».', box, 'hint');
  el('p', 'Команда в игре:', box, 'hint').hidden = automaticGuid;
  el('code', '/dump UnitGUID("player")', box).hidden = automaticGuid;
  const buttons = el('div', '', box, 'row');
  const scan = el('button', 'Найти персонажа', buttons); scan.disabled = true;
  const stop = el('button', 'Стоп', buttons); stop.disabled = true;
  const trialBox = el('div', '', panel, 'box');
  el('h2', 'Ускорение', trialBox);
  el('p', 'Множитель применяется к бегу и полёту.', trialBox, 'hint');
  const multiplierText = el('div', '2,00×', trialBox, 'multiplier');
  const speedRange = el('input', '', trialBox); speedRange.type = 'range'; speedRange.min = '1.25'; speedRange.max = '10'; speedRange.step = '0.25'; speedRange.value = '2'; speedRange.setAttribute('aria-label', 'Множитель скорости');
  const presets = el('div', '', trialBox, 'row presets');
  const presetButtons = [1.25, 1.5, 2, 3, 5, 10].map(value => {
    const button = el('button', `${String(value).replace('.', ',')}×`, presets);
    button.setAttribute('aria-pressed', String(value === 2));
    return { button, value };
  });
  const trialStatus = el('p', 'Сначала найди персонажа по GUID.', trialBox, 'hint');
  const trialButtons = el('div', '', trialBox, 'row');
  const startTrial = el('button', 'Включить', trialButtons, 'primary'); startTrial.disabled = true;
  const stopTrial = el('button', 'Выключить', trialButtons); stopTrial.disabled = true;
  const flightBox = el('div', '', panel, 'box');
  el('h2', 'Полёт', flightBox);
  const flightStatus = el('p', 'Сначала найди персонажа.', flightBox, 'hint');
  const flightButtons = el('div', '', flightBox, 'row');
  const startFlight = el('button', 'Включить полёт', flightButtons, 'primary'); startFlight.disabled = true;
  const stopFlight = el('button', 'Выключить полёт', flightButtons); stopFlight.disabled = true;
  el('p', 'Пробел — вверх, X — вниз при стандартных клавишах. Выключай после приземления.', flightBox, 'hint');
  const probeDetails = el('details', '', flightBox);
  el('summary', 'Диагностика движения', probeDetails);
  const probeStatus = el('p', 'Для обычного включения полёта эта проверка не нужна. Она только читает память.', probeDetails, 'hint');
  const profileSnapshot = el('button', 'Снимок структуры', probeDetails); profileSnapshot.disabled = true;
  const probeButtons = el('div', '', probeDetails, 'row');
  const probeStart = el('button', 'Проверить движение', probeButtons); probeStart.disabled = true;
  const probeStop = el('button', 'Отмена', probeButtons); probeStop.disabled = true;
  const teleportBox = el('details', '', panel, 'box');
  el('summary', 'Телепорт по XYZ', teleportBox);
  el('p', 'В пределах текущей карты. Остановись и подожди завершения проверки позиции.', teleportBox, 'hint');
  const catalogLabel = el('label', 'Быстрые точки', teleportBox);
  const locationMap = el('select', '', catalogLabel); locationMap.setAttribute('aria-label', 'Карта списка телепортов');
  locationMap.disabled = true;
  locationMap.title = 'Карта определяется автоматически.';
  const locationSearch = el('input', '', teleportBox); locationSearch.type = 'search'; locationSearch.placeholder = 'Поиск локации'; locationSearch.setAttribute('aria-label', 'Поиск точки телепорта');
  const locationList = el('select', '', teleportBox); locationList.setAttribute('aria-label', 'Точка телепорта');
  const locationInfo = el('p', '', teleportBox, 'hint');
  const fillLocation = el('button', 'Подставить координаты', teleportBox);
  el('p', 'Карта определяется автоматически. Переход между континентами — обычным транспортом.', teleportBox, 'hint');
  const coordinateRow = el('div', '', teleportBox, 'row');
  const coordinates = {};
  for (const axis of ['x', 'y', 'z']) {
    const label = el('label', axis.toUpperCase(), coordinateRow);
    label.style.minWidth = '0';
    const input = el('input', '', label);
    input.type = 'number'; input.step = '0.1'; input.style.minWidth = '0';
    coordinates[axis] = input;
  }
  const teleportButtons = el('div', '', teleportBox, 'row');
  const readPosition = el('button', 'Моя позиция', teleportButtons); readPosition.disabled = true;
  const movePosition = el('button', 'Телепорт', teleportButtons, 'primary'); movePosition.disabled = true;
  const teleportStatus = el('p', 'Сначала найди персонажа.', teleportBox, 'hint');
  const calibration = el('details', '', panel, 'box');
  el('summary', 'Диагностика направления', calibration);
  el('p', 'После поиска сравни направление до и после поворота персонажа.', calibration, 'hint');
  el('code', '/dump GetPlayerFacing()', calibration);
  const angleLabel = el('label', 'Число из игрового чата', calibration);
  const angle = el('input', '', angleLabel); angle.type = 'number'; angle.step = 'any'; angle.placeholder = 'Например: 1.234567';
  const calibrationButtons = el('div', '', calibration, 'row');
  const capture = el('button', 'Первый замер', calibrationButtons); capture.disabled = true;
  const verify = el('button', 'После поворота', calibrationButtons); verify.disabled = true;
  const details = el('details', '', panel);
  el('summary', 'Результат проверки', details);
  const report = el('textarea', '', details); report.readOnly = true; report.setAttribute('aria-label', 'Отчёт H-WoW');
  el('p', 'Поиск и диагностика только читают память. Игровые функции запускаются отдельными кнопками.', panel, 'hint');
  let busy = false, connected = false, canCalibrate = false, hasFirst = false, clipboardBusy = false;
  let guidTouched = false;
  let currentMap = null;
  let visibleLocations = [];
  let trial = null;
  let teleporter = null, motionProbe = null, flight = null;
  function clientBuild() {
    return HWoWSites.build(document, site);
  }
  buildStatus.textContent = `Сборка клиента: ${clientBuild() || 'не определена'}`;
  const update = (message, error = false) => { status.textContent = message; status.dataset.error = String(error); };
  const setBusy = state => {
    busy = state;
    const running = !!trial?.active;
    const probing = !!motionProbe?.active;
    const flying = !!flight?.active;
    const locked = state || running || probing || flying || clipboardBusy;
    connect.disabled = locked; scan.disabled = locked || !connected;
    stop.disabled = !state || probing; guid.disabled = locked || clipboardBusy; angle.disabled = locked;
    pasteGuid.disabled = locked || clipboardBusy; forgetGuid.disabled = locked || clipboardBusy;
    capture.disabled = locked || !canCalibrate; verify.disabled = locked || !canCalibrate || !hasFirst;
    startTrial.disabled = state || running || probing || clipboardBusy || !trial; stopTrial.disabled = !running;
    speedRange.disabled = state || running || probing || clipboardBusy;
    for (const {button} of presetButtons) button.disabled = state || running || probing || clipboardBusy;
    startFlight.disabled = state || probing || flying || clipboardBusy || !flight;
    stopFlight.disabled = !flying;
    probeStart.disabled = locked || !session.report?.profileSnapshot; probeStop.disabled = !probing;
    profileSnapshot.disabled = locked || !session.report?.complete || !session.report?.guidProvided;
    readPosition.disabled = state || probing || clipboardBusy || !teleporter;
    movePosition.disabled = state || probing || clipboardBusy || !teleporter;
    for (const input of Object.values(coordinates)) input.disabled = state || probing || clipboardBusy || !teleporter;
    fillLocation.disabled = state || probing || clipboardBusy || !teleporter || !locationList.value;
  };
  const writeReport = value => {
    // Keep discovery data intact; the visible report omits unrelated entities.
    const compact = { ...value };
    if (value.speedCandidates) {
      compact.speedCandidates = value.speedCandidates.filter(row => row.nearbyGuid?.length || row.descriptorLinks?.length);
      compact.omittedUnlinkedSpeedCandidates = value.speedCandidates.length - compact.speedCandidates.length;
    }
    if (value.guidMatches) {
      delete compact.guidMatches;
      compact.guidMatchCount = value.guidMatchCount ?? value.guidMatches.length;
    }
    report.value = JSON.stringify(compact, null, 2);
  };
  const guidStoreKey = site.id === 'lasthavens' ? 'lastVerifiedPlayerGuid' : `lastVerifiedPlayerGuid.${site.id}`;
  let storedGuidWrite = Promise.resolve();
  function storeGuid(value) {
    // Serialize saves/removals so a late save cannot undo «Забыть ID».
    storedGuidWrite = storedGuidWrite.catch(() => {}).then(() => value ?
      storage.set({ [guidStoreKey]: value }) : storage.remove(guidStoreKey));
    return storedGuidWrite;
  }
  if (!automaticGuid) storage.get(guidStoreKey).then(saved => {
    if (guidTouched || busy || clipboardBusy || trial?.active || flight?.active || !saved[guidStoreKey]) return;
    try {
      guid.value = HWoWGuidInput.normalize(saved[guidStoreKey]);
      guidStatus.textContent = 'Сохранённый ID загружен. Подключаюсь автоматически…';
      void autoConnect();
    }
    catch (_) { /* Ignore invalid or outdated stored preferences. */ }
  }).catch(() => { guidStatus.textContent = 'Сохранение ID недоступно. Можно вставить его вручную.'; });
  guid.addEventListener('input', event => { if (event.isTrusted) guidTouched = true; });
  function applyGuidText(text) {
    const value = HWoWGuidInput.normalize(text);
    guid.value = value; guidTouched = true;
    guidStatus.textContent = 'GUID вставлен. После успешного поиска он сохранится.';
    return value;
  }
  async function readGuidClipboard() {
    if (busy || clipboardBusy || trial?.active || flight?.active || motionProbe?.active) return;
    const clipboardGeneration = session.generation;
    clipboardBusy = true; setBusy(busy);
    guidStatus.textContent = 'Если браузер показал меню «Вставить», выбери этот пункт.';
    try {
      const text = await navigator.clipboard.readText();
      if (clipboardGeneration !== session.generation || busy || trial?.active || flight?.active || motionProbe?.active) return;
      applyGuidText(text);
    } catch (error) {
      guidStatus.textContent = error.name === 'NotAllowedError' ?
        'Браузер не разрешил чтение. Нажми «Вставить GUID» ещё раз и выбери «Вставить» в меню.' :
        error.message || 'Не получилось вставить GUID.';
    } finally { clipboardBusy = false; setBusy(busy); }
  }
  pasteGuid.addEventListener('click', event => { if (event.isTrusted) void readGuidClipboard(); });
  guid.addEventListener('paste', event => {
    if (!event.isTrusted || guid.disabled) return;
    const text = event.clipboardData?.getData('text/plain');
    if (typeof text !== 'string') return;
    event.preventDefault(); event.stopImmediatePropagation();
    try { applyGuidText(text); } catch (error) { guidStatus.textContent = error.message; }
  });
  guid.addEventListener('keydown', event => {
    if (!event.isTrusted || event.repeat || guid.disabled || !(event.metaKey || event.ctrlKey) || event.altKey) return;
    if (event.code === 'KeyV') {
      // Keep the browser's native paste; the separate button uses Clipboard API.
      event.stopImmediatePropagation();
    } else if (event.code === 'KeyA') {
      event.preventDefault(); event.stopImmediatePropagation(); guid.select();
    }
  });
  forgetGuid.addEventListener('click', async event => {
    if (!event.isTrusted || guid.disabled) return;
    guidTouched = true; guid.value = '';
    try { await storeGuid(null); guidStatus.textContent = 'Сохранённый ID удалён.'; }
    catch (_) { guidStatus.textContent = 'Не получилось удалить сохранённый ID.'; }
  });
  function localized(item, key) {
    return HWoWI18n.language === 'en' ? item[`${key}En`] || item[key] : item[key];
  }
  function selectedLocation() { return visibleLocations.find(item => item.id === locationList.value); }
  function showLocationInfo() {
    const item = selectedLocation();
    locationInfo.textContent = item ? `${localized(item, 'name')} · ${localized(item, 'mapName')}. ${localized(item, 'note') || ''}` :
      currentMap === null ? 'Автофильтр станет доступен после подключения к персонажу.' :
      locationSearch.value.trim() ? 'Точки не найдены.' : 'Нет точек для текущей карты.';
    setBusy(busy);
  }
  function renderLocations() {
    const previous = locationList.value;
    const map = HWoWLocations.maps.find(item => item.mapID === currentMap);
    locationMap.replaceChildren();
    const mapName = map ? localized(map, 'name') : currentMap === null ? 'Карта определяется автоматически.' : HWoWI18n.t('Карта {id}', { id: currentMap });
    const mapOption = el('option', currentMap === null ? mapName : `${mapName} (map ${currentMap})`, locationMap);
    mapOption.value = currentMap === null ? '' : String(currentMap);
    locationList.replaceChildren();
    visibleLocations = HWoWLocations.filter(site.profileId, currentMap, locationSearch.value);
    for (const item of visibleLocations) {
      const option = el('option', localized(item, 'name'), locationList); option.value = item.id;
    }
    if ([...locationList.options].some(option => option.value === previous)) locationList.value = previous;
    showLocationInfo();
  }
  function setCurrentMap(value) {
    const map = Number.isInteger(value) && value >= 0 ? value : null;
    if (map === currentMap) return;
    currentMap = map;
    renderLocations();
  }
  locationSearch.addEventListener('input', renderLocations);
  locationList.addEventListener('change', showLocationInfo);
  fillLocation.addEventListener('click', event => {
    if (!event.isTrusted || busy || motionProbe?.active || !teleporter) return;
    const item = selectedLocation(); if (!item || item.map !== currentMap) return;
    for (const axis of ['x', 'y', 'z']) coordinates[axis].value = String(item[axis]);
    teleportStatus.textContent = 'Координаты точки подставлены.';
  });
  renderLocations();
  HWoWI18n.bind(root);
  HWoWI18n.subscribe(() => {
    language.value = HWoWI18n.language;
    renderLocations();
    renderMultiplier();
  });
  let languageTouched = false;
  let languageWrite = Promise.resolve();
  language.addEventListener('change', event => {
    if (!event.isTrusted) return;
    languageTouched = true;
    HWoWI18n.setLanguage(language.value);
    const value = HWoWI18n.language;
    languageWrite = languageWrite.catch(() => {}).then(() => storage.set({ hwowLanguage: value })).catch(() => {});
  });
  storage.get('hwowLanguage').then(saved => {
    if (!languageTouched && ['ru', 'en'].includes(saved.hwowLanguage)) HWoWI18n.setLanguage(saved.hwowLanguage);
  }).catch(() => {});
  function connectClient() {
    if (busy || clipboardBusy || trial?.active || flight?.active || motionProbe?.active) return false;
    trial = null; teleporter = null; motionProbe = null; flight = null;
    setCurrentMap(null);
    trialStatus.textContent = 'Сначала найди персонажа по GUID.';
    flightStatus.textContent = 'Сначала найди персонажа.';
    compatibilityStatus.textContent = 'Автопроверка совместимости — после поиска персонажа.';
    canCalibrate = false; hasFirst = false;
    report.value = '';
    try {
      const result = session.connect();
      session.report.build = result.build = clientBuild();
      buildStatus.textContent = `Сборка клиента: ${result.build || 'не определена'}`;
      connected = true; setBusy(false); writeReport(result);
      update('Игра подключена. Можно искать персонажа.');
    } catch (error) { connected = false; setBusy(false); update(error.message, true); }
    return connected;
  }
  connect.addEventListener('click', event => {
    if (event.isTrusted && connectClient() && automaticGuid) void scanPlayer();
  });
  async function scanPlayer() {
    if (busy || clipboardBusy || trial?.active || flight?.active || motionProbe?.active || !connected) return;
    trial = null; teleporter = null; motionProbe = null; flight = null;
    setCurrentMap(null);
    trialStatus.textContent = 'Ищу персонажа…'; flightStatus.textContent = 'Ищу персонажа…';
    compatibilityStatus.textContent = 'Проверяю совместимость текущего персонажа…';
    canCalibrate = false; hasFirst = false;
    report.value = '';
    setBusy(true);
    try {
      let result;
      if (automaticGuid) {
        result = session.discoverPlayer(clientBuild());
        guid.value = result.guid;
        guidStatus.textContent = 'GUID текущего персонажа определён автоматически.';
        setCurrentMap(result.localPlayer.map);
      } else {
        guid.value = HWoWGuidInput.normalize(guid.value);
        guidTouched = true;
        result = await session.scan({ guid: guid.value, progress: percent => update(`Поиск персонажа… ${percent}%`) });
      }
      result.build = clientBuild();
      buildStatus.textContent = `Сборка клиента: ${result.build || 'не определена'}`;
      try { result.profileSnapshot = HWoWProfileDiagnostics.capture(session, guid.value, result.build); }
      catch (error) { result.profileSnapshotError = error.message; }
      result.compatibility = HWoWCompatibility.inspect(session, guid.value, result.build);
      compatibilityStatus.textContent = result.compatibility.compatible ?
        'Автопроверка: структура клиента совместима. Номер сборки не требует ручного добавления.' :
        `Автопроверка: ${result.compatibility.reason}`;
      canCalibrate = !result.localPlayer && result.guidProvided && result.speedCandidates.filter(row => row.nearbyGuid.length > 0).length === 1;
      try {
        trial = HWoWTrial.prepare(session, guid.value, clientBuild());
        trialStatus.textContent = 'Готово. Выбери множитель и включи ускорение.';
      } catch (error) {
        trial = null; trialStatus.textContent = error.message;
      }
      try {
        teleporter = HWoWTeleport.prepare(session, guid.value, clientBuild());
        const position = teleporter.readPosition();
        for (const axis of ['x', 'y', 'z']) coordinates[axis].value = position[axis].toFixed(3);
        teleportStatus.textContent = 'Текущая позиция загружена. Введи координаты назначения.';
      } catch (error) { teleporter = null; teleportStatus.textContent = error.message; }
      try {
        flight = HWoWFlight.prepare(session, guid.value, clientBuild());
        flightStatus.textContent = 'Готово. Полёт включается отдельной кнопкой.';
      } catch (error) { flight = null; flightStatus.textContent = error.message; }
      writeReport(result);
      if (trial || teleporter || flight) { connection.open = false; connectionSummary.textContent = 'Персонаж подключён · настройки'; }
      if ((trial || teleporter || flight) && !automaticGuid) {
        storeGuid(guid.value).then(() => { guidStatus.textContent = 'ID сохранён для следующего запуска.'; })
          .catch(() => { guidStatus.textContent = 'Персонаж найден, но сохранить ID не удалось.'; });
      }
      update(trial || teleporter || flight ? 'Персонаж найден. Доступные функции готовы.' :
        `Поиск завершён: ${result.speedCandidateCount} кандидатов. Данные доступны в отчёте.`);
    } catch (error) {
      setCurrentMap(null);
      if (!session.memory) connected = false;
      trialStatus.textContent = 'Для включения нужен успешный поиск персонажа.';
      compatibilityStatus.textContent = 'Автопроверка не завершена. Остановись без ускорений и повтори поиск; для другого персонажа вставь его ID.';
      update(error.message, true);
    }
    finally { setBusy(false); }
  }
  scan.addEventListener('click', event => { if (event.isTrusted) void scanPlayer(); });
  async function autoConnect() {
    if ((!automaticGuid && !guid.value.trim()) || document.hidden || host.style.getPropertyValue('display') === 'none' ||
        busy || clipboardBusy || trial?.active || flight?.active ||
        (!automaticGuid && (trial || flight)) || motionProbe?.active) return;
    if (connectClient()) await scanPlayer();
  }
  stop.addEventListener('click', event => { if (event.isTrusted) session.cancel(); });
  profileSnapshot.addEventListener('click', event => {
    if (!event.isTrusted || busy || trial?.active || flight?.active || motionProbe?.active) return;
    try {
      const snapshot = HWoWProfileDiagnostics.capture(session, guid.value, clientBuild());
      session.report.profileSnapshots = [...(session.report.profileSnapshots || []).slice(-3), snapshot];
      session.report.profileSnapshot = snapshot;
      probeStatus.textContent = 'Снимок структуры сохранён в отчёте. Записей в игру не было.';
      writeReport(session.report);
    } catch (error) { probeStatus.textContent = error.message; }
    setBusy(busy);
  });
  probeStart.addEventListener('click', async event => {
    if (!event.isTrusted || busy || trial?.active || flight?.active || motionProbe?.active) return;
    try {
      motionProbe = HWoWMotionProbe.prepare(session, guid.value, clientBuild());
      setBusy(true);
      const result = await motionProbe.record({
        onStatus: state => {
          if (state.stage === 'phase') probeStatus.textContent = state.message;
          setBusy(busy);
        }
      });
      session.report.motionProbe = result; writeReport(session.report);
      probeStatus.textContent = result.stage === 'done' ?
        `Проверка завершена. Кандидатов поля движения: ${result.candidates.length}.` : result.message;
    } catch (error) { probeStatus.textContent = error.message; }
    finally { setBusy(false); }
  });
  probeStop.addEventListener('click', event => { if (event.isTrusted) motionProbe?.cancel(); });
  function showFlightState(state) {
    flightStatus.textContent = state.message;
    if (session.report) { session.report.lastFlight = state; writeReport(session.report); }
    setBusy(busy);
  }
  function disableFlight() {
    if (!flight?.active) return true;
    const result = flight.disable();
    // A failed CAS can leave ownership active. Keep the controller for retry.
    showFlightState(result);
    return !flight.active;
  }
  startFlight.addEventListener('click', event => {
    if (!event.isTrusted || busy || motionProbe?.active || !flight || flight.active) return;
    const controller = flight;
    const operationReport = session.report;
    const generation = session.generation;
    try { showFlightState(controller.enable({ onStatus: state => {
      if (flight === controller && session.report === operationReport && session.generation === generation)
        showFlightState(state);
    } })); }
    catch (error) { showFlightState({ stage: 'error', message: error.message }); }
  });
  stopFlight.addEventListener('click', event => { if (event.isTrusted) disableFlight(); });
  readPosition.addEventListener('click', event => {
    if (!event.isTrusted || busy || !teleporter) return;
    try {
      const position = teleporter.readPosition();
      for (const axis of ['x', 'y', 'z']) coordinates[axis].value = position[axis].toFixed(3);
      teleportStatus.textContent = 'Текущая позиция загружена.';
    } catch (error) { teleportStatus.textContent = error.message; }
  });
  movePosition.addEventListener('click', async event => {
    if (!event.isTrusted || busy || !teleporter) return;
    if (Object.values(coordinates).some(input => !input.value.trim())) {
      teleportStatus.textContent = 'Заполни X, Y и Z.'; return;
    }
    const target = Object.fromEntries(Object.entries(coordinates).map(([axis,input]) => [axis, Number(input.value)]));
    const controller = teleporter;
    const operationReport = session.report;
    const generation = session.generation;
    const result = controller.moveTo(target);
    operationReport.lastTeleport = result; writeReport(operationReport);
    teleportStatus.textContent = result.message;
    if (result.stage !== 'moved') return;
    setBusy(true);
    teleportStatus.textContent = 'Проверяю позицию после записи… Стой на месте одну секунду.';
    try {
      const observations = [];
      for (const delay of [250, 500]) {
        await new Promise(resolve => setTimeout(resolve, delay));
        if (session.report !== operationReport || session.generation !== generation) return;
        observations.push(controller.diagnosePosition());
      }
      const last = observations[observations.length - 1];
      const error = Math.hypot(last.current.x - result.after.x,
        last.current.y - result.after.y, last.current.z - result.after.z);
      const held = error <= 0.75;
      operationReport.lastTeleport = { ...result, stage: held ? 'client_held' : 'position_changed',
        observations, targetError: error, message: held ?
          'Позиция удержалась в клиенте после обновления. Подтверждения сервера нет.' :
          'После записи игра изменила позицию. Перемещение не подтверждено.' };
      teleportStatus.textContent = held ?
        'Позиция удержалась. Сделай шаг и проверь перемещение в игре.' :
        'Игра изменила позицию после записи. Результат сохранён в отчёте.';
      writeReport(operationReport);
    } catch (error) {
      if (session.report === operationReport && session.generation === generation) {
        operationReport.lastTeleport = { ...result, stage: 'unconfirmed', message: error.message };
        teleportStatus.textContent = `Перемещение не подтверждено: ${error.message}`;
        writeReport(operationReport);
      }
    } finally { setBusy(false); }
  });
  const captureAngle = (event, phase) => {
    if (!event.isTrusted || busy || trial?.active || flight?.active || !canCalibrate || !angle.value.trim()) return;
    try {
      const result = session.captureFacing(Number(angle.value), phase);
      hasFirst = phase === 'first';
      writeReport(session.report);
      update(phase === 'first' ?
        `Первый замер: ${result.matches.length} совпадений. Поверни персонажа, получи новое число и нажми «После поворота».` :
        `После поворота совпало полей: ${result.matches.length}. Результат сохранён в отчёте; записи в игру не выполнялись.`);
    } catch (error) {
      hasFirst = false;
      writeReport(session.report || { mode: 'read_only', complete: false });
      update(error.message, true);
    }
    setBusy(false);
  };
  capture.addEventListener('click', event => captureAngle(event, 'first'));
  verify.addEventListener('click', event => captureAngle(event, 'second'));
  function setMultiplier(value) {
    if (busy || trial?.active) return;
    speedRange.value = String(value);
    renderMultiplier();
    for (const item of presetButtons) item.button.setAttribute('aria-pressed', String(item.value === Number(value)));
  }
  function renderMultiplier() {
    const locale = HWoWI18n.language === 'ru' ? 'ru-RU' : 'en-US';
    multiplierText.textContent = `${Number(speedRange.value).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}×`;
    for (const { button, value } of presetButtons) button.textContent = `${value.toLocaleString(locale)}×`;
  }
  renderMultiplier();
  speedRange.addEventListener('input', event => { if (event.isTrusted) setMultiplier(Number(speedRange.value)); });
  for (const { button, value } of presetButtons) button.addEventListener('click', event => { if (event.isTrusted) setMultiplier(value); });
  const trialMessage = state => ({
    waiting: 'Включаю ускорение…',
    active: `Ускорение ${multiplierText.textContent} включено. Кнопка «Выключить» возвращает обычную скорость.`,
    restored: 'Ускорение выключено. Исходная скорость восстановлена.',
    cancelled: 'Включение отменено.',
    server_changed: 'Игра сама изменила скорость. Ускорение отключено.',
    unconfirmed: 'Возврат скорости не подтверждён. Перезагрузи вкладку игры.',
    error: state.message || 'Ускорение не включено. Повтори поиск персонажа.'
  }[state.stage] || state.message || state.stage);
  startTrial.addEventListener('click', async event => {
    if (!event.isTrusted || busy || !trial || trial.active) return;
    const controller = trial;
    const operationReport = session.report;
    const generation = session.generation;
    const isCurrent = () => trial === controller && session.report === operationReport && session.generation === generation;
    try {
      const result = await controller.start({ multiplier: Number(speedRange.value), delayMs: 0, durationMs: null,
        onStatus: state => { if (isCurrent()) { trialStatus.textContent = trialMessage(state); setBusy(busy); } }
      });
      if (!isCurrent()) return;
      trialStatus.textContent = trialMessage(result);
      try { trial = HWoWTrial.prepare(session, guid.value, clientBuild()); }
      catch (_) { trial = null; }
    } catch (error) {
      if (!isCurrent()) return;
      trial = null; trialStatus.textContent = error.message;
    }
    setBusy(busy);
  });
  stopTrial.addEventListener('click', async event => {
    if (!event.isTrusted || !trial?.active) return;
    await trial.stop(); setBusy(busy);
  });
  close.addEventListener('click', async event => {
    if (!event.isTrusted) return;
    if (motionProbe?.active) motionProbe.cancel();
    if (trial?.active) await trial.stop();
    if (!disableFlight()) { update('Полёт ещё активен. Остановись и повтори «Выключить полёт».', true); return; }
    trial = null; teleporter = null; flight = null; session.cancel(); hasFirst = false; canCalibrate = false;
    setBusy(busy); host.style.setProperty('display', 'none', 'important');
    panelInput.focusGame();
  });
  const panelInput = HWoWPanelInput.bind(root, { canvas: () => document.getElementById('canvas') || document.querySelector('canvas') });
  // Panel keys must not become movement commands. No listeners outside the panel.
  for (const event of ['keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'click', 'wheel', 'paste', 'copy', 'cut', 'contextmenu'])
    root.addEventListener(event, evt => evt.stopPropagation());
  document.documentElement.append(host);
  globalThis.__hwowFirefoxPanel = { show() {
    host.style.setProperty('display', 'block', 'important');
    void autoConnect();
  } };
  function recoverPlayer() {
    if (!automaticGuid || document.hidden || !host.isConnected ||
        host.style.getPropertyValue('display') === 'none' || busy || clipboardBusy) return;
    try {
      session.view();
      HWoWProfileDiagnostics.capture(session, guid.value, clientBuild());
      setCurrentMap(session.report?.localPlayer?.map);
      if (trial || teleporter || flight) return;
    } catch (_) { /* A loading screen or replacement object needs fresh discovery. */ }
    const previousTrial = trial, previousFlight = flight, previousProbe = motionProbe;
    // Clear references first so callbacks from an old operation cannot replace a new controller.
    trial = null; teleporter = null; flight = null; motionProbe = null;
    connected = false;
    previousProbe?.cancel();
    previousTrial?.stop();
    previousFlight?.disable();
    if (connectClient()) void scanPlayer();
    if (trial || teleporter || flight) {
      update('Персонаж переподключён после перехода. Функции готовы.');
    } else {
      update('Ожидаю загрузки персонажа после перехода…');
      compatibilityStatus.textContent = 'Переподключение выполняется автоматически.';
    }
    setBusy(busy);
  }
  const recoveryTimer = automaticGuid ? setInterval(recoverPlayer, 1000) : null;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && motionProbe?.active) motionProbe.cancel();
    if (document.hidden && trial?.active) void trial.stop();
    if (document.hidden) disableFlight();
  });
  window.addEventListener('pagehide', () => {
    if (recoveryTimer !== null) clearInterval(recoveryTimer);
    if (motionProbe?.active) motionProbe.cancel();
    if (trial?.active) void trial.stop();
    if (disableFlight()) session.cancel();
  }, { once: true });
  if (automaticGuid) void autoConnect();
})();
