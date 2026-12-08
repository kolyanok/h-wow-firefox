H-WoW for Firefox and Chrome 0.13.5.2
Experimental name-match edition / Экспериментальная версия новых runtime-имён

ENGLISH

Supported pages:
https://lasthavens.com/play — WotLK 3.3.5 (12340)
https://play.shadopan.com/ — MoP 5.4.8 (18414)

CHECKED RUNTIME NAMES CHANGED

This edition renames four extension-owned global properties and the panel DOM
ID to the Easter-egg names. Regression tests show no match for the known exact
DOM/global-name checks. The generic foreignTop check still detects the panel;
callback-identity checks, telemetry and persisted findings remain. Core game
operations retain the public 0.13.5 baseline and existing LastHavens features.
This is not a full detection bypass or a new ShadoPan connection fix.

INSTALLATION

SHADOPAN BASELINE NOTICE: the 0.13.5 implementation handles the known layout
with the original Module.nfTakeCheatAlert callback pinned. It keeps that
callback and the Module pointer unchanged. Before runtime or
panel injection it replaces only the uniquely recognised EM_ASM reporting
bridge entry with a two-argument function returning zero. Older pages with a
writable callback retain the empty-callback route. DOM/global checks can still
queue findings in localStorage.nfq. H-WoW leaves that queue untouched; a future
page may send persisted findings as p_-prefixed tags if the original reporting
path runs again. Other telemetry remains separate, and previous reports cannot
be retracted. Undetected use and compatibility with newer page layouts are
not guaranteed. Baseline validation was static/synthetic. After updating/reloading
the extension, fully refresh the game page before opening H-WoW. A pinned hook
left by an old Firefox context requires a fresh page.

Firefox 109+: download H-WoW-Firefox-0.13.5.2.zip from
https://github.com/kolyanok/h-wow-firefox/releases/tag/v0.13.5.2
Open about:debugging#/runtime/this-firefox, click Load Temporary Add-on,
and select the ZIP or manifest.json from the extracted folder. Repeat after
restarting Firefox. A normal permanent Firefox installation requires Mozilla
signing; this release is distributed for temporary loading.

Before saving points, set these about:config preferences to true:
extensions.webextensions.keepStorageOnUninstall
extensions.webextensions.keepUuidOnUninstall
Reuse the same Firefox profile. Temporary removal at exit can otherwise erase
storage. H-WoW already includes a stable add-on ID. Mozilla guidance:
https://extensionworkshop.com/documentation/develop/testing-persistent-and-restart-features/

Chrome 102+: download and extract H-WoW-Chrome-0.13.5.2.zip. Open
chrome://extensions, enable Developer mode, click Load unpacked and select
the extracted folder containing manifest.json. Click Reload on its extension
card after replacing files during an update.

Before updating, land and disable speed and flight using their buttons, or
Disable all when available. Hiding or closing the panel in 0.13.5.2 keeps modes
running. After replacing files, reload the extension, then fully refresh the
game page to create a new document before opening H-WoW. Reloading the extension
alone does not remove the old non-configurable runtime globals or panel names.
A pinned hook from the previous Firefox context also requires a fresh page.
Saved GUIDs, custom locations and their storage keys are unchanged.
A saved installation marker recognises H-WoW's own pinned
callback or bridge when reopening. Unknown, ambiguous or unmodifiable bridges,
unknown locked callbacks and unavailable marker storage stop injection before
the panel. A failure message asks you to check that the game has loaded and the
extension is up to date; it does not identify a single cause.

CONNECTION AND CONTROLS

Enter the game world, stand still without temporary speed effects, then click
H-WoW in the extensions menu. LastHavens automatic detection reads the current
loader's published game-thread metadata and validates the WotLK character
structure. Layouts have been checked for ad50558279 and 4deecfe216. Detection
is no longer limited to a particular LastHavens loader hash. Normal loader
rebuilds can work while the metadata format and object layout stay compatible;
changes to either may require adaptation. If metadata is still loading, wait
for the world. Invalid metadata leaves the connection unavailable.

