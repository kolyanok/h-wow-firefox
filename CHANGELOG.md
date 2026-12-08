# Changelog

## 0.13.5.2

Experimental name-match edition based on the public 0.13.5 game behavior.

- Renamed four extension-owned runtime global properties and the panel DOM ID to the Easter-egg names, while retaining the internal helper/callback names from 0.13.5.1. The ShadoPan API name `Module.nfTakeCheatAlert` is unchanged.
- Added regression coverage showing that the known exact DOM/global-name checks no longer match those names. The generic `foreignTop` panel check, callback-identity checks, telemetry and persisted reporting queues remain; this is not a full detection bypass or a new ShadoPan connection fix.
- Retained core game operations and all existing LastHavens features from 0.13.5. Storage keys, saved GUIDs and custom locations are unchanged.
- A full game-page reload after extension reload is required to create a new document. Hot reloading the extension does not remove previously installed non-configurable globals or old panel names.

По-русски:

Экспериментальная версия новых проверяемых имён с игровым поведением публичной 0.13.5.

- Четыре глобальных свойства runtime расширения и DOM ID панели переименованы в имена-пасхалки; внутренние имена helper/callback из 0.13.5.1 сохранены. Имя API ShadoPan `Module.nfTakeCheatAlert` не менялось.
- Добавлена регрессия отсутствия совпадений известных точных проверок DOM/глобальных имён. Общая проверка панели `foreignTop`, проверки идентичности callback, телеметрия и сохранённые очереди отправки остаются; это не полный обход обнаружения и не новое исправление подключения ShadoPan.
- Сохранены основные игровые операции и все прежние функции LastHavens из 0.13.5. Ключи хранилища, сохранённые GUID и свои точки не изменились.
- После перезагрузки расширения требуется полностью обновить игровую страницу для создания нового документа. Горячая перезагрузка расширения не удаляет ранее установленные non-configurable глобальные свойства и старые имена панели.

## 0.13.5.1

Experimental naming edition based on the public 0.13.5 release.

- Renamed internal helper/callback functions and added a source-code Easter egg. These are cosmetic changes only; game behavior remains the 0.13.5 baseline.
- Retained all existing LastHavens features, checks and controls. Browser permissions, stored preferences and minimum browser versions are unchanged.
- Added no compatibility or stealth functionality. The newest ShadoPan locks are not adapted by this edition; it is not a fix for the current ShadoPan client.

По-русски:

Экспериментальная версия с изменёнными названиями на основе публичной 0.13.5.

- Переименованы внутренние helper/callback функции и добавлена пасхалка в исходниках. Изменения только косметические; игровое поведение осталось на уровне 0.13.5.
- Сохранены все прежние функции, проверки и управление LastHavens. Разрешения браузера, сохранённые настройки и минимальные версии браузеров не изменились.
- Новых возможностей совместимости или скрытности нет. Последние ограничения ShadoPan эта версия не адаптирует и исправлением текущего клиента не является.

## 0.13.5

- Adapted ShadoPan preflight for pages that pin the original `Module.nfTakeCheatAlert` callback and Module pointer. A bounded normalised function-source fingerprint must identify exactly one known EM_ASM reporting bridge in the own `ASM_CONSTS` table. Only that entry is replaced with a two-argument callback returning zero; the original Module callback and pointer are retained. Earlier pages with a writable callback keep the existing route.
- A saved installation marker recognises H-WoW's own pinned bridge when reopening. Unknown, ambiguous or unmodifiable bridge entries stop injection before the panel. The failure message asks you to check that the game has loaded and the extension is up to date; it also covers storage/unloaded-page errors and does not diagnose a single cause.
- Memory access first tries own data properties in order: `nfMemory`, global `wasmMemory`, then `Module.wasmMemory`. After these paths, narrow recognition permits the current non-configurable/non-enumerable global getter with exact normalised source `get(){returnv;}` and a function setter. Only that getter may be invoked, followed by the native WebAssembly.Memory type check; Module getters remain uncalled. LastHavens ownership and layout checks are unchanged.
- DOM/global detection, persisted `localStorage.nfq` findings and other telemetry remain outside this change. The queue is not cleared and may be reported later through the original path. No broad undetectability claim is made. Validation is static and synthetic, without current-account injection or gameplay writes.
- Browser permissions, minimum versions and saved catalog format are unchanged. Reload the extension and fully refresh the game page before opening H-WoW; a pinned hook from an old Firefox extension context requires a fresh page.

