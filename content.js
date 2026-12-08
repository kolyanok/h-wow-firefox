(() => {
  'use strict';
  const site = globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current();
  if (!site) return;
  if (globalThis.__addMeToAnticheatIfYouLoveHitler) { globalThis.__addMeToAnticheatIfYouLoveHitler.show(); return; }
  if (!globalThis.PatchMeIfYouAreANazi) throw new Error('Не загружен модуль подключения.');

  const session = new PatchMeIfYouAreANazi.Session();
  const browserName = BlockMeIfYouAreANazi.browserName;
  const storage = BlockMeIfYouAreANazi.storage.local;
  const catalogStore = HWoWCustomLocationStore.create(storage, `hwowLocations.${site.id}`);
  const automaticGuid = HWoWLocalPlayer.supports(site.profileId, AddMeToYourAnticheatIfYouLoveHitler.build(document, site));
  document.getElementById('patch-me-if-you-are-a-nazi')?.remove();
  const host = document.createElement('div');
  host.id = 'patch-me-if-you-are-a-nazi';
  host.style.cssText = 'all:initial!important;position:fixed!important;top:12px!important;right:12px!important;z-index:2147483647!important;';
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { color-scheme:dark; } * {box-sizing:border-box} [hidden]{display:none!important}
    .panel{width:min(300px,calc(100vw - 24px));max-height:min(560px,calc(100vh - 24px));overflow:auto;padding:12px;border:1px solid #4d483b;border-radius:12px;background:#191a1e;color:#f6f3e9;box-shadow:0 12px 40px #0009;font:12.5px/1.35 system-ui,sans-serif}
    header{display:flex;align-items:center;gap:5px;position:sticky;top:0;background:#191a1e;z-index:1} h1{flex:1;font-size:18px;letter-spacing:-.5px;white-space:nowrap;margin:0} .gold{color:#f6be55}
    .tag{font:600 9px/1.3 system-ui;letter-spacing:.7px;color:#e1b25d;text-transform:uppercase;margin:4px 0 9px}
    h2{font-size:13px;margin:0 0 5px} p{margin:6px 0;color:#c6c4be} .hint{font-size:11px;color:#979993}
    .box{padding:10px;background:#25262b;border:1px solid #393a40;border-radius:9px;margin:8px 0}
    button,input,textarea,select{font:inherit;color:inherit;border:1px solid #505157;border-radius:6px;background:#303137;padding:7px 8px} select{width:100%;margin-top:6px;min-width:0}
    button{cursor:pointer} button:hover{background:#44454d} button:disabled{opacity:.45;cursor:default} button.primary{background:#deb054;border-color:#deb054;color:#201b12;font-weight:650} button.primary:hover{background:#f2c573}
    button.window-control{width:23px;height:25px;padding:0;border:0;font-size:21px;background:none;color:#bbb} button.window-control:hover{background:#44454d} .row{display:flex;gap:6px;margin-top:7px}.row>*{flex:1} input{width:100%;font:11px ui-monospace,monospace;margin-top:6px}
    label{font-size:11px;color:#c6c4be} code{font:10px ui-monospace,monospace;user-select:all;display:block;padding:6px;background:#111217;border-radius:5px;overflow-wrap:anywhere}
    #status{font-size:12px;white-space:pre-line} #status[data-error=true],.catalog-status[data-error=true]{color:#ffb1a2} textarea{width:100%;height:110px;resize:vertical;font:10px/1.4 ui-monospace,monospace;margin-top:6px} details summary{cursor:pointer;color:#c6c4be;font-size:11px}
    .multiplier{font-size:28px;font-weight:650;letter-spacing:-1px;line-height:1.1;margin:7px 0;color:#f6be55}.presets{gap:3px}.presets button{padding:5px 2px;font-size:10px}.presets button[aria-pressed=true]{color:#201b12;background:#deb054;border-color:#deb054} .language{width:43px;margin:0;padding:4px 2px;font-size:11px} input[type=range]{accent-color:#deb054;padding:0;margin:7px 0 0}
    .mode-actions{display:flex;align-items:center;gap:8px;margin-top:8px}.mode-actions .hint{margin:0}.stop-all{flex:none;font-size:11px}
    .mini{font:600 12px/1.2 system-ui,sans-serif;padding:9px 11px;white-space:nowrap;color:#f6f3e9;border:1px solid #4d483b;border-radius:10px;background:#191a1e;box-shadow:0 6px 24px #0008}.mini[data-active=true]{color:#f6be55;border-color:#b88c3c}

  `;
  root.append(style);
  function el(tag, text, parent, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    (parent || root).append(node); return node;
  }
  const mini = el('button', 'H-WoW', root, 'mini');
  mini.hidden = true;
  mini.setAttribute('aria-label', 'Развернуть панель');
  mini.title = 'Развернуть панель';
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
  const minimize = el('button', '−', header, 'window-control minimize');
  minimize.setAttribute('aria-label', 'Свернуть панель'); minimize.title = 'Свернуть панель';
  const close = el('button', '×', header, 'window-control close');
  close.setAttribute('aria-label', 'Скрыть панель'); close.title = 'Скрыть панель';
  el('div', `${site.title} / 0.13.5.2`, panel, 'tag');
  const buildStatus = el('p', 'Сборка клиента: определяю…', panel, 'hint');
  const compatibilityStatus = el('p', 'Автопроверка совместимости — после поиска персонажа.', panel, 'hint');
  const status = el('p', 'Проверь доступ к памяти открытого клиента.', panel); status.id = 'status'; status.setAttribute('role', 'status');
  const connection = el('details', '', panel, 'box'); connection.open = true;
  const connectionSummary = el('summary', 'Подключение к игре', connection);
  connection.append(buildStatus, compatibilityStatus);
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
  locationInfo.setAttribute('data-hwow-no-i18n', '');
  const locationActions = el('div', '', teleportBox, 'row');
  const fillLocation = el('button', 'Подставить координаты', locationActions);
  const deleteLocation = el('button', 'Удалить точку', locationActions, 'delete-location');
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
  const customEditor = el('details', '', teleportBox, 'custom-editor');
  el('summary', 'Свои точки', customEditor);
  const customNameLabel = el('label', 'Название точки', customEditor);
  const customName = el('input', '', customNameLabel, 'custom-name');
  customName.type = 'text'; customName.maxLength = 80; customName.placeholder = 'Например: Место для рыбалки';
  customName.setAttribute('aria-label', 'Название точки');
  const saveActions = el('div', '', customEditor, 'row');
  const saveCustom = el('button', 'Сохранить XYZ', saveActions, 'save-custom');
  const saveCurrent = el('button', 'Сохранить позицию', saveActions, 'save-current');
  el('p', 'Название и карта сохраняются вместе с координатами.', customEditor, 'hint');
  const restoreActions = el('div', '', customEditor, 'row');
  const undoLocation = el('button', 'Вернуть удалённую', restoreActions, 'undo-location');
  const restoreDefaults = el('button', 'Вернуть стандартные', restoreActions, 'restore-defaults');
  restoreDefaults.title = 'Вернуть удалённые стандартные точки';
  const catalogStatus = el('p', 'Загружаю свои точки…', customEditor, 'hint catalog-status');
  catalogStatus.setAttribute('role', 'status');
  const retryCatalog = el('button', 'Повторить загрузку', customEditor, 'retry-catalog'); retryCatalog.hidden = true;
  el('p', 'Свои точки сохраняются отдельно для LastHavens и ShadoPan.', customEditor, 'hint');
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
  el('p', 'Поиск и диагностика только читают память. Игровые функции запускаются отдельными кнопками.', details, 'hint');
  const modeActions = el('div', '', panel, 'mode-actions');
  const stopAll = el('button', 'Выключить всё', modeActions, 'stop-all');
  el('p', 'Скрытие панели не выключает функции.', modeActions, 'hint');
  let busy = false, connected = false, canCalibrate = false, hasFirst = false, clipboardBusy = false;
  let guidTouched = false;
  let connectedGuid = null;
  let modesStopping = false;
  let currentMap = null;
  let customState = HWoWCustomLocations.empty;
  let catalogReady = false, catalogBusy = false, lastRemoved = null;
  let visibleLocations = [];
  let trial = null;
  let teleporter = null, motionProbe = null, flight = null;
  function clientBuild() {
    return AddMeToYourAnticheatIfYouLoveHitler.build(document, site);
  }
  buildStatus.textContent = `Сборка клиента: ${clientBuild() || 'не определена'}`;
  const update = (message, error = false) => { status.textContent = message; status.dataset.error = String(error); };
  function renderMini() {
    const modes = [trial?.active ? multiplierText.textContent : '', flight?.active ? '✈' : ''].filter(Boolean);
    mini.textContent = ['H-WoW', ...modes].join(' · ');
    mini.dataset.active = String(Boolean(modes.length));
  }
  const setBusy = state => {
    busy = state;
    const running = !!trial?.active;
    const probing = !!motionProbe?.active;
    const flying = !!flight?.active;
    const locked = state || running || probing || flying || clipboardBusy || modesStopping;
    connect.disabled = locked; scan.disabled = locked || !connected;
    stop.disabled = !state || probing; guid.disabled = locked || clipboardBusy; angle.disabled = locked;
    pasteGuid.disabled = locked || clipboardBusy; forgetGuid.disabled = locked || clipboardBusy;
    capture.disabled = locked || !canCalibrate; verify.disabled = locked || !canCalibrate || !hasFirst;
    startTrial.disabled = state || running || probing || clipboardBusy || modesStopping || !trial; stopTrial.disabled = !running || modesStopping;
    speedRange.disabled = state || running || probing || clipboardBusy || modesStopping;
    for (const {button} of presetButtons) button.disabled = state || running || probing || clipboardBusy || modesStopping;
    startFlight.disabled = state || probing || flying || clipboardBusy || modesStopping || !flight;
    stopFlight.disabled = !flying || modesStopping;
    probeStart.disabled = locked || !session.report?.profileSnapshot; probeStop.disabled = !probing;
    profileSnapshot.disabled = locked || !session.report?.complete || !session.report?.guidProvided;
    readPosition.disabled = state || probing || clipboardBusy || modesStopping || !teleporter;
    movePosition.disabled = state || probing || clipboardBusy || modesStopping || !teleporter;
    for (const input of Object.values(coordinates)) input.disabled = state || probing || clipboardBusy || modesStopping || !teleporter;
    stopAll.disabled = state || clipboardBusy || modesStopping || (!running && !flying);
    renderMini();
    fillLocation.disabled = state || probing || clipboardBusy || modesStopping || catalogBusy || !catalogReady || !teleporter || !locationList.value;
    const catalogLocked = state || probing || clipboardBusy || modesStopping || catalogBusy || !catalogReady;
    locationList.disabled = catalogBusy || !catalogReady; locationSearch.disabled = catalogBusy || !catalogReady;
    customName.disabled = catalogLocked;
    saveCustom.disabled = catalogLocked || !teleporter || currentMap === null || !customName.value.trim();
    saveCurrent.disabled = saveCustom.disabled;
    deleteLocation.disabled = catalogLocked || !selectedLocation();
    undoLocation.disabled = catalogLocked || !lastRemoved;
    restoreDefaults.disabled = catalogLocked || !customState.hiddenBuiltins.length;
    retryCatalog.disabled = catalogBusy;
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
      HWoWI18n.t(currentMap === null ? 'Автофильтр станет доступен после подключения к персонажу.' :
      locationSearch.value.trim() ? 'Точки не найдены.' : 'Нет точек для текущей карты.');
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
    visibleLocations = HWoWCustomLocations.filter(customState, site.profileId, currentMap, locationSearch.value);
    for (const item of visibleLocations) {
      const option = el('option', localized(item, 'name'), locationList); option.value = item.id;
      option.setAttribute('data-hwow-no-i18n', '');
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
  function catalogMessage(message, error = false) {
    catalogStatus.textContent = message;
    catalogStatus.dataset.error = String(error);
  }
  async function loadCatalog(quiet = false) {
    if (catalogBusy) return;
    const wasReady = catalogReady;
    catalogBusy = true; retryCatalog.hidden = true; setBusy(busy);
    if (!quiet || !wasReady) catalogMessage('Загружаю свои точки…');
    try {
      const next = await catalogStore.load();
      customState = next; catalogReady = true;
      renderLocations();
      if (!quiet || !wasReady) catalogMessage('Свои точки загружены.');
    } catch (error) {
      catalogReady = false; retryCatalog.hidden = false; customEditor.open = true;
      catalogMessage(error.message || 'Каталог не загружен. Повтори загрузку.', true);
    } finally { catalogBusy = false; setBusy(busy); }
  }
  async function changeCatalog(change, message, after) {
    if (catalogBusy || !catalogReady) return false;
    catalogBusy = true; setBusy(busy); catalogMessage('Сохраняю каталог…');
    try {
      const next = await change();
      customState = next;
      renderLocations();
      const resultMessage = after?.(next);
      catalogMessage(resultMessage || message);
      return true;
    } catch (error) {
      catalogMessage(error.message || 'Каталог не загружен. Повтори загрузку.', true);
      return false;
    } finally { catalogBusy = false; setBusy(busy); }
  }
  function coordinateInput() {
    if (Object.values(coordinates).some(input => !input.value.trim())) throw new Error('Заполни X, Y и Z.');
    return Object.fromEntries(Object.entries(coordinates).map(([axis, input]) => [axis, Number(input.value)]));
  }
  async function savePoint(useCurrentPosition) {
    if (catalogBusy || !catalogReady || busy || clipboardBusy || modesStopping || motionProbe?.active || !teleporter) return;
    try {
      const enteredName = customName.value;
      if (!enteredName.trim()) throw new Error('Введи название точки.');
      session.view();
      const map = session.report?.localPlayer?.map;
      if (!Number.isInteger(map) || map < 0 || map !== currentMap)
        throw new Error('Сначала подключись к персонажу и дождись определения карты.');
      const position = useCurrentPosition ? teleporter.readPosition() : coordinateInput();
      const point = HWoWCustomLocations.createPoint({ name: enteredName, map,
        x: position.x, y: position.y, z: position.z });
      await changeCatalog(() => catalogStore.add(point), 'Своя точка сохранена.', () => {
        if (customName.value === enteredName) customName.value = '';
        if (visibleLocations.some(item => item.id === point.id)) {
          locationList.value = point.id; showLocationInfo();
          return 'Своя точка сохранена.';
        }
        return 'Сохранено. Точка скрыта текущим фильтром.';
      });
    } catch (error) { catalogMessage(error.message, true); setBusy(busy); }
  }
  customName.addEventListener('input', () => setBusy(busy));
  saveCustom.addEventListener('click', event => { if (event.isTrusted) void savePoint(false); });
  saveCurrent.addEventListener('click', event => { if (event.isTrusted) void savePoint(true); });
  deleteLocation.addEventListener('click', event => {
    if (!event.isTrusted || deleteLocation.disabled) return;
    const item = selectedLocation(); if (!item) return;
    let removed;
    void changeCatalog(async () => {
      const result = await catalogStore.remove(item.id);
      removed = result.removed;
      return result.state;
    }, 'Точка удалена.', () => { if (removed != null) lastRemoved = removed; customEditor.open = true; });
  });
  undoLocation.addEventListener('click', event => {
    if (!event.isTrusted || undoLocation.disabled || !lastRemoved) return;
    const removed = lastRemoved;
    void changeCatalog(() => catalogStore.restore(removed), 'Удалённая точка возвращена.', () => {
      if (lastRemoved === removed) lastRemoved = null;
      const id = typeof removed === 'string' ? removed : removed.id;
      if (visibleLocations.some(item => item.id === id)) { locationList.value = id; showLocationInfo(); }
    });
  });
  restoreDefaults.addEventListener('click', event => {
    if (!event.isTrusted || restoreDefaults.disabled) return;
    void changeCatalog(() => catalogStore.restoreBuiltins(), 'Стандартные точки возвращены.', () => {
      if (typeof lastRemoved === 'string') lastRemoved = null;
    });
  });
  retryCatalog.addEventListener('click', event => { if (event.isTrusted) void loadCatalog(); });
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
  void loadCatalog();
  function connectClient() {
    if (busy || clipboardBusy || trial?.active || flight?.active || motionProbe?.active) return false;
    trial = null; teleporter = null; motionProbe = null; flight = null;
    setCurrentMap(null);
    trialStatus.textContent = 'Сначала найди персонажа по GUID.';
    flightStatus.textContent = 'Сначала найди персонажа.';
    compatibilityStatus.textContent = 'Автопроверка совместимости — после поиска персонажа.';
    canCalibrate = false; hasFirst = false; connectedGuid = null;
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
      connectedGuid = guid.value;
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
  function hasControllers() { return Boolean(trial || teleporter || flight); }
  async function autoConnect() {
    if ((!automaticGuid && !guid.value.trim()) || document.hidden || busy || clipboardBusy ||
        modesStopping || hasControllers() || motionProbe?.active) return;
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
    renderMini();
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
  // Panel visibility never changes ownership of game controllers or the session.
  function setPanelMode(mode) {
    panel.hidden = mode !== 'expanded';
    mini.hidden = mode !== 'minimized';
    host.style.setProperty('display', mode === 'hidden' ? 'none' : 'block', 'important');
    renderMini();
    if (mode !== 'expanded') panelInput.focusGame();
  }
  function showPanel() {
    setPanelMode('expanded');
    void loadCatalog(true);
    if (busy || clipboardBusy || modesStopping) return;
    if (automaticGuid) { recoverPlayer(); return; }
    if (hasControllers()) {
      try {
        session.view();
        HWoWProfileDiagnostics.capture(session, connectedGuid || guid.value, clientBuild());
      } catch (error) { update(error.message, true); }
      setBusy(busy);
      return;
    }
    void autoConnect();
  }
  minimize.addEventListener('click', event => { if (event.isTrusted) setPanelMode('minimized'); });
  close.addEventListener('click', event => { if (event.isTrusted) setPanelMode('hidden'); });
  mini.addEventListener('click', event => { if (event.isTrusted) showPanel(); });
  stopAll.addEventListener('click', async event => {
    if (!event.isTrusted || modesStopping || stopAll.disabled) return;
    const previousTrial = trial, previousFlight = flight;
    modesStopping = true; setBusy(busy);
    try {
      if (previousTrial?.active) await previousTrial.stop();
      if (flight === previousFlight && !disableFlight())
        update('Полёт ещё активен. Остановись и повтори «Выключить полёт».', true);
    } catch (error) { update(error.message, true); }
    finally { modesStopping = false; setBusy(busy); }
  });
  const panelInput = HWoWPanelInput.bind(root, { canvas: () => document.getElementById('canvas') || document.querySelector('canvas') });
  // Panel keys must not become movement commands. No listeners outside the panel.
  for (const event of ['keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'click', 'wheel', 'paste', 'copy', 'cut', 'contextmenu'])
    root.addEventListener(event, evt => evt.stopPropagation());
  document.documentElement.append(host);
  globalThis.__addMeToAnticheatIfYouLoveHitler = { show: showPanel };
  function recoverPlayer() {
    if (!automaticGuid || document.hidden || !host.isConnected || busy || clipboardBusy || modesStopping) return;
    try {
      session.view();
      HWoWProfileDiagnostics.capture(session, connectedGuid || guid.value, clientBuild());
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
    // Backgrounding a tab keeps active modes and their own ownership monitors.
    if (document.hidden && motionProbe?.active) motionProbe.cancel();
    if (!document.hidden) recoverPlayer();
  });
  window.addEventListener('pagehide', () => {
    if (recoveryTimer !== null) clearInterval(recoveryTimer);
    if (motionProbe?.active) motionProbe.cancel();
    if (trial?.active) void trial.stop();
    if (disableFlight()) session.cancel();
  }, { once: true });
  if (automaticGuid) void autoConnect();
})();
