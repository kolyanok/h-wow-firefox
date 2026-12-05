# H-WoW for Firefox and Chrome

**0.12.0 · experimental prerelease.** English and Russian interface for the LastHavens and ShadoPan browser clients.

| Game | WoW version | Automatic character detection |
| --- | --- | --- |
| [LastHavens](https://lasthavens.com/play) | WotLK 3.3.5 (12340) | Build `ad50558279` |
| [ShadoPan](https://play.shadopan.com/) | MoP 5.4.8 (18414) | Build `ff0e47602830` |

Features include running and flying speed 1.25–10×, flight, same-map XYZ teleport, automatic character detection and recovery after world transitions. The teleport catalog includes **68 locations: 58 for WotLK and 57 for MoP**, with separate variants where the world changed. Search accepts English and Russian names. The list automatically shows destinations on the character's current map, including Pandaria on MoP, and refreshes after portals and transport. Maps without catalog entries show an empty list; manual XYZ entry remains available.

## Install

Download the matching archive from [Releases](https://github.com/kolyanok/h-wow-firefox/releases/tag/v0.12.0).

**Firefox 109+**

1. Download `H-WoW-Firefox-0.12.0.zip`.
2. Open `about:debugging#/runtime/this-firefox` and select **Load Temporary Add-on…**.
3. Select the ZIP, or extract it and select `manifest.json`. Load it again after restarting Firefox.

**Chrome 102+**

1. Download and extract `H-WoW-Chrome-0.12.0.zip`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked**, then choose the extracted folder containing `manifest.json`.
4. Pin H-WoW if desired. Use **Reload** on the extension card after replacing its files.

Before updating, land and disable speed and flight with their buttons, or use **Disable all** when available. In 0.12.0, hiding the panel keeps modes running. Refresh the extension and game tab after replacing the files.

## Use

Log into the game world, stand still without temporary speed effects, and click H-WoW in the browser's extensions menu. Supported builds connect automatically. Enable speed and flight with their buttons. Mouse clicks on action buttons return focus to the game, preserving game keyboard and clipboard input. Text fields in the panel retain normal editing behavior.

The compact panel is 300 pixels wide on desktop. Click **−** to minimize it to a small H-WoW button, or **×** to hide the interface completely. Speed, flight and the character connection stay active. Click the small H-WoW button or the browser's extension icon to reopen the same session; a healthy connection does not run another character search. **Disable all** turns off speed and flight while retaining the connection.

Hiding the game tab or leaving the page still attempts to turn off speed and flight. Hiding the panel inside the visible game tab keeps them running.

Choose **EN** or **RU** in the header. The initial language follows the browser; the selected language is saved. Under **Teleport to XYZ**, search for a destination, select it and click **Use coordinates**, then **Teleport**. The catalog's map is detected automatically. Travel between continents using the game's regular transport.

On the two builds listed above, the panel checks the current character once per second, including while its interface is minimized or hidden. After a boat, zeppelin or portal transition, it waits for the world to load and reconnects. The selected multiplier is preserved. Re-enable speed and flight using their buttons after a transition.

Older and unknown builds allow manual GUID entry. Run `/dump UnitGUID("player")` in game chat, paste the result, click **Connect**, then **Find character**. Functions become available only when the current structure matches the client profile. The verified GUID is saved separately for each site. Automatic map filtering requires a build with automatic character detection.

The catalog draws from the [native H-WoW list](https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json) and historical WotLK/MoP database coordinates. Locations from later expansions are excluded. Coordinates were checked against database sources; each destination has not been tested in a live game. Sources are recorded in `locations.js`.

Firefox gameplay support was checked in previous releases on both clients. See the release notes for this version's automated checks and live verification. Detailed controls and diagnostics are in [README.txt](README.txt), and changes are in [CHANGELOG.md](CHANGELOG.md).

## Development

Run `node --test tests/*.test.cjs` with Node on your PATH. Build both browser packages with Python 3.9+:

```sh
python3 scripts/package.py --output ../release-0.12.0
```

The script creates browser-specific ZIPs, unpacked folders and `SHA256SUMS.txt` outside the source repository. Chrome receives its own manifest and PNG icons.

---

## По-русски

**H-WoW 0.12.0** — предварительная версия для настольных Firefox и Chrome. Поддерживает LastHavens WotLK и ShadoPan MoP. Доступны ускорение бега и полёта 1,25–10×, полёт, телепорт по XYZ в пределах текущей карты, автоматическое определение персонажа и переподключение после транспорта и порталов.

**Установка Firefox:** скачайте `H-WoW-Firefox-0.12.0.zip`, откройте `about:debugging#/runtime/this-firefox`, нажмите **Загрузить временное дополнение…** и выберите ZIP либо `manifest.json` из распакованной папки. После перезапуска Firefox загрузите дополнение снова.

**Установка Chrome:** скачайте и распакуйте `H-WoW-Chrome-0.12.0.zip`, откройте `chrome://extensions`, включите **Режим разработчика**, нажмите **Загрузить распакованное расширение** и выберите папку с `manifest.json`. После замены файлов нажмите кнопку обновления на карточке расширения.

Перед обновлением приземлитесь и выключите скорость и полёт отдельными кнопками либо кнопкой **Выключить всё**, если она доступна. В версии 0.12.0 скрытие панели сохраняет работу режимов. После замены файлов обновите расширение и игровую вкладку.

Войдите персонажем в мир, остановитесь без временных ускорений и откройте H-WoW через меню расширений. На сборках LastHavens `ad50558279` и ShadoPan `ff0e47602830` персонаж определяется автоматически. Ускорение и полёт включаются отдельными кнопками. После клика мышью по кнопкам действий фокус возвращается игре, чтобы продолжали работать клавиши и вставка из буфера. В полях панели сохраняется обычное редактирование текста.

Панель стала компактнее: её ширина на настольном экране — 300 пикселей. Кнопка **−** сворачивает её в маленькую кнопку H-WoW, а **×** полностью скрывает интерфейс. Ускорение, полёт и подключение к персонажу продолжают работать. Откройте ту же сессию маленькой кнопкой H-WoW или значком расширения: исправное подключение не запускает повторный поиск. **Выключить всё** отключает скорость и полёт, сохраняя подключение.

Скрытие игровой вкладки или уход со страницы по-прежнему пытаются выключить режимы. Скрытие панели внутри открытой игровой вкладки оставляет их работающими.

Язык **RU/EN** переключается в заголовке и запоминается. В каталоге **68 точек: 58 для WotLK и 57 для MoP**. Точки отфильтрованы по дополнению и текущей карте, названия ищутся на русском и английском. После смены карты список обновляется автоматически. Раскройте **Телепорт по XYZ**, найдите точку, нажмите **Подставить координаты**, затем **Телепорт**. Переход между континентами выполняется обычным транспортом. Если готовых точек на карте нет, остаётся ручной ввод XYZ.

После корабля, дирижабля или портала панель дожидается загрузки мира и заново определяет персонажа. Проверка выполняется раз в секунду, в том числе при свёрнутой или скрытой панели. Множитель скорости сохраняется; ускорение и полёт после перехода включаются кнопками.

На старых и неизвестных сборках используйте `/dump UnitGUID("player")`, вставьте результат в панель, нажмите **Подключиться**, затем **Найти персонажа**. GUID хранится отдельно для каждого сайта. Автофильтр карты доступен на сборках с автоматическим определением персонажа.

За основу расширенного каталога взят [список обычного H-WoW](https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json). Оставлены места WotLK/MoP, для изменённых городов используются отдельные варианты. Координаты сопоставлены с историческими базами; каждая точка отдельно в живой игре не проверялась.