ShadoPan follows the ActivePlayer chain and checks the MoP object structure.
Static comparison of 70 relevant functions in 3bc3d80ed found unchanged fields
and a +0x1000 shift of the manager/player globals. In the 13e5ee95a Wasm binary,
only the earlier binary's nine-byte build label changed; the field layout is
retained. ShadoPan accepts 6–64 lowercase hexadecimal build IDs. Own memory
data properties are tried in order: window.nfMemory, window.wasmMemory, then
Module.wasmMemory. Only after them is the current window.wasmMemory accessor
considered, and only
when non-configurable/non-enumerable, with the exact normalised getter shape
get(){returnv;} and a function setter. Only that getter is invoked; other
getters, including Module getters, are not. The returned value still passes
the native WebAssembly.Memory type check. Paired global roots are checked
at 4 KiB steps within ±64 KiB of their original addresses; exactly one pair
must pass the full ownership proof in two stable observations. This bounded
compatibility heuristic does not cover every future layout change. The new
build and current accessor path have not been verified on a live account.
Automatic discovery uses a valid build identifier and fresh structure checks
rather than an allowed-hash list. The panel checks for a character about once
per second while the game tab is active; background checks may run less often.
Speed and flight use their own buttons.

PANEL CONTROLS

The desktop panel is 300 pixels wide. The minus button minimizes it to a small
H-WoW button. The cross button hides the interface completely. Both preserve
speed, flight, the current character connection and in-progress operations.
Use the small H-WoW button or the browser's extension icon to reopen the same
session. A healthy connection does not trigger another character search.
Disable all turns off speed and flight without disconnecting the character.

Character recovery continues while the interface is minimized or hidden.
Switching browser tabs keeps speed and flight enabled. Browsers may throttle
background timers, so recovery checks can run less often. Leaving or navigating
away from the game page still attempts to turn off modes. To stop modes while
staying in the game, use Disable all or the individual disable buttons.

Speed: select 1.25–10x and click Enable. Disable restores the original running
and flying speeds. Disable before changing the multiplier.

Flight: click Enable flight. Default controls are Space to ascend, X to descend
and W/S to move. Land before disabling flight. Mouse clicks on action buttons
return focus to the game, so the game can receive movement and paste commands.
Text inputs and selectors in the panel keep their normal editing behavior.

Teleport: open Teleport to XYZ. My position fills the current coordinates.
Enter X, Y and Z, click Teleport and stand still for the one-second check.
The panel observes the position after 250 and 750 ms. Then take a step to
check the actual movement. A position held in the client does not confirm
acceptance by the server. Teleport changes XYZ within the current map.

Quick locations: the bundled catalog contains 68 points, with 58 for WotLK
and 57 for MoP. The list shows only the current map and expansion. Search
accepts English and Russian names and aliases. Select a point, click Use
coordinates, then Teleport. The catalog does not change maps. Reach other
continents using regular game transport. On maps without entries, the list
is empty and manual XYZ teleport remains available.

CUSTOM LOCATIONS

Open Custom locations inside Teleport to XYZ. Enter a location name.
Save XYZ stores the coordinate fields and the character's current map.
Save position reads the character's current position again and stores it
with the name and current map. Saving does not teleport the character.

Custom locations use extension storage. Firefox temporary installations need
the setup above to retain data across restarts. LastHavens and ShadoPan have
separate catalogs. The current-map and search filters include your points. User-entered names are
kept as entered when switching RU/EN. You can save up to 200 custom points
per site, with names of 1–80 characters on one line. Coordinates must be
finite, with |X| and |Y| at most 50000 and |Z| at most 20000.

Delete location removes the selected custom point or hides a built-in point.
Undo deletion restores the last removal while the panel session remains
loaded; reloading the game tab clears that undo history. Restore built-ins
unhides standard destinations and preserves all custom points. Hidden built-in
points are also remembered separately for each site.

Loading errors do not replace an unreadable catalog with an empty one. Use
Retry loading after an error. Saving errors are shown; retry loading to check
the stored state. Catalog actions do not change game memory. Use the separate
Teleport button when you want to travel to the selected coordinates.