По-русски:

- Проверка ShadoPan до внедрения адаптирована к страницам с закреплёнными исходным callback `Module.nfTakeCheatAlert` и указателем Module. Ограниченная проверка нормализованного исходника функции должна однозначно распознать известный EM_ASM bridge отправки в собственной таблице `ASM_CONSTS`. Только этот элемент заменяется callback с двумя аргументами и результатом ноль; исходный callback Module и указатель сохраняются. Прежние страницы с writable-callback используют существующий путь.
- Сохранённая метка установки позволяет узнать собственный закреплённый bridge при повторном открытии. Неизвестный, неоднозначный или недоступный для изменения элемент останавливает внедрение до панели. Сообщение предлагает проверить загрузку игры и актуальность расширения; оно также покрывает ошибки хранилища/незагруженной страницы и не определяет единственную причину.
- Сначала проверяются собственные свойства данных в порядке `nfMemory`, глобального `wasmMemory` и `Module.wasmMemory`. После этих путей допускается узкое распознавание текущего non-configurable/non-enumerable геттера с точным нормализованным исходником `get(){returnv;}` и setter-функцией. Вызывается только этот геттер с последующей нативной проверкой типа WebAssembly.Memory; геттеры Module не вызываются. Проверки владения и структуры LastHavens не изменились.
- Проверки DOM/глобальных объектов, сохранённые находки `localStorage.nfq` и другая телеметрия не затрагиваются. Очередь не очищается и позднее может отправиться через исходный путь. Общая незаметность не заявляется. Проверка статическая и синтетическая, без внедрения на текущем аккаунте и записи игровых значений.
- Разрешения, минимальные версии браузеров и формат каталога не изменились. Перезагрузи расширение и полностью обнови игровую страницу до открытия H-WoW; закреплённому обработчику прежнего контекста Firefox нужна новая страница.

## 0.13.4

- ShadoPan now reads own memory data properties in order: legacy `window.nfMemory`, classic-script `window.wasmMemory`, then `Module.wasmMemory`. This avoids Module memory getter traps while retaining native memory-type and character-ownership checks.
- Hardened the empty `Module.nfTakeCheatAlert` callback as a non-writable, non-configurable property, retaining its enumerable flag. This prevents the current page's one-second restoration loop from replacing that callback. A stored installation marker recognises H-WoW's own locked callback when reopening; unknown read-only/locked callbacks or marker-storage errors block initial injection.
- The page still detects replacement, queues `alert_hook`, and persists unsent tags in `localStorage.nfq`. H-WoW does not clear that queue. Findings may be sent later as `p_`-prefixed tags if the original callback runs again; other telemetry and earlier reports remain unaffected. Undetected use is not guaranteed.
- Added regressions for both Firefox's wrapped page and Chrome MAIN and a model of the latest restoration/reporting pipeline. Validation remains static and synthetic, without current-account injection or gameplay writes.
- Static comparison of `13e5ee95a` and `3bc3d80ed` Wasm found only a nine-byte build-label change, with the field layout retained. Validation is static and synthetic; the native global-memory path and gameplay on the current build have not been verified on a live account.
- Browser permissions, minimum browser versions and saved catalog format are unchanged. Extension storage additionally holds the `hwowClientGuardToken` installation marker for callback recognition. Full extension reload followed by full game-page refresh is required: Firefox's immutable callback from an old extension context cannot be repaired on the same page.

По-русски:

