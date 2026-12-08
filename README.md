# H-WoW for Firefox and Chrome

**0.13.5.2 · experimental name-match edition.** English and Russian interface for the LastHavens and ShadoPan browser clients.

**Checked runtime names changed:** four extension-owned global properties and the panel DOM ID now use the Easter-egg names. Regression tests show no match for the known exact DOM/global-name checks. The generic `foreignTop` check still detects the panel; callback-identity checks, telemetry and persisted findings remain. Core game operations stay at the public 0.13.5 baseline, including all existing LastHavens features. This is not a full detection bypass or a new fix for ShadoPan connection failures.

**ShadoPan baseline notice:** the 0.13.5 implementation handles the known page layout with a pinned original `Module.nfTakeCheatAlert` callback. It leaves that callback and the Module pointer unchanged and replaces only the uniquely recognised EM_ASM reporting-bridge entry with a two-argument function returning zero, before runtime or panel injection. Older pages with a writable callback keep the empty-callback route. DOM/global checks can still queue findings in `localStorage.nfq`; H-WoW leaves that queue untouched, and a future page may send persisted findings as `p_`-prefixed tags if the original reporting path runs again. Other telemetry remains separate, and earlier reports cannot be retracted. This is not a guarantee of undetected use or compatibility with newer page layouts. The baseline validation was static and synthetic. **After updating or reloading the extension, fully refresh the game page before opening H-WoW.** A pinned hook left by an old Firefox extension context requires a fresh page.