The current map comes from the automatically detected player. The manual
GUID fallback does not expose automatic map filtering.

After boats, zeppelins, portals or character replacement, the panel waits for
the new object and reconnects on the supported automatic-detection builds.
The chosen multiplier is preserved; enable speed and flight again after the
transition. The heartbeat and discovery only read memory.

Choose RU or EN in the panel header. The initial language follows the browser,
and the chosen language is stored. Catalog labels and interface messages
switch language; diagnostic JSON and user-entered values remain unchanged.

MANUAL GUID DIAGNOSTIC FALLBACK

Both supported clients normally discover the GUID automatically. If automatic
detection is unavailable, for example because the loader build identifier
cannot be detected, the manual field remains a diagnostic fallback. It does
not bypass missing build identification or incompatible object structures.

1. Stand still without temporary speed effects and run in game chat:
   /dump UnitGUID("player")
2. Paste the GUID or the entire chat line into the panel. Use Paste GUID or
   native Cmd+V / Ctrl+V. Firefox may show its Paste menu.
3. Click Connect, then Find character. The full memory search may take time.
4. Game functions still require a valid loader build identifier and a fresh
   successful structure check. A verified GUID is saved separately for each
   site. Forget ID removes it.

LastHavens reads the current character GUID from the game and does not use a
remembered GUID to select an active character. It validates the game thread,
TLS, object manager, GUID and object references in two stable observations.
The old static context is retained only for ad50558279 when thread metadata
is absent. Metadata that is present but invalid never selects this fallback.

Fresh object structure must match the relevant WotLK or MoP profile. A changed
layout requires adaptation. Cached success or a known loader hash does not
bypass checks. ShadoPan requires one structurally confirmed pair of global
roots and validates the current ActivePlayer chain on every discovery.

DIAGNOSTICS AND DATA

Search, movement diagnostics, facing diagnostics and structure snapshots read
memory. Before game functions write values, they check the current GUID,
descriptor references, speed anchors, position copies, facing and flags.
Memory/object replacement invalidates the previous binding.

Hiding or minimizing the panel and switching browser tabs preserve the session
and active modes. Leaving or navigating away from the game page attempts to
disable speed and flight. If restoration cannot be confirmed after losing
access to the object, reload the game tab. If flight is still active, stop
and retry Disable flight.

The catalog is based on the native H-WoW list and historical database sources:
https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json
https://github.com/azerothcore/azerothcore-wotlk
https://github.com/alexkulya/pandaria_5.4.8
https://github.com/ProjectSkyfire/SkyFire_548
Entries record their exact source and client family in locations.js. Locations
from later expansions are excluded; changed areas have expansion-specific
variants. Database provenance does not mean every destination was tested live.

Firefox gameplay support was checked in previous releases on both clients.
See the current release notes for this version's validation and live checks.

Permissions remain activeTab, scripting and storage. Storage holds the language,
per-site verified GUID, custom locations and hidden built-in point IDs. It also
holds hwowClientGuardToken, an installation marker used to recognise H-WoW's own
pinned callback or bridge when reopening. There is no permanent clipboardRead permission;
the optional Paste GUID button uses
the browser's Clipboard API. The extension loads local code only and has
no telemetry. Chrome runs memory access in the
page's MAIN world, with an isolated bridge limited to language, current-site
GUID and catalog preferences. The installation marker is handled by background
code and is not exposed through that bridge.

DEVELOPMENT