- ShadoPan читает собственные свойства данных памяти в порядке прежнего `window.nfMemory`, глобального `window.wasmMemory` классического скрипта и `Module.wasmMemory`. Геттеры памяти Module не вызываются; нативная проверка типа и проверки владения персонажем сохранены.
- Пустой callback `Module.nfTakeCheatAlert` теперь устанавливается без возможности записи и повторного определения, с сохранением enumerable-флага. Это не даёт текущему циклу восстановления страницы раз в секунду заменить callback. Сохранённая метка установки позволяет узнать собственный заблокированный callback при повторном открытии; неизвестный read-only/заблокированный callback или ошибка хранилища метки останавливают первое внедрение.
- Страница всё ещё замечает замену, добавляет `alert_hook` и сохраняет неотправленные теги в `localStorage.nfq`. H-WoW не очищает эту очередь. Находки могут отправиться позднее с префиксом `p_`, если исходный callback снова заработает; другая телеметрия и прежние сообщения не затрагиваются. Гарантии незаметности нет.
- Добавлены регрессии для wrapped-страницы Firefox и Chrome MAIN и модель последней цепочки восстановления/отправки. Проверка статическая и синтетическая, без внедрения на текущем аккаунте и записи игровых значений.
- Статическое сравнение Wasm `13e5ee95a` и `3bc3d80ed` показало только изменение метки сборки из девяти байт при прежних полях. Проверка статическая и синтетическая; глобальный источник памяти и игровые функции текущей сборки на живом аккаунте не проверялись.
- Разрешения, минимальные версии браузеров и формат каталога не изменились. В хранилище расширения дополнительно сохраняется метка установки `hwowClientGuardToken` для распознавания callback. После полной перезагрузки расширения требуется полное обновление игровой страницы: неизменяемый callback прежнего контекста Firefox нельзя исправить на той же странице.

## 0.13.3

- Before any H-WoW runtime or panel injection on the exact ShadoPan HTTPS game page, replace the known own writable `Module.nfTakeCheatAlert` reporting function with a callback returning an empty string. The Module object and property descriptor flags are retained; Firefox uses an exported callback without a named page global.
- Older clients without that export continue normally. Missing Module, accessor/read-only properties and malformed exports stop runtime injection and show an extension error badge.
- The lexical detector can still queue findings locally, but the replaced callback no longer drains or reports them. Other detection/telemetry and already-sent reports are unaffected; undetected use is not guaranteed.
- Retained the ShadoPan compatibility fixes from 0.13.2. Refresh the game page after updating or reloading the extension before reopening H-WoW, including to clear callbacks from a previous Firefox context. No live-account testing is claimed.

По-русски:

- Перед внедрением runtime и панели H-WoW на точной HTTPS-странице ShadoPan известная собственная writable-функция `Module.nfTakeCheatAlert` заменяется callback с результатом в виде пустой строки. Объект Module и флаги дескриптора свойства сохраняются; Firefox использует экспортированный callback без именованного глобального свойства страницы.
- Старые клиенты без этого экспорта продолжают работу. Отсутствующий Module, accessor/read-only свойства и некорректные экспорты останавливают внедрение runtime и показывают ошибку на значке расширения.
- Лексический детектор может продолжать добавлять находки в локальную очередь, но заменённый callback больше не забирает и не отправляет их. Другие проверки/телеметрия и ранее отправленные сообщения не затрагиваются; гарантии незаметности нет.
- Сохранены исправления совместимости ShadoPan из 0.13.2. После обновления или перезагрузки расширения обнови игровую страницу и затем открой H-WoW, в том числе для удаления callbacks прежнего контекста Firefox. Проверка на живом аккаунте не заявляется.

## 0.13.2