| Game | WoW version | Automatic character detection |
| --- | --- | --- |
| [LastHavens](https://lasthavens.com/play) | WotLK 3.3.5 (12340) | Loader metadata + structure checks; layouts validated for `ad50558279` and `4deecfe216` |
| [ShadoPan](https://play.shadopan.com/) | MoP 5.4.8 (18414) | Public 0.13.5 baseline only; newest page locks are not adapted in this edition |

Features include running and flying speed 1.25–10×, flight, same-map XYZ teleport, automatic character detection and recovery after world transitions. The bundled teleport catalog includes **68 locations: 58 for WotLK and 57 for MoP**, with separate variants where the world changed. Search accepts English and Russian names. The list automatically shows destinations on the character's current map, including Pandaria on MoP, and refreshes after portals and transport. Maps without catalog entries show an empty list; manual XYZ entry remains available.

Both clients use a valid loader build identifier and fresh character-structure checks instead of a build-hash allowlist. LastHavens reads the loader's published game-thread metadata. ShadoPan accepts 6–64 lowercase hexadecimal build IDs and first tries own memory data properties in order: `window.nfMemory`, `window.wasmMemory`, `Module.wasmMemory`. Only after those paths does it consider the current non-configurable, non-enumerable `window.wasmMemory` accessor, whose getter must match the exact normalised `get(){returnv;}` source and have a function setter. Other getters, including Module getters, are not invoked. The returned value still passes the native WebAssembly.Memory type check. Paired ActivePlayer roots are checked at 4 KiB steps within ±64 KiB of their original addresses. Exactly one pair must pass the complete ownership proof in two stable observations. This covers the `+0x1000` relocation found in `3bc3d80ed`. Static comparison found that `13e5ee95a` changes only the nine-byte build label in the earlier Wasm binary, retaining the field layout; other metadata or object-layout changes can still require adaptation. The current accessor path has not been confirmed on a live account. Unconfirmed or ambiguous data leaves the connection unavailable.

## Install

Download the matching archive from [Releases](https://github.com/kolyanok/h-wow-firefox/releases/tag/v0.13.5.2).

**Firefox 109+**

1. Download `H-WoW-Firefox-0.13.5.2.zip`.
2. Open `about:debugging#/runtime/this-firefox` and select **Load Temporary Add-on…**.
3. Select the ZIP, or extract it and select `manifest.json`. Load it again after restarting Firefox.
4. Before saving points, set `extensions.webextensions.keepStorageOnUninstall` and `extensions.webextensions.keepUuidOnUninstall` to `true` in `about:config`. Reuse the same Firefox profile. Temporary removal at exit can otherwise erase storage. H-WoW already includes a stable add-on ID. [Mozilla guidance](https://extensionworkshop.com/documentation/develop/testing-persistent-and-restart-features/).

**Chrome 102+**

1. Download and extract `H-WoW-Chrome-0.13.5.2.zip`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked**, then choose the extracted folder containing `manifest.json`.
4. Pin H-WoW if desired. Use **Reload** on the extension card after replacing its files.

Before updating, land and disable speed and flight with their buttons, or use **Disable all** when available. In 0.13.5.2, hiding the panel keeps modes running. After replacing the files, reload the extension, **fully refresh the game page to create a new document**, then open H-WoW. Reloading the extension alone does not remove the previous non-configurable runtime globals or old panel names. Firefox's pinned hook from the previous extension context also requires a fresh page. Saved GUIDs, custom locations and their storage keys are unchanged. A saved installation marker recognises H-WoW's own pinned callback or bridge when reopening. An unknown, ambiguous or unmodifiable reporting bridge, an unknown locked callback or unavailable marker storage stops injection before the panel. A connection failure asks you to check that the game has loaded and the extension is up to date; the message does not identify a single cause.

## Use

Log into the game world, stand still without temporary speed effects, and click H-WoW in the browser's extensions menu. Supported builds connect automatically. Enable speed and flight with their buttons. Mouse clicks on action buttons return focus to the game, preserving game keyboard and clipboard input. Text fields in the panel retain normal editing behavior.

The compact panel is 300 pixels wide on desktop. Click **−** to minimize it to a small H-WoW button, or **×** to hide the interface completely. Speed, flight and the character connection stay active. Click the small H-WoW button or the browser's extension icon to reopen the same session; a healthy connection does not run another character search. **Disable all** turns off speed and flight while retaining the connection.

Switching browser tabs and hiding or minimizing the panel keep speed and flight enabled. Leaving or navigating away from the game page still attempts to turn off the modes. Browsers may throttle background timers.

Choose **EN** or **RU** in the header. The initial language follows the browser; the selected language is saved. Under **Teleport to XYZ**, search for a destination, select it and click **Use coordinates**, then **Teleport**. The catalog's map is detected automatically. Travel between continents using the game's regular transport.

Open **Custom locations** inside **Teleport to XYZ** to save your own destinations. Enter a name, then use **Save XYZ** for the values in the coordinate fields or **Save position** to read and save your character's current position. The current map is saved with the point. Custom locations use extension storage separately for LastHavens and ShadoPan and follow the current-map filter. Firefox temporary installations require the persistence setup above to retain data across restarts. User-entered names stay unchanged when switching languages.

**Delete location** removes a custom point or hides a built-in destination. **Undo deletion** restores the last removal during the current panel session. **Restore built-ins** unhides the standard destinations and keeps your custom points. Loading errors do not reset the saved catalog; use **Retry loading** to read it again. Saving and deleting locations affect the catalog; teleporting uses its separate button.

With automatic detection, the panel checks the current character about once per second while the game tab is active, including while its interface is minimized or hidden. Background checks may run less often because the browser controls timer scheduling. After a boat, zeppelin or portal transition, it waits for the world to load and reconnects. The selected multiplier is preserved. Re-enable speed and flight using their buttons after a transition.

Both supported clients read the current GUID from the game. If the world or LastHavens thread metadata is not ready, wait for it to load. Manual GUID entry remains a diagnostic fallback when automatic detection is unavailable, such as when a loader build identifier cannot be detected: run `/dump UnitGUID("player")`, paste the result, click **Connect**, then **Find character**. It does not bypass the fresh structure checks. Automatic map filtering requires automatic character detection; changed layouts require adaptation.

The catalog draws from the [native H-WoW list](https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json) and historical WotLK/MoP database coordinates. Locations from later expansions are excluded. Coordinates were checked against database sources; each destination has not been tested in a live game. Sources are recorded in `locations.js`.

Firefox gameplay support was checked in previous releases on both clients. See the release notes for this version's automated checks and live verification. Detailed controls and diagnostics are in [README.txt](README.txt), and changes are in [CHANGELOG.md](CHANGELOG.md).

## Development

Run `node --test tests/*.test.cjs` with Node on your PATH. Build both browser packages with Python 3.9+:

```sh
python3 scripts/package.py --output ../release-0.13.5.2
```

The script creates browser-specific ZIPs, unpacked folders and `SHA256SUMS.txt` outside the source repository. Chrome receives its own manifest and PNG icons.

---

## По-русски

**H-WoW 0.13.5.2** — экспериментальная версия с переименованными проверяемыми runtime-именами для настольных Firefox и Chrome. Основа — публичная 0.13.5. Доступны прежние функции LastHavens: ускорение бега и полёта 1,25–10×, полёт, телепорт по XYZ в пределах текущей карты, автоматическое определение персонажа и переподключение после транспорта и порталов.

**Переименованы проверяемые runtime-имена:** четыре глобальных свойства расширения и DOM ID панели теперь используют имена-пасхалки. Регрессионные тесты подтверждают отсутствие совпадений в известных точных проверках DOM/глобальных имён. Общая проверка `foreignTop` всё ещё обнаруживает панель; проверки идентичности callback, телеметрия и сохранённые находки остаются. Основные игровые операции сохранены на уровне публичной 0.13.5. Это не полный обход обнаружения и не новое исправление подключения ShadoPan.

**ShadoPan, поведение основы 0.13.5:** реализация распознаёт известную структуру страницы с закреплённым исходным callback `Module.nfTakeCheatAlert`. Он и указатель Module сохраняются, а до внедрения runtime и панели заменяется только однозначно распознанный элемент EM_ASM отправки функцией с двумя аргументами и результатом ноль. На прежних страницах с writable-callback сохраняется путь с пустым callback. Проверки DOM и глобальных объектов могут добавлять находки в `localStorage.nfq`; H-WoW не очищает очередь, и на будущей странице находки могут отправиться с префиксом `p_`, если исходный путь отправки снова заработает. Другая телеметрия остаётся отдельной; прежние сообщения не отзываются. Гарантии незаметности или совместимости с более новыми структурами страницы нет. Проверка основы была статической и синтетической. **После обновления или перезагрузки расширения полностью обновите игровую страницу и затем откройте H-WoW.** Для закреплённого обработчика прежнего контекста Firefox нужна новая страница.

**Установка Firefox:** скачайте `H-WoW-Firefox-0.13.5.2.zip`, откройте `about:debugging#/runtime/this-firefox`, нажмите **Загрузить временное дополнение…** и выберите ZIP либо `manifest.json` из распакованной папки. После перезапуска Firefox загрузите дополнение снова.

Перед сохранением точек установите в `about:config` значения `extensions.webextensions.keepStorageOnUninstall` и `extensions.webextensions.keepUuidOnUninstall` в `true`. Используйте тот же профиль Firefox. Удаление временного дополнения при выходе иначе может стереть данные. Постоянный ID дополнения уже указан. [Инструкция Mozilla](https://extensionworkshop.com/documentation/develop/testing-persistent-and-restart-features/).

**Установка Chrome:** скачайте и распакуйте `H-WoW-Chrome-0.13.5.2.zip`, откройте `chrome://extensions`, включите **Режим разработчика**, нажмите **Загрузить распакованное расширение** и выберите папку с `manifest.json`. После замены файлов нажмите кнопку обновления на карточке расширения.

Перед обновлением приземлитесь и выключите скорость и полёт отдельными кнопками либо кнопкой **Выключить всё**, если она доступна. В версии 0.13.5.2 скрытие панели сохраняет работу режимов. После замены файлов перезагрузите расширение, **полностью обновите игровую страницу для создания нового документа** и затем откройте H-WoW. Одна перезагрузка расширения не удаляет прежние non-configurable глобальные свойства runtime и старые имена панели. Закреплённому обработчику прежнего контекста Firefox тоже нужна новая страница. Сохранённые GUID, свои точки и ключи их хранилища не изменились. Метка установки позволяет узнать собственный закреплённый callback или bridge при повторном открытии. Неизвестный, неоднозначный или недоступный для изменения bridge отправки, неизвестный заблокированный callback или недоступное хранилище метки останавливают внедрение до панели. При ошибке подключения сообщение предлагает проверить загрузку игры и актуальность расширения, но не определяет единственную причину.

Войдите персонажем в мир, остановитесь без временных ускорений и откройте H-WoW через меню расширений. LastHavens определяет персонажа по метаданным текущего загрузчика и проверяет структуру WotLK; структура сверена для `ad50558279` и `4deecfe216`. ShadoPan использует проверяемую цепочку ActivePlayer: для `3bc3d80ed` статически подтверждены прежние поля и сдвиг глобальных указателей на `+0x1000`; в Wasm `13e5ee95a` относительно этой сборки изменена только метка сборки из девяти байт. Проверки в живой игре не было. Ускорение и полёт включаются отдельными кнопками. После клика мышью по кнопкам действий фокус возвращается игре, чтобы продолжали работать клавиши и вставка из буфера. В полях панели сохраняется обычное редактирование текста.

Автопоиск обоих клиентов больше не ограничен списком хешей сборок. ShadoPan принимает ID из 6–64 строчных hex-символов и сначала проверяет собственные свойства данных в порядке `window.nfMemory`, `window.wasmMemory`, `Module.wasmMemory`. Только после этих путей допускается текущий non-configurable/non-enumerable accessor `window.wasmMemory` с точным нормализованным исходником геттера `get(){returnv;}` и setter-функцией. Другие геттеры, в том числе Module, не вызываются; результат проходит нативную проверку типа WebAssembly.Memory. Пары глобальных указателей проверяются с шагом 4 КиБ в пределах ±64 КиБ от исходных адресов; полная проверка владения должна подтвердить ровно одну пару в двух стабильных снимках. Другие изменения метаданных или полей объекта могут потребовать адаптации. Текущий accessor на живом аккаунте не проверялся. Неподтверждённые и неоднозначные данные отклоняются.

Панель стала компактнее: её ширина на настольном экране — 300 пикселей. Кнопка **−** сворачивает её в маленькую кнопку H-WoW, а **×** полностью скрывает интерфейс. Ускорение, полёт и подключение к персонажу продолжают работать. Откройте ту же сессию маленькой кнопкой H-WoW или значком расширения: исправное подключение не запускает повторный поиск. **Выключить всё** отключает скорость и полёт, сохраняя подключение.

Переключение вкладок браузера, скрытие и сворачивание панели сохраняют ускорение и полёт. Уход с игровой страницы или переход по другому адресу по-прежнему пытается выключить режимы. Браузер может замедлять фоновые таймеры.

Язык **RU/EN** переключается в заголовке и запоминается. В каталоге **68 точек: 58 для WotLK и 57 для MoP**. Точки отфильтрованы по дополнению и текущей карте, названия ищутся на русском и английском. После смены карты список обновляется автоматически. Раскройте **Телепорт по XYZ**, найдите точку, нажмите **Подставить координаты**, затем **Телепорт**. Переход между континентами выполняется обычным транспортом. Если готовых точек на карте нет, остаётся ручной ввод XYZ.

Внутри **Телепорт по XYZ** раскройте **Свои точки**. Введите название и нажмите **Сохранить XYZ**, чтобы сохранить значения полей координат, либо **Сохранить позицию**, чтобы заново прочитать и сохранить текущую позицию персонажа. Вместе с точкой сохраняется текущая карта. Свои точки хранятся отдельно для LastHavens и ShadoPan и учитывают фильтр карты. Для сохранения данных временного дополнения после перезапуска Firefox нужны настройки выше. Пользовательские названия не переводятся при смене языка.

**Удалить точку** удаляет свою точку или скрывает стандартную. **Вернуть удалённую** отменяет последнее удаление в текущей сессии панели. **Вернуть стандартные** возвращает скрытые стандартные точки, сохраняя свои. Ошибка загрузки не сбрасывает сохранённый каталог: нажмите **Повторить загрузку**. Сохранение и удаление меняют каталог; телепорт запускается отдельной кнопкой.

После корабля, дирижабля или портала панель дожидается загрузки мира и заново определяет персонажа. В активной игровой вкладке проверка выполняется примерно раз в секунду, в том числе при свёрнутой или скрытой панели. В фоне браузер может запускать проверки реже. Множитель скорости сохраняется; ускорение и полёт после перехода включаются кнопками.

Оба клиента читают GUID текущего персонажа из игры. Если мир или метаданные потоков LastHavens ещё не готовы, дождитесь загрузки. Ручной GUID остаётся диагностическим запасным вариантом, когда автопоиск недоступен, например не определён идентификатор сборки загрузчика: выполните `/dump UnitGUID("player")`, вставьте результат, нажмите **Подключиться**, затем **Найти персонажа**. Это не отменяет проверку структуры. Автофильтр карты требует автоматического определения персонажа; изменённая структура требует адаптации расширения.

За основу расширенного каталога взят [список обычного H-WoW](https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json). Оставлены места WotLK/MoP, для изменённых городов используются отдельные варианты. Координаты сопоставлены с историческими базами; каждая точка отдельно в живой игре не проверялась.