Run node --test tests/*.test.cjs with Node on PATH.
Build both packages using Python 3.9+:
python3 scripts/package.py --output ../release-0.13.5.2
The output contains separate ZIPs, unpacked folders and SHA256SUMS.txt.

РУССКИЙ

ПЕРЕИМЕНОВАНЫ ПРОВЕРЯЕМЫЕ RUNTIME-ИМЕНА

Четыре глобальных свойства расширения и DOM ID панели теперь используют
имена-пасхалки. Регрессионные тесты подтверждают отсутствие совпадений в известных
точных проверках DOM/глобальных имён. Общая проверка foreignTop всё ещё обнаруживает
панель; проверки идентичности callback, телеметрия и сохранённые находки остаются.
Основные игровые операции и прежние функции LastHavens сохранены на уровне
публичной 0.13.5. Это не полный обход обнаружения и не новое исправление
подключения ShadoPan.

УСТАНОВКА

SHADOPAN, ОСНОВА 0.13.5: реализация распознаёт известную структуру страницы
с закреплённым исходным Module.nfTakeCheatAlert. Она сохраняет этот callback
и указатель Module. До внедрения runtime и
панели заменяется только однозначно распознанный элемент EM_ASM отправки
функцией с двумя аргументами и результатом ноль. Прежние страницы с writable-
callback используют путь с пустым callback. Проверки DOM и глобальных объектов
всё ещё могут добавлять находки в localStorage.nfq. H-WoW не очищает очередь;
на будущей странице сохранённые находки могут отправиться с префиксом p_, если
исходный путь отправки снова заработает. Другая телеметрия остаётся отдельной,
прежние сообщения не отзываются. Гарантии незаметности или совместимости с
более новыми структурами страницы нет. Проверка основы была статической
и синтетической.
После обновления/перезагрузки расширения полностью обнови игровую страницу
и затем открой H-WoW. Для закреплённого обработчика прежнего контекста Firefox
нужна новая страница.

Firefox 109+: скачай H-WoW-Firefox-0.13.5.2.zip из релиза
https://github.com/kolyanok/h-wow-firefox/releases/tag/v0.13.5.2
Открой about:debugging#/runtime/this-firefox, нажми «Загрузить временное
дополнение» и выбери ZIP либо manifest.json из распакованной папки.
После перезапуска Firefox загрузи дополнение снова.

Перед сохранением точек установи в about:config оба значения в true:
extensions.webextensions.keepStorageOnUninstall
extensions.webextensions.keepUuidOnUninstall
Используй тот же профиль Firefox. Удаление временного дополнения при выходе
иначе может стереть данные. Постоянный ID дополнения уже указан. Mozilla:
https://extensionworkshop.com/documentation/develop/testing-persistent-and-restart-features/

Chrome 102+: скачай и распакуй H-WoW-Chrome-0.13.5.2.zip. Открой
chrome://extensions, включи «Режим разработчика», нажми «Загрузить
распакованное расширение» и выбери папку с manifest.json.
После замены файлов нажми обновление на карточке расширения.

Перед обновлением приземлись и выключи скорость и полёт отдельными кнопками
либо кнопкой «Выключить всё», если она доступна. В версии 0.13.5.2 скрытие
и закрытие панели сохраняют работу режимов. После замены файлов перезагрузи
расширение, полностью обнови игровую страницу для создания нового документа
и затем открой H-WoW. Одна перезагрузка расширения не удаляет прежние
non-configurable глобальные свойства runtime и старые имена панели.
Закреплённому обработчику прежнего контекста Firefox тоже нужна новая страница.
Сохранённые GUID, свои точки и ключи их хранилища не изменились.
Метка установки позволяет узнать собственный закреплённый callback или bridge
при повторном открытии. Неизвестный, неоднозначный или недоступный для изменения
bridge отправки, неизвестный заблокированный callback или недоступное хранилище
метки останавливают внедрение до панели. Сообщение об ошибке предлагает проверить
загрузку игры и актуальность расширения, но не определяет единственную причину.

ПОДКЛЮЧЕНИЕ

Войди персонажем в мир на https://lasthavens.com/play или
https://play.shadopan.com/, остановись без временных ускорений и нажми H-WoW
в меню расширений. LastHavens читает метаданные игровых потоков текущего
загрузчика и проверяет структуру персонажа WotLK. Структура сверена для
ad50558279 и 4deecfe216. Автопоиск больше не привязан к хешу LastHavens:
обычная пересборка загрузчика может работать без обновления расширения,
если формат метаданных и структура объекта остаются совместимыми.
Изменение формата или смещений требует адаптации. Если метаданные пока
не готовы, дождись загрузки мира. Неподтверждённые данные не используются.

ShadoPan использует цепочку ActivePlayer и проверяет структуру MoP.
Статическое сравнение 70 относящихся к ней функций сборки 3bc3d80ed показало
прежние поля и сдвиг глобальных указателей менеджера/персонажа на +0x1000.
В Wasm 13e5ee95a относительно этой сборки изменена только метка сборки из
девяти байт; поля остались прежними. Принимаются ID из 6–64 строчных hex-символов.
Сначала проверяются собственные свойства данных в порядке window.nfMemory,
window.wasmMemory, Module.wasmMemory. Только затем допускается текущий non-configurable/
non-enumerable accessor window.wasmMemory с точным нормализованным телом геттера
get(){returnv;} и setter-функцией. Вызывается только этот геттер; другие,
включая геттеры Module, не вызываются. Результат проходит нативную проверку
типа WebAssembly.Memory. Пары глобальных
указателей проверяются с шагом 4 КиБ в пределах ±64 КиБ от исходных адресов.
Полная проверка владения должна подтвердить ровно одну пару в двух стабильных
снимках. Этот ограниченный поиск не покрывает все будущие изменения структуры.
Новая сборка и текущий accessor на живом аккаунте не проверялись.
Автопоиск принимает корректный ID и заново проверяет структуру вместо списка
разрешённых хешей. В активной игровой вкладке проверка идёт примерно раз
в секунду; в фоне проверки могут идти реже. После транспорта или портала
панель дожидается загрузки мира. Множитель сохраняется; функции включаются
кнопками.

Оба клиента обычно находят GUID автоматически. Если автопоиск недоступен,
например не определён идентификатор сборки загрузчика, ручное поле остаётся
диагностическим запасным вариантом. Оно не отменяет проверку идентификатора
сборки и совместимости структуры.
Выполни /dump UnitGUID("player") в чате.
Вставь ID или строку из чата через кнопку либо Cmd+V / Ctrl+V. Firefox может
показать системное меню «Вставить». Нажми «Подключиться», затем
«Найти персонажа». Полный поиск по памяти может занять время.
После успешной проверки GUID сохраняется отдельно для каждого сайта.
«Забыть ID» удаляет сохранённое значение.

LastHavens читает GUID текущего персонажа из игры. Сохранённый ID не задаёт
выбор активного персонажа. Дважды сверяются поток игры, TLS, менеджер
объектов, GUID и ссылки персонажа. Старый статический контекст сохраняется
только для ad50558279 при отсутствии метаданных. Если метаданные есть,
но не проходят проверку, этот запасной путь не используется.

УПРАВЛЕНИЕ

Панель на настольном экране имеет ширину 300 пикселей. Кнопка «−» сворачивает
её в маленькую кнопку H-WoW, а «×» полностью скрывает интерфейс. Ускорение,
полёт, подключение к персонажу и текущие операции продолжают работать.
Открой ту же сессию маленькой кнопкой H-WoW или значком расширения.
При исправном подключении повторный поиск персонажа не запускается.
«Выключить всё» отключает скорость и полёт без отключения персонажа.

Проверка персонажа и восстановление подключения продолжаются при скрытой
или свёрнутой панели. Переключение вкладок сохраняет ускорение и полёт.
Браузер может замедлять фоновые таймеры, поэтому проверки могут идти реже.
Уход с игровой страницы или переход по другому адресу по-прежнему пытается
выключить режимы. Внутри игры выключай их отдельными кнопками либо кнопкой
«Выключить всё».

Скорость: выбери множитель 1,25–10x и нажми «Включить». «Выключить»
восстанавливает исходную скорость бега и полёта. Перед сменой множителя
сначала выключи ускорение.

Полёт: нажми «Включить полёт». Пробел — вверх, X — вниз, W/S — движение
при стандартных клавишах. Приземлись перед выключением полёта.
После клика мышью по кнопке действия фокус возвращается игре, чтобы
работали игровые клавиши и вставка. Поля панели редактируются обычным образом.

Телепорт: раскрой «Телепорт по XYZ». «Моя позиция» загружает текущие XYZ.
Введи координаты и нажми «Телепорт». Подожди одну секунду, затем сделай шаг
для проверки перемещения. Панель проверяет позицию через 250 и 750 мс.
Удержание позиции в клиенте не означает подтверждения от сервера.
Телепорт работает в пределах текущей карты.

Быстрые точки: в каталоге 68 точек, из них 58 для WotLK и 57 для MoP.
Список автоматически фильтруется по дополнению и текущей карте. Поиск
работает на русском и английском. Выбери точку, нажми «Подставить
координаты», затем «Телепорт». На другой континент сначала перейди обычным
транспортом. После смены карты список обновится. Если точек на карте нет,
остаётся ручной ввод XYZ. Автофильтр требует сборку с автоматическим
определением персонажа; при ручном GUID на неизвестной сборке карта недоступна.

СВОИ ТОЧКИ

Раскрой «Свои точки» внутри «Телепорт по XYZ» и введи название.
«Сохранить XYZ» сохраняет значения полей координат и текущую карту персонажа.
«Сохранить позицию» заново читает текущую позицию персонажа и сохраняет её
вместе с названием и картой. Сохранение не телепортирует персонажа.

Свои точки сохраняются в хранилище расширения. Для временного дополнения
Firefox сохранение после перезапуска требует настроек выше. У LastHavens и
ShadoPan отдельные каталоги. Фильтры текущей карты
и поиска применяются также к своим точкам. Пользовательские названия не
меняются при переключении RU/EN. Для каждого сайта можно сохранить до 200
своих точек. Название — от 1 до 80 символов в одну строку. Координаты должны
быть конечными числами: |X| и |Y| не больше 50000, |Z| не больше 20000.

«Удалить точку» удаляет выбранную свою точку либо скрывает стандартную.
«Вернуть удалённую» возвращает последнее удаление, пока загружена текущая
сессия панели; перезагрузка игры очищает эту историю отмены.
«Вернуть стандартные» возвращает стандартные точки, сохраняя все свои.

Ошибка загрузки не заменяет непрочитанный каталог пустым. Нажми «Повторить
загрузку». Ошибка сохранения показывается в панели; повтори загрузку, чтобы
проверить сохранённое состояние. Действия с каталогом не изменяют память игры.
Для перемещения используй отдельную кнопку «Телепорт».

Выбери RU или EN в заголовке панели. Язык запоминается. Пользовательские
значения и диагностический JSON сохраняются в исходном виде.

Поиск и диагностика только читают память. Перед изменением игровых данных
заново проверяются GUID, ссылки на дескриптор, таблица скоростей, координаты,
направление и флаги. Смена объекта или памяти отменяет старую привязку.

Каталог расширен по списку обычного H-WoW и историческим базам WotLK/MoP.
Места поздних дополнений исключены. Изменённые города имеют отдельные
варианты для разных дополнений. Источники записаны в locations.js.
Каждая точка отдельно в живой игре не проверялась.

Скрытие и сворачивание панели, а также переключение вкладок сохраняют
подключение и активные режимы. Уход с игровой страницы или переход по другому
адресу пытается выключить скорость и полёт. Если полёт ещё активен, остановись
и повтори выключение. Если восстановление не подтверждено после потери
доступа к объекту, перезагрузи вкладку игры.

Разрешения прежние: activeTab, scripting и storage. Сохраняются язык,
проверенный GUID, свои точки и скрытые стандартные точки отдельно для
каждого сайта. Дополнительно хранится hwowClientGuardToken — метка установки
для распознавания собственного закреплённого callback или bridge при открытии.
Она обрабатывается фоновым кодом и не доступна через bridge настроек Chrome.
Постоянного разрешения clipboardRead нет.
Само расширение использует локальный код, не загружает удалённые скрипты
и не отправляет телеметрию. Это не отключает телеметрию игрового клиента.