- Fixed ShadoPan build identification for short hexadecimal IDs, including `3bc3d80ed`. One shared per-profile validator is used by detection, diagnostics, speed, flight and teleport; ShadoPan accepts 6–64 characters and LastHavens retains 10–64.
- Added own-data `Module.wasmMemory` access for ShadoPan loaders that keep `nfMemory` private. Page getters are not invoked.
- Added bounded paired-root relocation checks for ShadoPan's ActivePlayer chain. Roots at 4 KiB steps within ±64 KiB require a unique complete ownership proof in two stable observations; the `+0x1000` relocation in `3bc3d80ed` was confirmed statically. Other future layout changes can still require adaptation.
- Added regression coverage for short IDs, memory access and relocated ownership roots. The new game build was checked statically and with test memory, without live-account injection.
- The current ShadoPan client explicitly detects H-WoW and reports detections to server logs/GM review. This compatibility release does not bypass that detector. Browser permissions and saved catalog format are unchanged.

По-русски:

- Исправлено определение коротких hex-ID ShadoPan, включая `3bc3d80ed`. Общая проверка используется в автопоиске, диагностике, скорости, полёте и телепорте: ShadoPan принимает 6–64 символа, LastHavens сохраняет 10–64.
- Для загрузчика ShadoPan с приватным `nfMemory` добавлено чтение собственного свойства данных `Module.wasmMemory`. Геттеры страницы не вызываются.
- Добавлена проверка пар глобальных указателей ActivePlayer с шагом 4 КиБ в пределах ±64 КиБ. Полная проверка владения должна подтвердить ровно одну пару в двух стабильных снимках; сдвиг `+0x1000` в `3bc3d80ed` подтверждён статически. Другие будущие изменения структуры могут потребовать адаптации.
- Добавлены регрессии коротких ID, доступа к памяти и смещения указателей. Новая сборка проверена статически и на тестовой памяти, без внедрения в живую игру на аккаунте.
- Текущий клиент ShadoPan явно обнаруживает H-WoW и передаёт обнаружение на сервер для логов и проверки GM. Этот релиз исправляет совместимость и не обходит детектор. Разрешения браузера и формат каталога не изменились.

## 0.13.1

- Fixed Firefox custom-catalog loading that could fail with `Permission denied to access property "then"`.
- Native catalog locks now remain held until asynchronous storage operations finish. Storage results and errors are kept in the extension's isolated context.
- Switching browser tabs now preserves active speed and flight, as do hiding and minimizing the panel. Leaving or navigating away from the game page retains cleanup; background timers remain subject to browser throttling.
- The saved catalog schema and browser permissions are unchanged.

По-русски:

- Исправлена загрузка своих точек в Firefox, которая могла завершаться ошибкой `Permission denied to access property "then"`.
- Нативная блокировка каталога сохраняется до завершения асинхронной операции с хранилищем. Результаты и ошибки хранилища остаются в изолированном контексте расширения.
- Переключение вкладок теперь сохраняет ускорение и полёт, как скрытие и сворачивание панели. Уход с игровой страницы или переход по другому адресу сохраняет выключение режимов. Фоновые таймеры по-прежнему зависят от браузера.
- Формат сохранённого каталога и разрешения браузера не изменились.

## 0.13.0

- Added persistent custom teleport locations, with separate catalogs for LastHavens and ShadoPan in the browser's extension storage.
- Added **Save XYZ** for coordinate-field values and **Save position** for a fresh read of the character's position. Each point includes a name and current map; custom names are preserved across language changes.
- Added deletion of custom points, persistent hiding of built-in points, undo of the last deletion during the current panel session and restoration of the standard points without removing custom destinations.
- Custom points use the existing map and search filters. Storage validation limits each site to 200 custom points and reports load/save errors without automatically resetting the saved catalog.
- Added English/Russian controls and messages for catalog management. Browser permissions remain unchanged.

По-русски:

