(function installI18n(global) {
  'use strict';

  if (global.HWoWI18n) {
    if (typeof module !== 'undefined' && module.exports) module.exports = global.HWoWI18n;
    return;
  }

  // Russian source strings are stable keys. Internal diagnostics keep their raw data.
  const dictionary = Object.freeze(Object.fromEntries(`
Язык	Language
Свои точки	Custom locations
Название точки	Location name
Например: Место для рыбалки	Example: Fishing spot
Сохранить XYZ	Save XYZ
Сохранить позицию	Save position
Удалить точку	Delete location
Вернуть удалённую	Undo deletion
Вернуть стандартные	Restore built-ins
Повторить загрузку	Retry loading
Загружаю свои точки…	Loading custom locations…
Свои точки загружены.	Custom locations loaded.
Сохраняю каталог…	Saving catalog…
Своя точка сохранена.	Custom location saved.
Точка удалена.	Location deleted.
Удалённая точка возвращена.	Deleted location restored.
Стандартные точки возвращены.	Built-in locations restored.
Каталог не загружен. Повтори загрузку.	The catalog is not loaded. Retry loading.
Сохранено. Точка скрыта текущим фильтром.	Saved. The location is hidden by the current filter.
Название и карта сохраняются вместе с координатами.	The name and map are saved with the coordinates.
Свои точки сохраняются отдельно для LastHavens и ShadoPan.	Custom locations are saved separately for LastHavens and ShadoPan.
Вернуть удалённые стандартные точки	Restore removed built-in locations
Сначала подключись к персонажу и дождись определения карты.	Connect to your character and wait for the map to be detected first.
Введи название точки.	Enter a location name.
Модуль каталога точек не загружен.	The location catalog module is not loaded.
Сохранённый каталог точек повреждён или имеет неподдерживаемый формат.	The saved location catalog is damaged or has an unsupported format.
Название точки должно содержать от 1 до 80 символов без переносов строк.	The location name must contain 1–80 characters on one line.
Для сохранения точки нужна текущая карта персонажа.	The character's current map is required to save a location.
Нужны конечные числа: |X| и |Y| не больше 50000, |Z| не больше 20000.	Finite numbers are required: |X| and |Y| at most 50000, |Z| at most 20000.
Каталог своих точек превышает допустимый размер.	The custom location catalog exceeds the size limit.
Не удалось создать идентификатор точки.	Could not create a location identifier.
Можно сохранить не больше 200 своих точек.	You can save up to 200 custom locations.
Точка с таким идентификатором уже существует.	A location with this identifier already exists.
Точка не найдена.	Location not found.
Мои точки	My locations
Своя точка.	Custom location.
Хранилище своих точек недоступно.	Custom location storage is unavailable.
Ключ каталога точек не поддержан.	The location catalog key is unsupported.
Блокировка каталога точек недоступна.	The location catalog lock is unavailable.
Можно вставить через кнопку или ⌘V / Ctrl+V. Браузер может показать меню «Вставить».	Use the button or ⌘V / Ctrl+V to paste. Your browser may show a Paste menu.
Если браузер показал меню «Вставить», выбери этот пункт.	If your browser shows a Paste menu, select Paste.
Браузер не разрешил чтение. Нажми «Вставить GUID» ещё раз и выбери «Вставить» в меню.	Your browser did not allow clipboard access. Click Paste GUID again and select Paste in the menu.
Координаты точки подставлены.	Location coordinates filled in.
Карта определяется автоматически.	The map is detected automatically.
Карта определяется автоматически. Переход между континентами — обычным транспортом.	The map is detected automatically. Use regular transport to travel between continents.
Нет точек для текущей карты.	No locations for the current map.
Карта {id}	Map {id}
Текущая карта: {name} (map {id}).	Current map: {name} (map {id}).
Автофильтр станет доступен после подключения к персонажу.	Automatic filtering will be available after connecting to your character.
Объект игры недоступен. Перезагрузи расширение и вкладку игры.	The game object is unavailable. Reload the extension and the game tab.
Браузер не предоставил доступ к буферу WebAssembly. Нужна адаптация подключения.	The browser did not provide access to the WebAssembly buffer. The connection needs to be adapted.
Тип памяти клиента не подтверждён.	The client memory type has not been confirmed.
Метаданные игровых потоков пока недоступны. Дождись загрузки мира.	Game-thread metadata is not available yet. Wait for the world to load.
Метаданные игровых потоков клиента не подтверждены.	The client's game-thread metadata has not been confirmed.
Память TLS игрового потока не подтверждена.	The game thread's TLS memory has not been confirmed.
Скрыть панель	Hide panel
Свернуть панель	Minimize panel
Развернуть панель	Expand panel
Выключить всё	Disable all
Скрытие панели не выключает функции.	Hiding the panel keeps features running.
Сборка клиента: определяю…	Client build: detecting…
Автопроверка совместимости — после поиска персонажа.	Compatibility is checked automatically after finding your character.
Проверь доступ к памяти открытого клиента.	Check access to the running client's memory.
Подключение к игре	Game connection
Подключиться	Connect
Персонаж	Character
Текущий персонаж определяется автоматически через менеджер объектов игры.	The current character is detected automatically using the game's object manager.
Первый раз вставь GUID или целую строку из чата. Сохранённый ID используется для автоматического подключения при открытии панели.	Paste your GUID or the full chat line the first time. The saved ID is used to connect automatically when you open the panel.
GUID персонажа	Character GUID
0x0000000000001234 или строка из чата	0x0000000000001234 or a chat line
Вставить GUID	Paste GUID
Забыть ID	Forget ID
GUID будет прочитан при подключении.	The GUID will be read when connecting.
Можно вставить через кнопку или ⌘V / Ctrl+V. Firefox может показать меню «Вставить».	Use the button or ⌘V / Ctrl+V to paste. Firefox may show a Paste menu.
Команда в игре:	In-game command:
Найти персонажа	Find character
Стоп	Stop
Ускорение	Speed
Множитель применяется к бегу и полёту.	The multiplier applies to running and flying.
Множитель скорости	Speed multiplier
Сначала найди персонажа по GUID.	Find your character by GUID first.
Включить	Enable
Выключить	Disable
Полёт	Flight
Сначала найди персонажа.	Find your character first.
Включить полёт	Enable flight
Выключить полёт	Disable flight
Пробел — вверх, X — вниз при стандартных клавишах. Выключай после приземления.	Default keys: Space to ascend, X to descend. Disable after landing.
Диагностика движения	Movement diagnostics
Для обычного включения полёта эта проверка не нужна. Она только читает память.	This check is optional for flight. It only reads memory.
Снимок структуры	Structure snapshot
Проверить движение	Check movement
Отмена	Cancel
Телепорт по XYZ	Teleport to XYZ
В пределах текущей карты. Остановись и подожди завершения проверки позиции.	Within the current map. Stand still and wait for the position check to finish.
Быстрые точки	Quick locations
Карта списка телепортов	Teleport list map
Калимдор	Kalimdor
Восточные королевства	Eastern Kingdoms
Запределье / Луносвет / Экзодар	Outland / Silvermoon / Exodar
Нордскол	Northrend
Пандария	Pandaria
Поиск локации	Search locations
Поиск точки телепорта	Search teleport locations
Точка телепорта	Teleport location
Подставить координаты	Use coordinates
Выбери карту, где уже находится персонаж. Переход между континентами — обычным транспортом.	Select your character's current map. Use regular transport to travel between continents.
Моя позиция	My position
Телепорт	Teleport
Диагностика направления	Facing diagnostics
После поиска сравни направление до и после поворота персонажа.	After finding your character, compare the facing values before and after turning.
Число из игрового чата	Value from game chat
Например: 1.234567	Example: 1.234567
Первый замер	First reading
После поворота	After turning
Результат проверки	Check result
Отчёт H-WoW	H-WoW report
Поиск и диагностика только читают память. Игровые функции запускаются отдельными кнопками.	Search and diagnostics only read memory. Use the individual buttons to activate game features.
не определена	unknown
Сохранённый ID загружен. Подключаюсь автоматически…	Saved ID loaded. Connecting automatically…
Сохранение ID недоступно. Можно вставить его вручную.	ID storage is unavailable. You can paste it manually.
GUID вставлен. После успешного поиска он сохранится.	GUID pasted. It will be saved after a successful search.
Если Firefox показал меню «Вставить», выбери этот пункт.	If Firefox shows a Paste menu, select Paste.
Firefox не разрешил чтение. Нажми «Вставить GUID» ещё раз и выбери «Вставить» в меню.	Firefox did not allow clipboard access. Click Paste GUID again and select Paste in the menu.
Не получилось вставить GUID.	Could not paste the GUID.
Сохранённый ID удалён.	Saved ID removed.
Не получилось удалить сохранённый ID.	Could not remove the saved ID.
Точки не найдены.	No locations found.
Игра подключена. Можно искать персонажа.	Connected to the game. You can now search for your character.
Ищу персонажа…	Finding character…
Проверяю совместимость текущего персонажа…	Checking compatibility for the current character…
GUID текущего персонажа определён автоматически.	The current character's GUID was detected automatically.
Автопроверка: структура клиента совместима. Номер сборки не требует ручного добавления.	Automatic check: the client structure is compatible. Its build number does not need to be added manually.
Готово. Выбери множитель и включи ускорение.	Ready. Select a multiplier and enable speed.
Текущая позиция загружена. Введи координаты назначения.	Current position loaded. Enter the destination coordinates.
Готово. Полёт включается отдельной кнопкой.	Ready. Use the flight button to enable flight.
Персонаж подключён · настройки	Character connected · settings
ID сохранён для следующего запуска.	ID saved for next time.
Персонаж найден, но сохранить ID не удалось.	Character found, but its ID could not be saved.
Персонаж найден. Доступные функции готовы.	Character found. Available features are ready.
Для включения нужен успешный поиск персонажа.	Find your character successfully before enabling this feature.
Автопроверка не завершена. Остановись без ускорений и повтори поиск; для другого персонажа вставь его ID.	The automatic check did not finish. Stand still at normal speed and search again; for another character, paste its ID.
Снимок структуры сохранён в отчёте. Записей в игру не было.	Structure snapshot saved in the report. No game memory was changed.
Текущая позиция загружена.	Current position loaded.
Заполни X, Y и Z.	Enter X, Y and Z.
Проверяю позицию после записи… Стой на месте одну секунду.	Checking the updated position… Stand still for one second.
Позиция удержалась в клиенте после обновления. Подтверждения сервера нет.	The position persisted after the client updated. The server has not confirmed it.
После записи игра изменила позицию. Перемещение не подтверждено.	The game changed the position after the write. Teleportation is unconfirmed.
Позиция удержалась. Сделай шаг и проверь перемещение в игре.	The position persisted. Take a step and check the teleport in the game.
Игра изменила позицию после записи. Результат сохранён в отчёте.	The game changed the position after the write. The result is saved in the report.
Включаю ускорение…	Enabling speed…
Ускорение выключено. Исходная скорость восстановлена.	Speed disabled. Original speed restored.
Включение отменено.	Enabling cancelled.
Игра сама изменила скорость. Ускорение отключено.	The game changed the speed. Speed mode disabled.
Возврат скорости не подтверждён. Перезагрузи вкладку игры.	Speed restoration could not be confirmed. Reload the game tab.
Ускорение не включено. Повтори поиск персонажа.	Speed was not enabled. Search for your character again.
Полёт ещё активен. Остановись и повтори «Выключить полёт».	Flight is still active. Stop moving and click Disable flight again.
Персонаж переподключён после перехода. Функции готовы.	Character reconnected after the transition. Features are ready.
Ожидаю загрузки персонажа после перехода…	Waiting for the character to load after the transition…
Переподключение выполняется автоматически.	Reconnecting automatically.
Модуль профилей клиента не загружен.	The client profiles module is not loaded.
Некорректный адрес в отчёте. Повтори поиск.	Invalid address in the report. Search again.
Адрес в отчёте не выровнен.	The address in the report is not aligned.
Нужен полный GUID персонажа.	The full character GUID is required.
Нулевой GUID не подходит.	A zero GUID cannot be used.
Тип памяти не подтверждён.	The memory type has not been confirmed.
Модуль проверки совместимости не загружен.	The compatibility module is not loaded.
Нужен GUID из 16 шестнадцатеричных цифр.	A GUID with 16 hexadecimal digits is required.
Тип буфера не подтверждён.	The buffer type has not been confirmed.
Не удалось определить корректный идентификатор сборки.	Could not determine a valid build identifier.
Смещение флагов движения ещё не проверено для этой сборки.	The movement flags offset has not been verified for this build.
Сначала выполни полный поиск с GUID персонажа.	Run a full search using your character's GUID first.
Порядок байтов этой платформы не поддержан.	This platform's byte order is not supported.
Порядок байтов платформы не поддержан.	This platform's byte order is not supported.
Нужна одна таблица с двумя подтверждёнными ссылками на дескриптор.	One table with two confirmed descriptor references is required.
Память игры изменилась. Старый адрес не используется.	Game memory changed. The old address will not be used.
Результат поиска устарел. Подготовь полёт заново.	The search result is stale. Prepare flight again.
Подтверждённая область больше недоступна.	The verified memory region is no longer available.
Ссылки объекта изменились. Старый адрес не используется.	Object references changed. The old address will not be used.
GUID объекта изменился. Старый адрес не используется.	The object GUID changed. The old address will not be used.
Дескриптор объекта изменился. Старый адрес не используется.	The object descriptor changed. The old address will not be used.
Тип памяти изменился.	The memory type changed.
Firefox не подтвердил чтение флагов движения. Полёт недоступен.	Firefox could not confirm reading the movement flags. Flight is unavailable.
Игра сняла разрешение полёта. Её флаги сохранены; режим отключён.	The game removed flight permission. Its flags were preserved; flight mode is disabled.
Память, объект или доступ изменились. Восстановление флагов не подтверждено.	Memory, object or access changed. Flag restoration could not be confirmed.
Изменение флагов уже выполняется.	A flag update is already running.
Полёт расширением не включён.	The extension has not enabled flight.
Игра уже сняла разрешение полёта. Её флаги сохранены.	The game already removed flight permission. Its flags were preserved.
Игра обновила флаги после восстановления. Её состояние сохранено.	The game updated its flags after restoration. Its state was preserved.
Исходные флаги полёта восстановлены. В воздухе персонаж может начать падать.	Original flight flags restored. Your character may start falling if airborne.
Восстановление не подтверждено: память, объект или доступ изменились.	Restoration could not be confirmed: memory, object or access changed.
Флаги постоянно меняются. Режим ещё активен; повтори выключение.	The flags keep changing. Flight is still active; try disabling it again.
Включение из уведомления недоступно. Используй отдельное действие.	Flight cannot be enabled from a notification. Use the dedicated action.
Полёт уже включён расширением.	The extension has already enabled flight.
В этой памяти уже выполняется управление полётом.	Flight control is already running in this memory.
Некорректный обработчик состояния.	Invalid state handler.
Сначала сойди с транспорта: включение полёта сейчас недоступно.	Leave the transport first: flight cannot be enabled right now.
Полёт уже разрешён игрой; изменений нет.	The game already allows flight; nothing changed.
Состояние полёта без разрешения противоречиво. Дождись обновления состояния игры.	The flight state is inconsistent without flight permission. Wait for the game to update.
Игра изменила флаги до включения. Её состояние сохранено.	The game changed its flags before enabling flight. Its state was preserved.
Игра сняла разрешение полёта. Повторной записи нет.	The game removed flight permission. No further write was made.
Полёт включён. При выключении в воздухе персонаж может начать падать.	Flight enabled. Disabling while airborne may make your character fall.
Полёт не подтверждён	Flight unconfirmed
Переключись в игру и приготовься. Пока стой на месте.	Switch to the game and get ready. Stand still for now.
Стой на месте. Не нажимай клавиши движения.	Stand still. Do not press movement keys.
Сейчас держи W: двигайся вперёд.	Hold W now: move forward.
Отпусти W. Стой на месте.	Release W. Stand still.
Сейчас держи S: двигайся назад.	Hold S now: move backward.
Отпусти S. Стой на месте.	Release S. Stand still.
Неверный адрес в отчёте. Повтори поиск персонажа.	Invalid address in the report. Search for your character again.
Адрес не выровнен. Повтори поиск персонажа.	The address is not aligned. Search for your character again.
Модуль проверки персонажа не загружен.	The character verification module is not loaded.
Для проверки нужен один подтверждённый персонаж.	One verified character is required for this check.
Состояние игры изменилось. Повтори поиск персонажа.	The game state changed. Search for your character again.
Память игры изменилась. Проверка остановлена.	Game memory changed. The check stopped.
Область движения больше недоступна.	The movement region is no longer available.
Браузер задержал измерения. Оставь вкладку игры активной и повтори проверку.	The browser delayed the measurements. Keep the game tab active and try again.
Проверка движения завершена. Найденные поля остаются кандидатами.	Movement check completed. The detected fields remain candidates.
Проверка памяти не прошла.	Memory verification failed.
Эта проверка уже запускалась. Подготовь новую.	This check has already run. Prepare a new one.
Проверка движения уже выполняется.	A movement check is already running.
Некорректные обработчики проверки.	Invalid check handlers.
Монотонный таймер недоступен.	A monotonic timer is unavailable.
Проверка движения отменена. Записей в память не было.	Movement check cancelled. No memory was changed.
H-WoW: открыть панель на странице игры	H-WoW: open the panel on the game page
Открой https://lasthavens.com/play или https://play.shadopan.com/ и нажми H-WoW ещё раз.	Open https://lasthavens.com/play or https://play.shadopan.com/ and click H-WoW again.
H-WoW: открываю панель…	H-WoW: opening panel…
Страница сменилась. Открой вкладку LastHavens или ShadoPan и повтори.	The page changed. Open the LastHavens or ShadoPan tab and try again.
Не удалось открыть панель. Выбери вкладку игры и нажми H-WoW ещё раз.	Could not open the panel. Select the game tab and click H-WoW again.
Модуль диагностики профиля не загружен.	The profile diagnostics module is not loaded.
Не подтверждена связь таблицы движения с GUID персонажа.	The movement table's link to the character GUID has not been confirmed.
Таблица движения не содержит девять проверяемых полей.	The movement table does not contain the nine required fields.
Одно из двух полей направления не содержит допустимый угол.	One of the two facing fields does not contain a valid angle.
Два поля направления расходятся более чем на 0,02 радиана. Остановись и повтори проверку.	The two facing fields differ by more than 0.02 radians. Stand still and try again.
Одна из двух координатных копий выходит за допустимые границы.	One of the two coordinate copies is outside the allowed range.
Координатные копии расходятся более чем на 64 единицы. Остановись и повтори проверку.	The coordinate copies differ by more than 64 units. Stand still and try again.
Поле флагов движения не содержит обязательный старший бит известного профиля.	The movement flags field is missing the required high bit of the known profile.
Полёт для этого клиента ещё не проверен.	Flight has not been verified for this client.
Нужны исходные скорости бега и полёта 7. Выключи ускорение и повтори проверку.	The original running and flying speeds must be 7. Disable speed mode and try again.
Скорости бега и полёта различаются; активное ускорение не соответствует профилю.	Running and flying speeds differ; the active speed mode does not match the profile.
Активная скорость должна быть одинаковой для бега и полёта и находиться в пределах 7…70.	The active running and flying speeds must match and be between 7 and 70.
Некорректные параметры проверки совместимости.	Invalid compatibility check parameters.
Неизвестная функция для проверки совместимости.	Unknown feature for compatibility checking.
allowActiveSpeed должен быть логическим значением.	allowActiveSpeed must be a boolean.
Не удалось прочитать профиль персонажа.	Could not read the character profile.
Вставь GUID или строку чата с GUID.	Paste a GUID or a chat line containing a GUID.
Слишком длинный текст: допустимо не более 8192 символов.	The text is too long: the limit is 8192 characters.
Нужен полный GUID: 0x и ровно 16 шестнадцатеричных цифр.	A full GUID is required: 0x followed by exactly 16 hexadecimal digits.
GUID не найден. Скопируй результат /dump UnitGUID("player").	GUID not found. Copy the output of /dump UnitGUID("player").
В тексте несколько разных GUID. Вставь только GUID своего персонажа.	The text contains several different GUIDs. Paste only your own character's GUID.
Нужны координаты X, Y и Z.	X, Y and Z coordinates are required.
Нужны конечные числа: |X| и |Y| не больше 50000, |Z| не больше 20000.	Use finite numbers: |X| and |Y| must not exceed 50000, |Z| must not exceed 20000.
Память игры изменилась. Старые адреса не используются.	Game memory changed. The old addresses will not be used.
Результат поиска устарел. Подготовь перемещение заново.	The search result is stale. Prepare teleportation again.
Ссылки объекта изменились. Старые адреса не используются.	Object references changed. The old addresses will not be used.
GUID объекта изменился. Старые адреса не используются.	The object GUID changed. The old addresses will not be used.
Дескриптор объекта изменился. Старые адреса не используются.	The object descriptor changed. The old addresses will not be used.
Направление персонажа не подтверждено.	The character's facing has not been confirmed.
Координаты пока недоступны	Coordinates are currently unavailable
В этой памяти уже выполняется перемещение.	Teleportation is already running in this memory.
Игра изменила координаты во время перемещения.	The game changed the coordinates during teleportation.
Игра обновила координаты после записи.	The game updated the coordinates after the write.
Текущая позиция и её копия обновлены. Нужна проверка после следующего кадра.	The current position and its copy were updated. They must be checked after the next frame.
Координаты уже совпадают; записей не потребовалось.	The coordinates already match; no write was needed.
Операция остановлена. Память, объект или доступ изменились; полный откат не подтверждён.	The operation stopped. Memory, object or access changed; a full rollback could not be confirmed.
Проверка перед перемещением не прошла; координаты не изменены.	The pre-teleport check failed; the coordinates were not changed.
Операция прервана; собственные изменения отменены. Обновления игры сохранены.	The operation was interrupted; the extension's changes were undone. Game updates were preserved.
Игра изменила координаты. Её значения сохранены; перемещение не подтверждено.	The game changed the coordinates. Its values were preserved; teleportation is unconfirmed.
Адрес в отчёте не выровнен. Повтори поиск.	The address in the report is not aligned. Search again.
Для теста нужен GUID из 16 шестнадцатеричных цифр.	A GUID with 16 hexadecimal digits is required for this test.
Тип буфера не подтверждён. Тест недоступен.	The buffer type has not been confirmed. The test is unavailable.
Для теста нужна одна таблица с двумя подтверждёнными ссылками на дескриптор.	The test requires one table with two confirmed descriptor references.
Результат поиска устарел. Подготовь тест заново.	The search result is stale. Prepare the test again.
Исходная таблица движения изменилась. Нужен новый поиск при обычной скорости.	The original movement table changed. Search again at normal speed.
Включение доступно только при исходных скоростях 7.	This can only be enabled when the original speeds are 7.
Соседние координатные значения недопустимы.	The adjacent coordinate values are invalid.
Тип памяти изменился. Тест остановлен.	The memory type changed. The test stopped.
Firefox не подтвердил атомарное чтение. Тест недоступен.	Firefox could not confirm the atomic read. The test is unavailable.
Скорость изменилась во время подготовки. Повтори поиск.	The speed changed during preparation. Search again.
Тест отменён до изменения скорости.	The test was cancelled before changing speed.
Игра изменила скорость. Её значения сохранены; остальные собственные изменения отменены.	The game changed the speed. Its values were preserved; the extension's other changes were undone.
Включение не завершено. Собственные изменения скоростей отменены.	Enabling did not finish. The extension's speed changes were undone.
Исходные скорости восстановлены.	Original speeds restored.
Режим остановлен: память, объект или доступ изменились. Восстановление не подтверждено.	The mode stopped: memory, object or access changed. Restoration could not be confirmed.
Этот тест уже запускался. Подготовь новый тест.	This test has already run. Prepare a new test.
В этой памяти уже выполняется тест.	A test is already running in this memory.
Недопустимые параметры ускорения.	Invalid speed parameters.
Переключись в игру; скоро включится ускорение.	Switch to the game; speed will be enabled shortly.
Включение ускорения…	Enabling speed…
Ускорение включено. Можно выключить его кнопкой; изменения игры не перезаписываются.	Speed enabled. Use the button to disable it; game updates are preserved.
Ускорение включено. После короткого теста будет попытка восстановления.	Speed enabled. Restoration will be attempted after a short test.
Проверка перед стартом не прошла. Скорость не изменена.	The pre-start check failed. Speed was not changed.
Профиль клиента не поддержан.	The client profile is not supported.
Нужен Firefox: объект страницы недоступен.	Firefox is required: the page object is unavailable.
Открой поддерживаемую страницу игры.	Open a supported game page.
Память игры пока не найдена. Дождись загрузки игрового мира.	Game memory has not been found yet. Wait for the game world to load.
Firefox не предоставил доступ к буферу WebAssembly. Нужна адаптация подключения.	Firefox did not provide access to the WebAssembly buffer. The connection needs to be adapted.
GUID должен иметь вид 0x0000000000001234 (16 шестнадцатеричных цифр).	The GUID must look like 0x0000000000001234 (16 hexadecimal digits).
Сначала подключись к игре.	Connect to the game first.
Игра была перезапущена. Подключись заново.	The game restarted. Connect again.
Активный персонаж или карта изменились. Подключись заново.	The active character or map changed. Connect again.
Порядок байтов этой платформы пока не поддержан.	This platform's byte order is not supported yet.
Поиск остановлен.	Search stopped.
Поиск превысил минуту и остановлен.	The search exceeded one minute and was stopped.
Размер памяти изменился. Повтори поиск.	The memory size changed. Search again.
Неизвестный этап проверки направления.	Unknown facing check stage.
Направление должно быть числом от -π до 2π.	The facing must be a number between -π and 2π.
Сначала выполни новый поиск с GUID персонажа.	Run a new search using your character's GUID first.
Для проверки направления нужен поиск с GUID персонажа.	The facing check requires a search using your character's GUID.
Результаты поиска усечены. Нужен более точный поиск.	The search results were truncated. A more precise search is required.
Для проверки нужен ровно один кандидат рядом с GUID персонажа.	The check requires exactly one candidate near the character GUID.
Сначала сохрани первое направление.	Save the first facing reading first.
Поверни персонажа сильнее: нужно изменение хотя бы на 0,2 радиана.	Turn your character further: a change of at least 0.2 radians is required.
Игра изменилась. Повтори поиск.	The game changed. Search again.
Таблица больше недоступна. Повтори поиск.	The table is no longer available. Search again.
Таблица изменилась. Повтори поиск перед проверкой направления.	The table changed. Search again before checking facing.
Не сохранилось ни одного совпадения GUID. Повтори поиск.	No GUID matches remain. Search again.
Не сохранилось ни одного прежнего совпадения GUID. Повтори поиск.	None of the previous GUID matches remain. Search again.
Не загружен модуль подключения.	The connection module is not loaded.
Автоматическое определение персонажа для этой сборки пока не поддержано.	Automatic character detection is not supported for this build yet.
Размер памяти клиента не подходит для определения персонажа.	The client memory size is unsuitable for character detection.
Адрес объекта персонажа выходит за границы памяти.	The character object address is outside memory bounds.
Активный персонаж пока недоступен. Войди персонажем в игровой мир.	The active character is not available yet. Enter the game world with your character.
Игровой поток ещё не готов. Дождись загрузки мира.	The game thread is not ready yet. Wait for the world to load.
Список потоков клиента не подтверждён.	The client's thread list has not been verified.
Связи списка потоков клиента изменились.	The client thread list links changed.
Список потоков клиента зациклен или превышает допустимый размер.	The client thread list has a cycle or exceeds the allowed size.
Поток клиента больше недоступен.	The client thread is no longer available.
Не удалось однозначно определить игровой поток.	Could not uniquely identify the game thread.
Игровой поток пока отсутствует. Войди персонажем в мир.	The game thread is not available yet. Enter the world with your character.
Клиент ещё не сообщил активного персонажа в игровом мире.	The client has not reported an active character in the game world yet.
Смещение списка объектов клиента не подтверждено.	The client's object list offset has not been verified.
Список объектов клиента зациклен или превышает допустимый размер.	The client object list has a cycle or exceeds the allowed size.
Найдено несколько объектов активного персонажа.	Several active character objects were found.
Связь активного персонажа с его GUID не подтверждена. Повтори подключение.	The active character's link to its GUID has not been confirmed. Connect again.
Дескриптор активного персонажа не соответствует профилю клиента.	The active character's descriptor does not match the client profile.
Активный персонаж изменился во время определения. Повтори подключение.	The active character changed during detection. Connect again.
Состояние игры или результат поиска изменились. Повтори поиск.	The game state or search result changed. Search again.
Область профиля больше недоступна.	The profile region is no longer available.
Ссылки объекта изменились. Профиль не подтверждён.	Object references changed. The profile could not be confirmed.
GUID объекта изменился. Профиль не подтверждён.	The object GUID changed. The profile could not be confirmed.
Заголовок дескриптора изменился. Профиль не подтверждён.	The descriptor header changed. The profile could not be confirmed.
Буфер памяти изменился во время снимка. Повтори проверку.	The memory buffer changed during the snapshot. Try the check again.
Заголовок дескриптора изменился во время снимка. Повтори проверку.	The descriptor header changed during the snapshot. Try the check again.
Автопроверка	Automatic check
Перемещение не подтверждено	Teleportation unconfirmed
`.trim().split('\n').map(line => line.split('\t'))));

  const defaultLanguage = /^ru(?:-|$)/i.test(global.navigator?.language || '') ? 'ru' : 'en';
  let language = defaultLanguage;
  const bindings = new Set();
  const listeners = new Set();
  const has = (key) => Object.prototype.hasOwnProperty.call(dictionary, key);

  function english(source, depth = 0) {
    if (has(source)) return dictionary[source];
    if (depth > 4) return source;
    const wrapped = /^(\s*)([\s\S]*?)(\s*)$/.exec(source);
    if (wrapped[1] || wrapped[3]) {
      return wrapped[1] + english(wrapped[2], depth + 1) + wrapped[3];
    }
    let match = /^(Полёт не подтверждён|Координаты пока недоступны|Автопроверка|Перемещение не подтверждено): ([\s\S]*)$/.exec(source);
    if (match) return dictionary[match[1]] + ': ' + english(match[2], depth + 1);
    match = /^Сборка клиента: (.*)$/.exec(source);
    if (match) return 'Client build: ' + english(match[1], depth + 1);
    match = /^(.*) \/ прототип (v?[\d.]+)$/.exec(source);
    if (match) return match[1] + ' / prototype ' + match[2];
    match = /^Карта (\d+)$/.exec(source);
    if (match) return 'Map ' + match[1];
    match = /^Текущая карта: (.+) \(map (\d+)\)\.$/.exec(source);
    if (match) return 'Current map: ' + english(match[1], depth + 1) + ' (map ' + match[2] + ').';
    match = /^(.+): координаты подставлены\. Карта назначения — (.+) \((\d+)\)\.$/.exec(source);
    if (match) return match[1] + ': coordinates filled in. Destination map: ' + english(match[2], depth + 1) + ' (' + match[3] + ').';
    match = /^Поиск персонажа… (\d+)%$/.exec(source);
    if (match) return 'Finding character… ' + match[1] + '%';
    match = /^Поиск завершён: (\d+) кандидатов\. Данные доступны в отчёте\.$/.exec(source);
    if (match) return 'Search completed: ' + match[1] + ' candidates. Details are available in the report.';
    match = /^Проверка завершена\. Кандидатов поля движения: (\d+)\.$/.exec(source);
    if (match) return 'Check completed. Movement field candidates: ' + match[1] + '.';
    match = /^Первый замер: (\d+) совпадений\. Поверни персонажа, получи новое число и нажми «После поворота»\.$/.exec(source);
    if (match) return 'First reading: ' + match[1] + ' matches. Turn your character, get a new value, then click After turning.';
    match = /^После поворота совпало полей: (\d+)\. Результат сохранён в отчёте; записи в игру не выполнялись\.$/.exec(source);
    if (match) return 'Matching fields after turning: ' + match[1] + '. The result is saved in the report; no game memory was changed.';
    match = /^Ускорение (.+) включено\. Кнопка «Выключить» возвращает обычную скорость\.$/.exec(source);
    if (match) return 'Speed ' + english(match[1], depth + 1) + ' enabled. Click Disable to restore normal speed.';
    match = /^Якорь таблицы движения R\+(\d+) не совпадает с известным профилем\.$/.exec(source);
    if (match) return 'Movement table anchor R+' + match[1] + ' does not match the known profile.';
    match = /^(\d+),(\d+)(×)$/.exec(source);
    if (match) return match[1] + '.' + match[2] + match[3];
    return source;
  }

  function t(source, values) {
    if (source == null) return '';
    const value = String(source);
    const translated = language === 'en' ? english(value) : value;
    if (!values || typeof values !== 'object') return translated;
    return translated.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (placeholder, name) =>
      Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : placeholder);
  }

  function setLanguage(next) {
    if (next !== 'en' && next !== 'ru') throw new RangeError('Unsupported language: ' + next);
    if (next === language) return language;
    language = next;
    for (const binding of bindings) binding.refresh();
    for (const listener of listeners) listener(language);
    return language;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('Language listener must be a function.');
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function bind(root) {
    if (!root || typeof root !== 'object') throw new TypeError('A DOM root is required.');
    const sourceTexts = new WeakMap();
    const sourceAttributes = new WeakMap();
    const attributes = ['aria-label', 'aria-description', 'placeholder', 'title', 'label'];
    const excluded = new Set(['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'CODE', 'PRE']);
    let disconnected = false;
    let observer;

    function renderText(node) {
      const current = node.data;
      const previous = sourceTexts.get(node);
      const source = previous && current === previous.rendered ? previous.source : current;
      const rendered = t(source);
      sourceTexts.set(node, { source, rendered });
      if (current !== rendered) node.data = rendered;
    }

    function renderAttributes(node) {
      let previous = sourceAttributes.get(node);
      if (!previous) {
        previous = new Map();
        sourceAttributes.set(node, previous);
      }
      for (const name of attributes) {
        const current = node.getAttribute(name);
        if (current === null) {
          previous.delete(name);
          continue;
        }
        const record = previous.get(name);
        const source = record && current === record.rendered ? record.source : current;
        const rendered = t(source);
        previous.set(name, { source, rendered });
        if (current !== rendered) node.setAttribute(name, rendered);
      }
    }

    function walk(node) {
      if (node.nodeType === 3) {
        renderText(node);
        return;
      }
      if (node.nodeType === 1) {
        // Opt out for diagnostics, user content, and future custom controls.
        if (node.hasAttribute('data-hwow-no-i18n')) return;
        renderAttributes(node);
        if (excluded.has(node.tagName) || node.isContentEditable) return;
      }
      for (const child of node.childNodes || []) walk(child);
    }

    function refresh() {
      if (disconnected) return;
      observer?.disconnect();
      try {
        walk(root);
      } finally {
        observer?.observe(root, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: attributes,
        });
      }
    }

    const binding = {
      refresh,
      disconnect() {
        if (disconnected) return;
        disconnected = true;
        observer?.disconnect();
        bindings.delete(binding);
      },
    };
    if (typeof global.MutationObserver === 'function') observer = new global.MutationObserver(refresh);
    bindings.add(binding);
    refresh();
    return Object.freeze(binding);
  }

  const api = Object.freeze({
    t,
    translate: t,
    setLanguage,
    subscribe,
    bind,
    defaultLanguage,
    preferenceKey: 'hwowLanguage',
    get language() { return language; },
  });
  global.HWoWI18n = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);