- Добавлены постоянные свои точки телепорта с отдельными каталогами LastHavens и ShadoPan в хранилище расширения.
- Добавлены **Сохранить XYZ** для значений полей и **Сохранить позицию** для свежего чтения позиции персонажа. Сохраняются название и текущая карта; пользовательские названия не переводятся при смене языка.
- Добавлены удаление своих точек, постоянное скрытие стандартных, отмена последнего удаления в текущей сессии панели и возврат стандартных точек без удаления своих.
- Свои точки учитывают фильтры карты и поиска. Для каждого сайта можно сохранить до 200 своих точек. Ошибки загрузки/сохранения показываются без автоматического сброса сохранённого каталога.
- Добавлены RU/EN элементы управления каталогом. Разрешения браузера не изменились.

## 0.12.1

- Fixed LastHavens automatic character discovery after its loader changed from `ad50558279` to `4deecfe216`.
- LastHavens now derives the game-thread context from the current loader's published metadata. Compatible loader rebuilds no longer require a new hardcoded loader hash or global address.
- Discovery validates the game thread, TLS, object manager, GUID and current character references with stable observations. Invalid metadata is rejected; the old static fallback is used only for `ad50558279` when metadata is absent.
- Automatic LastHavens discovery reads the current GUID instead of depending on a remembered character ID. Changes to the metadata format or WotLK object layout still require adaptation.
- Removed the ShadoPan loader-hash gate after verifying the same PE global addresses and object layout in `ff0e47602830` and `5352a13c4145`. Both clients accept compatible compiler rebuilds with fresh structure checks; changed data paths or layouts still require adaptation.
- The compact panel and hide/minimize behavior from 0.12.0 are retained.

По-русски:

- Исправлен автоматический поиск персонажа LastHavens после смены загрузчика с `ad50558279` на `4deecfe216`.
- Контекст игрового потока LastHavens теперь определяется по метаданным текущего загрузчика. Для совместимой пересборки больше не нужны отдельный хеш или новый статический глобальный адрес в расширении.
- При поиске сверяются поток игры, TLS, менеджер объектов, GUID и ссылки текущего персонажа. Неподтверждённые метаданные отклоняются. Старый статический путь оставлен только для `ad50558279` при отсутствии метаданных.
- LastHavens читает текущий GUID из игры вместо зависимости от сохранённого ID. Изменение формата метаданных или структуры WotLK по-прежнему требует адаптации.
- Убрано ограничение ShadoPan по хешу загрузчика после сверки одинаковых глобальных адресов PE и структуры в `ff0e47602830` и `5352a13c4145`. Оба клиента принимают совместимые пересборки компилятора со свежей проверкой структуры; изменённые цепочки данных или смещения требуют адаптации.
- Компактная панель и скрытие/сворачивание из 0.12.0 сохранены.

## 0.12.0

- Reduced the desktop panel width to 300 pixels and tightened its layout.
- Added a minimize button that leaves a small H-WoW restore button on screen. Closing the panel now hides its interface while speed, flight and the character connection keep running.
- Reopening a healthy session preserves its controllers and avoids another character search.
- Automatic character recovery and map filtering continue while the panel is minimized or hidden.
- Added **Disable all** to turn off speed and flight without discarding the connection. Hiding the game tab and leaving the page retain their existing cleanup behavior.

По-русски:

- Ширина панели уменьшена до 300 пикселей, отступы и элементы стали компактнее.
- Добавлено сворачивание в маленькую кнопку H-WoW. Закрытие панели теперь скрывает интерфейс, сохраняя ускорение, полёт и подключение к персонажу.
- Повторное открытие исправной сессии сохраняет контроллеры и не запускает поиск персонажа заново.
- Автоматическое восстановление персонажа и фильтр карты работают при свёрнутой и скрытой панели.
- Добавлена кнопка **Выключить всё** для выключения скорости и полёта без сброса подключения. Скрытие игровой вкладки и уход со страницы сохраняют прежнее выключение режимов.

## 0.11.0

- Added a Chrome Manifest V3 package with a service worker, PNG icons and access to the game memory in the page's MAIN world. Extension preferences use a limited isolated bridge. Firefox retains its isolated runtime.
- Added an English/Russian switch, saved language preference and bilingual catalog labels and search.
- Fixed focus after mouse clicks on action buttons and panel close so the game continues to receive keyboard and clipboard paste input. Panel fields keep normal text editing.
- Expanded the catalog from 34 to 68 locations: 58 for WotLK and 57 for MoP. Imported relevant native H-WoW destinations, checked historical coordinates and added separate variants for changed areas. Later-expansion locations are excluded.
- Added automatic filtering by expansion and the current character's map. The list refreshes after world transitions and stays empty on maps without catalog entries. Manual XYZ teleport remains available.
- Added a reproducible Python packaging script for both browser archives and unpacked folders.

По-русски:

- Добавлена версия для Chrome с Manifest V3, отдельным манифестом и PNG-иконками.
- Добавлены английский интерфейс, переключатель RU/EN и сохранение выбранного языка. Названия и поиск точек доступны на обоих языках.
- Исправлен фокус после кликов мышью по кнопкам действий и закрытия панели: игра снова принимает клавиши и вставку из буфера. В полях панели сохраняется обычное редактирование.
- Каталог расширен с 34 до 68 точек: 58 для WotLK и 57 для MoP. Перенесены подходящие места из обычного H-WoW, координаты сверены с историческими базами. Для изменённых мест добавлены отдельные варианты, точки поздних дополнений исключены.
- Список автоматически фильтруется по дополнению и текущей карте, обновляется после порталов и транспорта. На картах без готовых точек остаётся ручной ввод XYZ.
- Добавлена сборка двух браузерных архивов и распакованных папок через Python.

## 0.10.1

Предварительный релиз с автоматическим подключением LastHavens WotLK 3.3.5 (12340).

- Добавлено автоматическое определение текущего персонажа LastHavens на сборке `ad50558279` через поток игры и менеджер объектов. Цепочка определена по текущему WebAssembly-модулю.
- Автоматическое подключение и проверка раз в секунду теперь доступны на LastHavens `ad50558279` и ShadoPan `ff0e47602830`.
- После кораблей, дирижаблей и порталов панель дожидается текущего объекта и заново привязывает GUID, позицию и фильтр карты. Выбранный множитель сохраняется. Ускорение и полёт после перехода включаются кнопками.
- На старых и неизвестных сборках обоих сайтов доступен ручной GUID со структурной проверкой.
- Автоматические проверки LastHavens покрывают смену TLS, списка объектов и карты.
- На LastHavens `ad50558279` в живом мире проверены автоматическое подключение, включение и выключение ускорения и полёта с восстановлением исходных значений.

## 0.10.0 — 1 декабря 2026

Предварительный релиз с поддержкой ShadoPan MoP 5.4.8 (18414).

- Добавлены сайт `https://play.shadopan.com/` и отдельный профиль структуры персонажа MoP.
- Добавлено автоматическое определение текущего персонажа через цепочку ActivePlayer для сборки ShadoPan `ff0e47602830`. GUID и позиция доступны сразу при открытии панели, полный поиск по памяти не требуется.
- Добавлено автоматическое восстановление подключения после кораблей, дирижаблей и порталов на ShadoPan `ff0e47602830`. Проверка раз в секунду дожидается загрузки текущего объекта и обновляет GUID, позицию и фильтр карты. Выбранный множитель сохраняется. Ускорение и полёт после перехода включаются кнопками.
- Для других сборок ShadoPan доступен ручной ввод GUID со свежей проверкой структуры.
- Настройки GUID хранятся отдельно для LastHavens и ShadoPan.
- Подключены соответствующие профилю поля скорости, координат и флагов полёта. Пользователь подтвердил ускорение, телепорт и полёт на ShadoPan `ff0e47602830`.
- Сценарий подключения LastHavens с GUID сохранён.

Каталог содержит прежние 34 точки WotLK. Проверка каждой точки в MoP ещё не выполнена.

## 0.9.0

Предварительный релиз для LastHavens с проверкой совместимости по свежей структуре текущего персонажа. Добавлены подключение с сохранённым GUID и структурная проверка новых номеров сборок.
