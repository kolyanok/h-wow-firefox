/* Historical WotLK/MoP locations; selecting a point does not change maps. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !globalThis.AddMeToYourAnticheatIfYouLoveHitler?.current()) return;
  if (globalThis.HWoWLocations) return;
  const data = {
  "schemaVersion": 1,
  "catalogVersion": "0.11.0",
  "sourceCatalogURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
  "sourceCatalogVersion": "0.9.2",
  "dataNotes": "Точки WotLK и MoP. Перестроенные города и перемещённые причалы/порталы разделены по версии клиента. Данные координат сверены с историческими базами; доступность в игре зависит от сервера и фазы.",
  "dataNotesEn": "WotLK and MoP locations. Rebuilt cities and relocated docks/portals are split by client family. Coordinates were checked against historical databases; in-game availability depends on the server and world phase.",
  "excludedSourceIDs": [
    "zephras-windshapers-dock",
    "zephras-high-order-dock",
    "mulgore-zephras-dock",
    "dalaran-zephras-dock",
    "midnight-dornogal-stormwind",
    "midnight-dornogal-orgrimmar",
    "midnight-valdrakken-stormwind",
    "midnight-valdrakken-orgrimmar",
    "midnight-oribos-stormwind",
    "midnight-oribos-orgrimmar",
    "midnight-boralus-stormwind",
    "midnight-azsuna-stormwind",
    "midnight-caverns-stormwind",
    "midnight-caverns-orgrimmar",
    "midnight-jade-forest-stormwind",
    "midnight-exodar-stormwind",
    "midnight-stormwind-dornogal",
    "midnight-stormwind-boralus-dock",
    "midnight-boralus-stormwind-dock",
    "midnight-silvermoon-city",
    "midnight-boralus",
    "midnight-dazaralor",
    "midnight-oribos",
    "midnight-valdrakken",
    "midnight-dornogal",
    "midnight-eversong-woods",
    "midnight-zulaman",
    "midnight-harandar",
    "midnight-voidstorm"
  ],
  "maps": [
    {
      "mapID": 0,
      "name": "Восточные королевства",
      "nameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ]
    },
    {
      "mapID": 1,
      "name": "Калимдор",
      "nameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ]
    },
    {
      "mapID": 530,
      "name": "Запределье, Луносвет и Экзодар",
      "nameEn": "Outland, Silvermoon and Exodar",
      "clientFamilies": [
        "wotlk",
        "mop"
      ]
    },
    {
      "mapID": 571,
      "name": "Нордскол",
      "nameEn": "Northrend",
      "clientFamilies": [
        "wotlk",
        "mop"
      ]
    },
    {
      "mapID": 870,
      "name": "Пандария",
      "nameEn": "Pandaria",
      "clientFamilies": [
        "mop"
      ]
    }
  ],
  "locations": [
    {
      "id": "gm-island",
      "name": "Остров ГМ",
      "aliases": [
        "GM Island",
        "GMIsland",
        "GM остров"
      ],
      "category": "Особые места",
      "map": 1,
      "mapName": "Калимдор",
      "x": 16226.2,
      "y": 16257,
      "z": 13.2022,
      "note": "Остров ГМ на карте Калимдора (1). Точка взята из базы WotLK; доступность на этом сервере не проверена.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L460",
      "sourceEntryID": 424,
      "sourceName": "GMIsland",
      "liveGameVerified": false,
      "nameEn": "GM Island",
      "noteEn": "GM Island on Kalimdor (map 1). Availability on this server has not been verified.",
      "categoryEn": "Special Places",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "gm-island",
        "midnight-gm-island-historical"
      ]
    },
    {
      "id": "thunder-bluff",
      "name": "Громовой Утёс",
      "aliases": [
        "Thunder Bluff",
        "Громовой Утес",
        "TB"
      ],
      "category": "Столицы",
      "map": 1,
      "mapName": "Калимдор",
      "x": -1277.37,
      "y": 124.804,
      "z": 131.287,
      "note": "Столица тауренов в Мулгоре.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1248",
      "sourceEntryID": 1212,
      "sourceName": "ThunderBluff",
      "liveGameVerified": false,
      "nameEn": "Thunder Bluff",
      "noteEn": "The tauren capital in Mulgore.",
      "categoryEn": "Capitals",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "thunder-bluff",
        "midnight-thunder-bluff"
      ]
    },
    {
      "id": "dalaran",
      "name": "Даларан — Нордскол",
      "aliases": [
        "Dalaran"
      ],
      "category": "Столицы",
      "map": 571,
      "mapName": "Нордскол",
      "x": 5807.98,
      "y": 588.487,
      "z": 660.94,
      "note": "Летающий Даларан WotLK на карте 571.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1434",
      "sourceEntryID": 1398,
      "sourceName": "Dalaran",
      "liveGameVerified": false,
      "nameEn": "Dalaran — Northrend",
      "noteEn": "The floating Dalaran in Northrend, map 571.",
      "categoryEn": "Capitals",
      "mapNameEn": "Northrend",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-dalaran-northrend"
      ]
    },
    {
      "id": "darnassus",
      "name": "Дарнас",
      "aliases": [
        "Darnassus"
      ],
      "category": "Столицы",
      "map": 1,
      "mapName": "Калимдор",
      "x": 9949.56,
      "y": 2284.21,
      "z": 1341.4,
      "note": "Столица ночных эльфов на Тельдрассиле.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L288",
      "sourceEntryID": 252,
      "sourceName": "Darnassus",
      "liveGameVerified": false,
      "nameEn": "Darnassus",
      "noteEn": "The night elf capital on Teldrassil.",
      "categoryEn": "Capitals",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "darnassus"
      ]
    },
    {
      "id": "silvermoon",
      "name": "Луносвет",
      "aliases": [
        "SilvermoonCity"
      ],
      "category": "Столицы",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "x": 9487.69,
      "y": -7279.2,
      "z": 14.2866,
      "note": "Столица эльфов крови; карта 530.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L905",
      "sourceEntryID": 869,
      "sourceName": "SilvermoonCity",
      "liveGameVerified": false,
      "nameEn": "Silvermoon City",
      "noteEn": "The blood elf capital, on map 530.",
      "categoryEn": "Capitals",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": []
    },
    {
      "id": "orgrimmar",
      "name": "Оргриммар — WotLK",
      "aliases": [
        "Orgrimmar",
        "Орг"
      ],
      "category": "Столицы",
      "map": 1,
      "mapName": "Калимдор",
      "x": 1629.85,
      "y": -4373.64,
      "z": 31.5573,
      "note": "Столица Орды до перестройки в Катаклизме.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L739",
      "sourceEntryID": 703,
      "sourceName": "Orgrimmar",
      "liveGameVerified": false,
      "nameEn": "Orgrimmar — WotLK",
      "noteEn": "The Horde capital before the Cataclysm rebuild.",
      "categoryEn": "Capitals",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "orgrimmar"
      ]
    },
    {
      "id": "undercity",
      "name": "Подгород",
      "aliases": [
        "Undercity",
        "UC"
      ],
      "category": "Столицы",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": 1584.14,
      "y": 240.308,
      "z": -52.1534,
      "note": "Столица Отрёкшихся под руинами Лордерона.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1299",
      "sourceEntryID": 1263,
      "sourceName": "Undercity",
      "liveGameVerified": false,
      "nameEn": "Undercity",
      "noteEn": "The Forsaken capital beneath the ruins of Lordaeron.",
      "categoryEn": "Capitals",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "undercity"
      ]
    },
    {
      "id": "ironforge",
      "name": "Стальгорн",
      "aliases": [
        "Ironforge",
        "IF"
      ],
      "category": "Столицы",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -4918.88,
      "y": -940.406,
      "z": 501.564,
      "note": "Столица дворфов и гномов в Дун Мороге.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L543",
      "sourceEntryID": 507,
      "sourceName": "Ironforge",
      "liveGameVerified": false,
      "nameEn": "Ironforge",
      "noteEn": "The dwarven and gnomish capital in Dun Morogh.",
      "categoryEn": "Capitals",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "ironforge",
        "midnight-ironforge"
      ]
    },
    {
      "id": "shattrath",
      "name": "Шаттрат",
      "aliases": [
        "Shattrath"
      ],
      "category": "Столицы",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "x": -1838.16,
      "y": 5301.79,
      "z": -12.428,
      "note": "Нейтральная столица Запределья.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L895",
      "sourceEntryID": 859,
      "sourceName": "Shattrath",
      "liveGameVerified": false,
      "nameEn": "Shattrath City",
      "noteEn": "The neutral capital of Outland.",
      "categoryEn": "Capitals",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shattrath"
      ]
    },
    {
      "id": "stormwind",
      "name": "Штормград",
      "aliases": [
        "Stormwind",
        "SW"
      ],
      "category": "Столицы",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -8833.38,
      "y": 628.628,
      "z": 94.0066,
      "note": "Столица Альянса в Элвиннском лесу.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L990",
      "sourceEntryID": 954,
      "sourceName": "Stormwind",
      "liveGameVerified": false,
      "nameEn": "Stormwind City",
      "noteEn": "The Alliance capital in Elwynn Forest.",
      "categoryEn": "Capitals",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "stormwind",
        "midnight-stormwind"
      ]
    },
    {
      "id": "exodar",
      "name": "Экзодар",
      "aliases": [
        "TheExodar"
      ],
      "category": "Столицы",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "x": -3965.7,
      "y": -11653.6,
      "z": -138.844,
      "note": "Столица дренеев. В WotLK находится на карте 530, как и Луносвет.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1091",
      "sourceEntryID": 1055,
      "sourceName": "TheExodar",
      "liveGameVerified": false,
      "nameEn": "The Exodar",
      "noteEn": "The draenei capital, on map 530 alongside Silvermoon.",
      "categoryEn": "Capitals",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-exodar"
      ]
    },
    {
      "id": "durotar-zeppelin",
      "name": "Оргриммар: башня дирижаблей",
      "aliases": [
        "Durotar Zeppelin",
        "DurotarZeppelin",
        "Оргриммар дирижабль"
      ],
      "category": "Транспорт",
      "map": 1,
      "mapName": "Калимдор",
      "x": 1340.98,
      "y": -4638.58,
      "z": 53.5445,
      "note": "Башня дирижаблей в Дуротаре, у Оргриммара. Классическая точка на башне.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L345",
      "sourceEntryID": 309,
      "sourceName": "DurotarZeppelin",
      "liveGameVerified": false,
      "nameEn": "Orgrimmar — WotLK zeppelin tower",
      "noteEn": "The old zeppelin tower outside Orgrimmar, before Cataclysm.",
      "categoryEn": "Transport",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "durotar-zeppelin"
      ]
    },
    {
      "id": "tirisfal-zeppelin",
      "name": "Подгород: башня дирижаблей",
      "aliases": [
        "Tirisfal Glades Zeppelin",
        "TirisfalGladesZeppelin",
        "Подгород дирижабль"
      ],
      "category": "Транспорт",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": 2063.35,
      "y": 273.607,
      "z": 94.1076,
      "note": "Башня дирижаблей в Тирисфальских лесах, у Подгорода. Классическая точка на башне.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1260",
      "sourceEntryID": 1224,
      "sourceName": "TirisfalGladesZeppelin",
      "liveGameVerified": false,
      "nameEn": "Undercity — zeppelin tower",
      "noteEn": "The zeppelin tower in Tirisfal Glades near Undercity.",
      "categoryEn": "Transport",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "tirisfal-zeppelin"
      ]
    },
    {
      "id": "dark-portal",
      "name": "Тёмный портал — Выжженные земли",
      "aliases": [
        "TheDarkPortal"
      ],
      "category": "Транспорт",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -11840.1,
      "y": -3196.63,
      "z": -29.6059,
      "note": "Азеротская сторона портала; переход в Запределье выполняется обычным входом в портал.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1072",
      "sourceEntryID": 1036,
      "sourceName": "TheDarkPortal",
      "liveGameVerified": false,
      "nameEn": "The Dark Portal — Blasted Lands",
      "noteEn": "The Azeroth side. Enter the portal normally to reach Outland.",
      "categoryEn": "Transport",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": []
    },
    {
      "id": "auberdine",
      "name": "Аубердин — WotLK",
      "aliases": [
        "Auberdine"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": 6501.4,
      "y": 481.607,
      "z": 6.27062,
      "note": "Город Альянса на Тёмных берегах. Точка в городе, не на посадочном пирсе.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L96",
      "sourceEntryID": 60,
      "sourceName": "Auberdine",
      "liveGameVerified": false,
      "nameEn": "Auberdine — WotLK",
      "noteEn": "The Alliance town in Darkshore before its destruction. This is a town point, not a boat dock.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "auberdine"
      ]
    },
    {
      "id": "brill",
      "name": "Брилл",
      "aliases": [
        "Brill"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": 2259.25,
      "y": 290.43,
      "z": 34.1137,
      "note": "Поселение Отрёкшихся в Тирисфальских лесах.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L203",
      "sourceEntryID": 167,
      "sourceName": "Brill",
      "liveGameVerified": false,
      "nameEn": "Brill",
      "noteEn": "A Forsaken town in Tirisfal Glades.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "brill"
      ]
    },
    {
      "id": "menethil-harbor",
      "name": "Гавань Менетилов",
      "aliases": [
        "Menethil Harbor",
        "Menethil Harbour"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -3769.32,
      "y": -744.26,
      "z": 8.01027,
      "note": "Порт Альянса в Болотине. Точка в городе, не на посадочном пирсе.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L651",
      "sourceEntryID": 615,
      "sourceName": "MenethilHarbor",
      "liveGameVerified": false,
      "nameEn": "Menethil Harbor",
      "noteEn": "The Alliance port in the Wetlands. This is a town point, not a boat dock.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "menethil-harbor"
      ]
    },
    {
      "id": "goldshire",
      "name": "Златоземье",
      "aliases": [
        "Goldshire"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -9448.55,
      "y": 68.236,
      "z": 56.3225,
      "note": "Поселение Альянса в Элвиннском лесу.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L471",
      "sourceEntryID": 435,
      "sourceName": "Goldshire",
      "liveGameVerified": false,
      "nameEn": "Goldshire",
      "noteEn": "An Alliance town in Elwynn Forest.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "goldshire",
        "midnight-goldshire"
      ]
    },
    {
      "id": "ratchet",
      "name": "Кабестан",
      "aliases": [
        "Ratchet"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": -956.664,
      "y": -3754.71,
      "z": 5.33239,
      "note": "Нейтральный порт в Степях. Городская точка; причал корабля вынесен отдельно.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L768",
      "sourceEntryID": 732,
      "sourceName": "Ratchet",
      "liveGameVerified": false,
      "nameEn": "Ratchet",
      "noteEn": "A neutral port in the Barrens. The boat dock has a separate point.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "ratchet",
        "midnight-ratchet"
      ]
    },
    {
      "id": "cenarion-hold",
      "name": "Крепость Кенария",
      "aliases": [
        "Cenarion Hold",
        "CenarionHold"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": -6818.09,
      "y": 733.814,
      "z": 41.5661,
      "note": "Опорный пункт Круга Кенария в Силитусе.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L236",
      "sourceEntryID": 200,
      "sourceName": "CenarionHold",
      "liveGameVerified": false,
      "nameEn": "Cenarion Hold",
      "noteEn": "The Cenarion Circle outpost in Silithus.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "cenarion-hold"
      ]
    },
    {
      "id": "everlook",
      "name": "Круговзор",
      "aliases": [
        "Everlook"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": 6725.69,
      "y": -4619.44,
      "z": 720.909,
      "note": "Нейтральный гоблинский город в Зимних Ключах.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L381",
      "sourceEntryID": 345,
      "sourceName": "Everlook",
      "liveGameVerified": false,
      "nameEn": "Everlook",
      "noteEn": "A neutral goblin town in Winterspring.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "everlook",
        "midnight-everlook"
      ]
    },
    {
      "id": "gromgol",
      "name": "Лагерь Гром'гол",
      "aliases": [
        "Grom'gol Base Camp",
        "Gromgol",
        "Grom'gol"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -12388.9,
      "y": 172.578,
      "z": 2.83358,
      "note": "Поселение Орды в Тернистой долине. Точка в лагере, не на башне дирижаблей.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L485",
      "sourceEntryID": 449,
      "sourceName": "GromgolBaseCamp",
      "liveGameVerified": false,
      "nameEn": "Grom'gol Base Camp",
      "noteEn": "A Horde camp in Stranglethorn Vale. The zeppelin tower has a separate point.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "gromgol"
      ]
    },
    {
      "id": "nighthaven",
      "name": "Лунная поляна — Ночная Гавань",
      "aliases": [
        "Nighthaven",
        "Moonglade",
        "Moonglade",
        "Лунная поляна"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": 7966.85,
      "y": -2491.04,
      "z": 487.734,
      "note": "Поселение в Лунной поляне.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L707",
      "sourceEntryID": 671,
      "sourceName": "Nighthaven",
      "liveGameVerified": false,
      "nameEn": "Nighthaven — Moonglade",
      "noteEn": "A settlement in Moonglade.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "nighthaven",
        "midnight-nighthaven"
      ]
    },
    {
      "id": "tarren-mill",
      "name": "Мельница Таррен",
      "aliases": [
        "Tarren Mill",
        "TarrenMill"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -34.1467,
      "y": -923.366,
      "z": 54.5576,
      "note": "Поселение Орды в предгорьях Хилсбрада.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1019",
      "sourceEntryID": 983,
      "sourceName": "TarrenMill",
      "liveGameVerified": false,
      "nameEn": "Tarren Mill",
      "noteEn": "A Horde settlement in the Hillsbrad Foothills.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "tarren-mill"
      ]
    },
    {
      "id": "crossroads",
      "name": "Перекрёсток",
      "aliases": [
        "The Crossroads",
        "Crossroads",
        "Перекресток"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": -452.84,
      "y": -2650.76,
      "z": 95.5209,
      "note": "Поселение Орды в Степях.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1065",
      "sourceEntryID": 1029,
      "sourceName": "TheCrossroads",
      "liveGameVerified": false,
      "nameEn": "The Crossroads",
      "noteEn": "A Horde settlement in the Barrens.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "crossroads",
        "midnight-crossroads"
      ]
    },
    {
      "id": "booty-bay",
      "name": "Пиратская Бухта",
      "aliases": [
        "Booty Bay",
        "BootyBay",
        "BB"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -14297.2,
      "y": 530.993,
      "z": 8.77916,
      "note": "Нейтральный город в Тернистой долине. Городская точка; причал корабля вынесен отдельно.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L184",
      "sourceEntryID": 148,
      "sourceName": "BootyBay",
      "liveGameVerified": false,
      "nameEn": "Booty Bay",
      "noteEn": "A neutral town in Stranglethorn Vale. The boat dock has a separate point.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "booty-bay",
        "midnight-booty-bay"
      ]
    },
    {
      "id": "gadgetzan",
      "name": "Прибамбасск",
      "aliases": [
        "Gadgetzan",
        "Гаджетзан"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": -7177.15,
      "y": -3785.34,
      "z": 8.36981,
      "note": "Нейтральный гоблинский город в Танарисе.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L446",
      "sourceEntryID": 410,
      "sourceName": "Gadgetzan",
      "liveGameVerified": false,
      "nameEn": "Gadgetzan",
      "noteEn": "A neutral goblin town in Tanaris.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "gadgetzan",
        "midnight-gadgetzan"
      ]
    },
    {
      "id": "lakeshire",
      "name": "Приозерье",
      "aliases": [
        "Lakeshire"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -9266.59,
      "y": -2188.77,
      "z": 64.0892,
      "note": "Поселение Альянса в Красногорье.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L592",
      "sourceEntryID": 556,
      "sourceName": "Lakeshire",
      "liveGameVerified": false,
      "nameEn": "Lakeshire",
      "noteEn": "An Alliance town in the Redridge Mountains.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "lakeshire",
        "midnight-lakeshire"
      ]
    },
    {
      "id": "darkshire",
      "name": "Темнолесье",
      "aliases": [
        "Darkshire"
      ],
      "category": "Города",
      "map": 0,
      "mapName": "Восточные королевства",
      "x": -10573,
      "y": -1182.51,
      "z": 28.0148,
      "note": "Поселение Альянса в Сумеречном лесу.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L284",
      "sourceEntryID": 248,
      "sourceName": "Darkshire",
      "liveGameVerified": false,
      "nameEn": "Darkshire",
      "noteEn": "An Alliance town in Duskwood.",
      "categoryEn": "Towns",
      "mapNameEn": "Eastern Kingdoms",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "darkshire",
        "midnight-darkshire"
      ]
    },
    {
      "id": "theramore",
      "name": "Терамор — WotLK",
      "aliases": [
        "Theramore",
        "Theramore Isle"
      ],
      "category": "Города",
      "map": 1,
      "mapName": "Калимдор",
      "x": -3641.3,
      "y": -4358.93,
      "z": 8.35467,
      "note": "Город Альянса до сценария разрушения в MoP.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1157",
      "sourceEntryID": 1121,
      "sourceName": "Theramore",
      "liveGameVerified": false,
      "nameEn": "Theramore — WotLK",
      "noteEn": "The Alliance town in Dustwallow Marsh before the MoP destruction scenario.",
      "categoryEn": "Towns",
      "mapNameEn": "Kalimdor",
      "clientFamilies": [
        "wotlk"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "theramore"
      ]
    },
    {
      "id": "nagrand",
      "name": "Награнд",
      "aliases": [
        "Nagrand"
      ],
      "category": "Запределье",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "x": -1145.95,
      "y": 8182.35,
      "z": 3.60249,
      "note": "Награнд версии The Burning Crusade, карта 530.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L688",
      "sourceEntryID": 652,
      "sourceName": "Nagrand",
      "liveGameVerified": false,
      "nameEn": "Nagrand — Outland",
      "noteEn": "The Burning Crusade version of Nagrand, map 530.",
      "categoryEn": "Outland",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": []
    },
    {
      "id": "hellfire-peninsula",
      "name": "Полуостров Адского Пламени",
      "aliases": [
        "HellfirePeninsula"
      ],
      "category": "Запределье",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "x": -211.237,
      "y": 4278.54,
      "z": 86.5678,
      "note": "Точка в открытой зоне Запределья.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L511",
      "sourceEntryID": 475,
      "sourceName": "HellfirePeninsula",
      "liveGameVerified": false,
      "nameEn": "Hellfire Peninsula",
      "noteEn": "An open-world location in Outland.",
      "categoryEn": "Outland",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": []
    },
    {
      "id": "borean-tundra",
      "name": "Борейская тундра",
      "aliases": [
        "BoreanTundra"
      ],
      "category": "Нордскол",
      "map": 571,
      "mapName": "Нордскол",
      "x": 3256.57,
      "y": 5278.23,
      "z": 40.8046,
      "note": "Точка в открытой зоне Нордскола.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1436",
      "sourceEntryID": 1400,
      "sourceName": "BoreanTundra",
      "liveGameVerified": false,
      "nameEn": "Borean Tundra",
      "noteEn": "An open-world location in Northrend.",
      "categoryEn": "Northrend",
      "mapNameEn": "Northrend",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": []
    },
    {
      "id": "howling-fjord",
      "name": "Ревущий фьорд",
      "aliases": [
        "HowlingFjord"
      ],
      "category": "Нордскол",
      "map": 571,
      "mapName": "Нордскол",
      "x": 1902.15,
      "y": -4883.91,
      "z": 171.363,
      "note": "Точка в открытой зоне Нордскола.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1437",
      "sourceEntryID": 1401,
      "sourceName": "HowlingFjord",
      "liveGameVerified": false,
      "nameEn": "Howling Fjord",
      "noteEn": "An open-world location in Northrend.",
      "categoryEn": "Northrend",
      "mapNameEn": "Northrend",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": []
    },
    {
      "id": "ratchet-boat-dock",
      "name": "Кабестан — у причала",
      "nameEn": "Ratchet — dockside",
      "aliases": [
        "Ratchet",
        "Кабестан",
        "Wharfmaster Dizzywig",
        "Диззиг"
      ],
      "category": "Транспорт",
      "categoryEn": "Transport",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": -985.599,
      "y": -3796.71,
      "z": 5.20934,
      "note": "Неподвижная точка у смотрителя пристани. Отсюда дойди до трапа и дождись корабля; это берег, а не координаты движущегося судна. Кабестан ↔ Пиратская Бухта. Континент меняется во время обычной поездки на корабле.",
      "noteEn": "The Ratchet–Booty Bay boat dock. Wait for the boat and board it. Ratchet ↔ Booty Bay. The continent changes during the normal boat journey.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L14374",
      "sourceEntryID": 3453,
      "sourceName": "3453",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "ratchet-boat-dock",
        "midnight-ratchet-dock"
      ]
    },
    {
      "id": "booty-bay-boat-dock",
      "name": "Пиратская Бухта — у причала",
      "nameEn": "Booty Bay — dockside",
      "aliases": [
        "Booty Bay",
        "BootyBay",
        "Пиратская Бухта",
        "Wharfmaster Lozgil",
        "Лозгил"
      ],
      "category": "Транспорт",
      "categoryEn": "Transport",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -14298.2,
      "y": 539.636,
      "z": 8.9337,
      "note": "Неподвижная точка у смотрителя пристани. Отсюда дойди до трапа и дождись корабля; это берег, а не координаты движущегося судна. Кабестан ↔ Пиратская Бухта. Континент меняется во время обычной поездки на корабле.",
      "noteEn": "The Ratchet–Booty Bay boat dock. Wait for the boat and board it. Ratchet ↔ Booty Bay. The continent changes during the normal boat journey.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L247",
      "sourceEntryID": 4631,
      "sourceName": "4631",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "booty-bay-boat-dock",
        "midnight-bootybay-dock"
      ]
    },
    {
      "id": "kharanos",
      "name": "Каранос",
      "nameEn": "Kharanos",
      "aliases": [
        "Kharanos"
      ],
      "category": "Поселения",
      "categoryEn": "Settlements",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -5597.31,
      "y": -483.398,
      "z": 396.981,
      "note": "Поселение дворфов в Дун Мороге.",
      "noteEn": "A dwarven settlement in Dun Morogh.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L576",
      "sourceEntryID": 535,
      "sourceName": "Kharanos",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-kharanos"
      ]
    },
    {
      "id": "razor-hill",
      "name": "Колючий холм",
      "nameEn": "Razor Hill",
      "aliases": [
        "RazorHill",
        "Razor Hill"
      ],
      "category": "Поселения",
      "categoryEn": "Settlements",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 326.81,
      "y": -4706.65,
      "z": 15.3665,
      "note": "Поселение Орды в Дуротаре.",
      "noteEn": "A Horde settlement in Durotar.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L786",
      "sourceEntryID": 745,
      "sourceName": "RazorHill",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-razor-hill"
      ]
    },
    {
      "id": "caverns-of-time",
      "name": "Пещеры Времени",
      "nameEn": "Caverns of Time",
      "aliases": [
        "CavernsOfTime",
        "Caverns of Time",
        "CoT"
      ],
      "category": "Популярные места",
      "categoryEn": "Popular Places",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": -8204.88,
      "y": -4495.25,
      "z": 9.0091,
      "note": "Точка в районе пещер в Танарисе.",
      "noteEn": "A location near the caverns in Tanaris.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L237",
      "sourceEntryID": 196,
      "sourceName": "CavernsOfTime",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-caverns-of-time"
      ]
    },
    {
      "id": "lights-hope-chapel",
      "name": "Часовня Последней Надежды",
      "nameEn": "Light's Hope Chapel",
      "aliases": [
        "LightsHopeChapel",
        "Light's Hope Chapel"
      ],
      "category": "Популярные места",
      "categoryEn": "Popular Places",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": 2279.65,
      "y": -5310.01,
      "z": 87.0759,
      "note": "Точка в Восточных Чумных землях.",
      "noteEn": "A location in the Eastern Plaguelands.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L608",
      "sourceEntryID": 567,
      "sourceName": "LightsHopeChapel",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-lights-hope-chapel"
      ]
    },
    {
      "id": "blackrock-mountain",
      "name": "Чёрная гора",
      "nameEn": "Blackrock Mountain",
      "aliases": [
        "BlackrockMountain",
        "Blackrock Mountain",
        "Черная гора"
      ],
      "category": "Популярные места",
      "categoryEn": "Popular Places",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -7494.94,
      "y": -1123.49,
      "z": 265.547,
      "note": "Точка в Чёрной горе.",
      "noteEn": "A location inside Blackrock Mountain.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L142",
      "sourceEntryID": 101,
      "sourceName": "BlackrockMountain",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-blackrock-mountain"
      ]
    },
    {
      "id": "karazhan",
      "name": "Каражан",
      "nameEn": "Karazhan",
      "aliases": [
        "Karazhan"
      ],
      "category": "Популярные места",
      "categoryEn": "Popular Places",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -11118.9,
      "y": -2010.33,
      "z": 47.0819,
      "note": "Точка у Каражана на Перевале Мёртвого Ветра.",
      "noteEn": "A location near Karazhan in Deadwind Pass.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L572",
      "sourceEntryID": 531,
      "sourceName": "Karazhan",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-karazhan"
      ]
    },
    {
      "id": "stormwind-northrend-dock",
      "name": "Штормград — корабль в Нордскол",
      "nameEn": "Stormwind — boat to Northrend",
      "aliases": [
        "Stormwind Harbor",
        "Northrend",
        "Borean Tundra",
        "Leesha Tannerby"
      ],
      "category": "Порты",
      "categoryEn": "Docks",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -8302.65,
      "y": 1401.96,
      "z": 5.31355,
      "note": "Неподвижная точка рядом с Leesha Tannerby у посадки. Дождись корабля и поднимись на борт. Маршрут Альянса. Штормград ↔ Крепость Отваги, Борейская тундра. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Leesha Tannerby. Wait for the boat and board it. Alliance route. Stormwind ↔ Valiance Keep, Borean Tundra. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L115101",
      "sourceEntryID": 26548,
      "sourceName": "26548",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-stormwind-northrend-dock"
      ]
    },
    {
      "id": "valiance-stormwind-dock",
      "name": "Крепость Отваги — корабль в Штормград",
      "nameEn": "Valiance Keep — boat to Stormwind",
      "aliases": [
        "Valiance Keep",
        "Borean Tundra",
        "Борейская тундра",
        "Nelno Copperbeam"
      ],
      "category": "Порты",
      "categoryEn": "Docks",
      "map": 571,
      "mapName": "Нордскол",
      "mapNameEn": "Northrend",
      "x": 2235.69,
      "y": 5129.31,
      "z": 5.42705,
      "note": "Неподвижная точка рядом с Nelno Copperbeam у посадки. Дождись корабля и поднимись на борт. Маршрут Альянса. Крепость Отваги ↔ Штормград. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Nelno Copperbeam. Wait for the boat and board it. Alliance route. Valiance Keep ↔ Stormwind. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L108085",
      "sourceEntryID": 26549,
      "sourceName": "26549",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-valiance-stormwind-dock"
      ]
    },
    {
      "id": "valgarde-menethil-dock",
      "name": "Валгард — корабль в Менетил",
      "nameEn": "Valgarde — boat to Menethil Harbor",
      "aliases": [
        "Valgarde",
        "Howling Fjord",
        "Ревущий фьорд",
        "Basil Crowe"
      ],
      "category": "Порты",
      "categoryEn": "Docks",
      "map": 571,
      "mapName": "Нордскол",
      "mapNameEn": "Northrend",
      "x": 594.461,
      "y": -5104.74,
      "z": 5.34373,
      "note": "Неподвижная точка рядом с Basil Crowe у посадки. Дождись корабля и поднимись на борт. Маршрут Альянса. Валгард ↔ Гавань Менетилов. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Basil Crowe. Wait for the boat and board it. Alliance route. Valgarde ↔ Menethil Harbor. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L84961",
      "sourceEntryID": 26547,
      "sourceName": "26547",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-valgarde-menethil-dock"
      ]
    },
    {
      "id": "warsong-orgrimmar-zeppelin",
      "name": "Крепость Песни Войны — в Оргриммар",
      "nameEn": "Warsong Hold — zeppelin to Orgrimmar",
      "aliases": [
        "Warsong Hold",
        "Borean Tundra",
        "Борейская тундра",
        "Nargo Screwbore"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 571,
      "mapName": "Нордскол",
      "mapNameEn": "Northrend",
      "x": 2817.72,
      "y": 6177.08,
      "z": 122.207,
      "note": "Неподвижная точка рядом с Nargo Screwbore у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Крепость Песни Войны ↔ Оргриммар. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Nargo Screwbore. Wait for the zeppelin and board it. Horde route. Warsong Hold ↔ Orgrimmar. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L119486",
      "sourceEntryID": 26538,
      "sourceName": "26538",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-warsong-orgrimmar-zeppelin"
      ]
    },
    {
      "id": "gromgol-orgrimmar-zeppelin",
      "name": "Громгол — дирижабль в Оргриммар",
      "nameEn": "Grom'gol — zeppelin to Orgrimmar",
      "aliases": [
        "Gromgol",
        "Stranglethorn Vale",
        "Тернистая долина",
        "Nez'raz"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -12441.3,
      "y": 215.018,
      "z": 31.3224,
      "note": "Неподвижная точка рядом с Nez'raz у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Громгол ↔ Оргриммар. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Nez'raz. Wait for the zeppelin and board it. Horde route. Grom'gol ↔ Orgrimmar. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L431",
      "sourceEntryID": 3149,
      "sourceName": "3149",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-gromgol-orgrimmar-zeppelin"
      ]
    },
    {
      "id": "thunderbluff-orgrimmar-zeppelin",
      "name": "Громовой Утёс — дирижабль в Оргриммар",
      "nameEn": "Thunder Bluff — zeppelin to Orgrimmar",
      "aliases": [
        "Thunder Bluff",
        "Orgrimmar",
        "Мулгор",
        "Krendle Bigpockets"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": -1032.5,
      "y": 313.137,
      "z": 135.003,
      "note": "Неподвижная точка рядом с Krendle Bigpockets у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Громовой Утёс ↔ Оргриммар. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Krendle Bigpockets. Wait for the zeppelin and board it. Horde route. Thunder Bluff ↔ Orgrimmar. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L139837",
      "sourceEntryID": 34766,
      "sourceName": "34766",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-thunderbluff-orgrimmar-zeppelin"
      ]
    },
    {
      "id": "tirisfal-orgrimmar-platform",
      "name": "Тирисфаль — площадка рейса в Оргриммар",
      "nameEn": "Tirisfal — departure platform for Orgrimmar",
      "aliases": [
        "Tirisfal",
        "Undercity",
        "Подгород",
        "Zapetta"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": 2064.01,
      "y": 288.57,
      "z": 97.1146,
      "note": "Точка посадки на дирижабль. Дождись транспорта и поднимись на борт.",
      "noteEn": "A zeppelin boarding point. Wait for the transport and board it.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L31905",
      "sourceEntryID": 9566,
      "sourceName": "9566",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-tirisfal-orgrimmar-platform"
      ]
    },
    {
      "id": "orgrimmar-borean-zeppelin",
      "name": "Оргриммар — дирижабль в Нордскол",
      "nameEn": "Orgrimmar — zeppelin to Northrend",
      "aliases": [
        "Orgrimmar",
        "Borean Tundra",
        "Борейская тундра",
        "Greeb Ramrocket"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1761.23,
      "y": -4285.36,
      "z": 133.191,
      "note": "Неподвижная точка рядом с Greeb Ramrocket у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Оргриммар ↔ Крепость Песни Войны, Борейская тундра. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Greeb Ramrocket. Wait for the zeppelin and board it. Horde route. Orgrimmar ↔ Warsong Hold, Borean Tundra. Continue your journey using the normal transport.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 26537,
      "sourceName": "26537",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-borean-zeppelin"
      ]
    },
    {
      "id": "orgrimmar-borean-zeppelin-wotlk",
      "name": "Оргриммар — дирижабль в Нордскол — WotLK",
      "nameEn": "Orgrimmar — zeppelin to Northrend — WotLK",
      "aliases": [
        "Orgrimmar",
        "Borean Tundra",
        "Борейская тундра",
        "Greeb Ramrocket"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1174.13,
      "y": -4152.37,
      "z": 51.746,
      "note": "Неподвижная точка рядом с Greeb Ramrocket у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Оргриммар ↔ Крепость Песни Войны, Борейская тундра. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Greeb Ramrocket. Wait for the zeppelin and board it. Horde route. Orgrimmar ↔ Warsong Hold, Borean Tundra. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L139867",
      "sourceEntryID": 26537,
      "sourceName": "26537",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-borean-zeppelin"
      ]
    },
    {
      "id": "orgrimmar-gromgol-zeppelin",
      "name": "Оргриммар — дирижабль в Громгол",
      "nameEn": "Orgrimmar — zeppelin to Grom'gol",
      "aliases": [
        "Orgrimmar",
        "Gromgol",
        "Тернистая долина",
        "Snurk Bucksquick"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1870.38,
      "y": -4416.25,
      "z": 135.316,
      "note": "Неподвижная точка рядом с Snurk Bucksquick у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Оргриммар ↔ Громгол. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Snurk Bucksquick. Wait for the zeppelin and board it. Horde route. Orgrimmar ↔ Grom'gol. Continue your journey using the normal transport.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 12136,
      "sourceName": "12136",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-gromgol-zeppelin"
      ]
    },
    {
      "id": "orgrimmar-gromgol-zeppelin-wotlk",
      "name": "Оргриммар — дирижабль в Громгол — WotLK",
      "nameEn": "Orgrimmar — zeppelin to Grom'gol — WotLK",
      "aliases": [
        "Orgrimmar",
        "Gromgol",
        "Тернистая долина",
        "Snurk Bucksquick"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1354.03,
      "y": -4642.61,
      "z": 53.6269,
      "note": "Неподвижная точка рядом с Snurk Bucksquick у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Оргриммар ↔ Громгол. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Snurk Bucksquick. Wait for the zeppelin and board it. Horde route. Orgrimmar ↔ Grom'gol. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L3513",
      "sourceEntryID": 12136,
      "sourceName": "12136",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-gromgol-zeppelin"
      ]
    },
    {
      "id": "orgrimmar-thunderbluff-zeppelin",
      "name": "Оргриммар — дирижабль в Громовой Утёс",
      "nameEn": "Orgrimmar — zeppelin to Thunder Bluff",
      "aliases": [
        "Orgrimmar",
        "Thunder Bluff",
        "Мулгор",
        "Zelli Hotnozzle"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1736.54,
      "y": -4254.72,
      "z": 133.191,
      "note": "Неподвижная точка рядом с Zelli Hotnozzle у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Оргриммар ↔ Громовой Утёс. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Zelli Hotnozzle. Wait for the zeppelin and board it. Horde route. Orgrimmar ↔ Thunder Bluff. Continue your journey using the normal transport.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 34765,
      "sourceName": "34765",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-thunderbluff-zeppelin"
      ]
    },
    {
      "id": "orgrimmar-thunderbluff-zeppelin-wotlk",
      "name": "Оргриммар — дирижабль в Громовой Утёс — WotLK",
      "nameEn": "Orgrimmar — zeppelin to Thunder Bluff — WotLK",
      "aliases": [
        "Orgrimmar",
        "Thunder Bluff",
        "Мулгор",
        "Zelli Hotnozzle"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1149.01,
      "y": -4151.95,
      "z": 51.746,
      "note": "Неподвижная точка рядом с Zelli Hotnozzle у посадки. Дождись дирижабля и поднимись на борт. Маршрут Орды. Оргриммар ↔ Громовой Утёс. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Zelli Hotnozzle. Wait for the zeppelin and board it. Horde route. Orgrimmar ↔ Thunder Bluff. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L139866",
      "sourceEntryID": 34765,
      "sourceName": "34765",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-thunderbluff-zeppelin"
      ]
    },
    {
      "id": "orgrimmar-tirisfal-platform",
      "name": "Оргриммар — площадка рейса в Тирисфаль",
      "nameEn": "Orgrimmar — departure platform for Tirisfal",
      "aliases": [
        "Orgrimmar",
        "Tirisfal",
        "Подгород",
        "Frezza"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1839.09,
      "y": -4393.62,
      "z": 135.316,
      "note": "Точка посадки на дирижабль. Дождись транспорта и поднимись на борт.",
      "noteEn": "A zeppelin boarding point. Wait for the transport and board it.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 9564,
      "sourceName": "9564",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-tirisfal-platform"
      ]
    },
    {
      "id": "orgrimmar-tirisfal-platform-wotlk",
      "name": "Оргриммар — площадка рейса в Тирисфаль — WotLK",
      "nameEn": "Orgrimmar — departure platform for Tirisfal — WotLK",
      "aliases": [
        "Orgrimmar",
        "Tirisfal",
        "Подгород",
        "Frezza"
      ],
      "category": "Дирижабли",
      "categoryEn": "Zeppelins",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1331.11,
      "y": -4649.45,
      "z": 53.6269,
      "note": "Точка посадки на дирижабль. Дождись транспорта и поднимись на борт.",
      "noteEn": "A zeppelin boarding point. Wait for the transport and board it.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L3514",
      "sourceEntryID": 9564,
      "sourceName": "9564",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar-tirisfal-platform"
      ]
    },
    {
      "id": "menethil-valgarde-dock",
      "name": "Менетил — корабль в Ревущий фьорд",
      "nameEn": "Menethil Harbor — boat to Howling Fjord",
      "aliases": [
        "Menethil Harbor",
        "Howling Fjord",
        "Болотина",
        "Ludin Farrow"
      ],
      "category": "Порты",
      "categoryEn": "Docks",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -3709.51,
      "y": -575.014,
      "z": 4.1328,
      "note": "Неподвижная точка рядом с Ludin Farrow у посадки. Дождись корабля и поднимись на борт. Маршрут Альянса. Гавань Менетилов ↔ Валгард, Ревущий фьорд. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Ludin Farrow. Wait for the boat and board it. Alliance route. Menethil Harbor ↔ Valgarde, Howling Fjord. Continue your journey using the normal transport.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 26546,
      "sourceName": "26546",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-menethil-valgarde-dock"
      ]
    },
    {
      "id": "menethil-valgarde-dock-wotlk",
      "name": "Менетил — корабль в Ревущий фьорд — WotLK",
      "nameEn": "Menethil Harbor — boat to Howling Fjord — WotLK",
      "aliases": [
        "Menethil Harbor",
        "Howling Fjord",
        "Болотина",
        "Ludin Farrow"
      ],
      "category": "Порты",
      "categoryEn": "Docks",
      "map": 0,
      "mapName": "Восточные королевства",
      "mapNameEn": "Eastern Kingdoms",
      "x": -3726.61,
      "y": -576.766,
      "z": 4.64331,
      "note": "Неподвижная точка рядом с Ludin Farrow у посадки. Дождись корабля и поднимись на борт. Маршрут Альянса. Гавань Менетилов ↔ Валгард, Ревущий фьорд. Продолжи путь на обычном транспорте.",
      "noteEn": "Stationary boarding point near Ludin Farrow. Wait for the boat and board it. Alliance route. Menethil Harbor ↔ Valgarde, Howling Fjord. Continue your journey using the normal transport.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/creature.sql#L1613",
      "sourceEntryID": 26546,
      "sourceName": "26546",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-menethil-valgarde-dock"
      ]
    },
    {
      "id": "orgrimmar-mop",
      "name": "Оргриммар — MoP",
      "nameEn": "Orgrimmar — MoP",
      "aliases": [
        "Orgrimmar",
        "Орг"
      ],
      "category": "Столицы",
      "categoryEn": "Capitals",
      "map": 1,
      "mapName": "Калимдор",
      "mapNameEn": "Kalimdor",
      "x": 1569.97,
      "y": -4397.41,
      "z": 16.0472,
      "note": "Столица Орды после перестройки в Катаклизме.",
      "noteEn": "The Horde capital after the Cataclysm rebuild.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 703,
      "sourceName": "Orgrimmar",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-orgrimmar"
      ]
    },
    {
      "id": "shrine-seven-stars",
      "name": "Святилище Семи Звёзд",
      "nameEn": "Shrine of Seven Stars",
      "aliases": [
        "ShrineOfSevenStars",
        "Shrine of Seven Stars",
        "Святилище Семи Звезд"
      ],
      "category": "Хабы дополнений",
      "categoryEn": "Expansion Hubs",
      "map": 870,
      "mapName": "Пандария",
      "mapNameEn": "Pandaria",
      "x": 821.489,
      "y": 253.009,
      "z": 503.92,
      "note": "Хаб Альянса в Вечноцветущем доле.",
      "noteEn": "The Alliance hub in the Vale of Eternal Blossoms.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/ProjectSkyfire/SkyFire_548/blob/d764c62298e266e712b01244bcbf8f7b4751dac7/sql/old/5.4.8/world/SFDB_release_13_to_14/2016_08_03_03_world_game_tele.sql",
      "sourceEntryID": 1002,
      "sourceName": "Shrinesevenstars",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shrine-seven-stars"
      ]
    },
    {
      "id": "shrine-two-moons",
      "name": "Святилище Двух Лун",
      "nameEn": "Shrine of Two Moons",
      "aliases": [
        "ShrineOfTwoMoons",
        "Shrine of Two Moons"
      ],
      "category": "Хабы дополнений",
      "categoryEn": "Expansion Hubs",
      "map": 870,
      "mapName": "Пандария",
      "mapNameEn": "Pandaria",
      "x": 1665.49,
      "y": 929.159,
      "z": 471.178,
      "note": "Хаб Орды в Вечноцветущем доле.",
      "noteEn": "The Horde hub in the Vale of Eternal Blossoms.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/ProjectSkyfire/SkyFire_548/blob/d764c62298e266e712b01244bcbf8f7b4751dac7/sql/old/5.4.8/world/SFDB_release_13_to_14/2016_08_03_03_world_game_tele.sql",
      "sourceEntryID": 1001,
      "sourceName": "Shrinetwomoons",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shrine-two-moons"
      ]
    },
    {
      "id": "shattrath-stormwind",
      "name": "Шаттрат — портал в Штормград",
      "nameEn": "Shattrath City — portal to Stormwind",
      "aliases": [
        "Shattrath",
        "Outland",
        "Запределье"
      ],
      "category": "Порталы",
      "categoryEn": "Portals",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "x": -1894.19,
      "y": 5387.75,
      "z": -12.428,
      "note": "Стационарный портал: Шаттрат. После перехода к точке взаимодействуй с порталом. Для Альянса. Доступ может зависеть от заданий и фазы мира. Шаттрат → Штормград. Переход между картами выполняет сам портал.",
      "noteEn": "Fixed portal at Shattrath City. After teleporting to this point, interact with the portal. Alliance route. Access may depend on quests and the current world phase. Shattrath City → Stormwind. The portal itself moves you between maps.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 183325,
      "sourceName": "183325",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shattrath-stormwind"
      ]
    },
    {
      "id": "shattrath-stormwind-wotlk",
      "name": "Шаттрат — портал в Штормград — WotLK",
      "nameEn": "Shattrath City — portal to Stormwind — WotLK",
      "aliases": [
        "Shattrath",
        "Outland",
        "Запределье"
      ],
      "category": "Порталы",
      "categoryEn": "Portals",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "x": -1792.78,
      "y": 5406.54,
      "z": -12.4279,
      "note": "Стационарный портал: Шаттрат. После перехода к точке взаимодействуй с порталом. Для Альянса. Доступ может зависеть от заданий и фазы мира. Шаттрат → Штормград. Переход между картами выполняет сам портал.",
      "noteEn": "Fixed portal at Shattrath City. After teleporting to this point, interact with the portal. Alliance route. Access may depend on quests and the current world phase. Shattrath City → Stormwind. The portal itself moves you between maps.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/gameobject.sql#L14903",
      "sourceEntryID": 183325,
      "sourceName": "183325",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shattrath-stormwind"
      ]
    },
    {
      "id": "shattrath-orgrimmar",
      "name": "Шаттрат — портал в Оргриммар",
      "nameEn": "Shattrath City — portal to Orgrimmar",
      "aliases": [
        "Shattrath",
        "Outland",
        "Запределье"
      ],
      "category": "Порталы",
      "categoryEn": "Portals",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "x": -1899.42,
      "y": 5393.22,
      "z": -12.428,
      "note": "Стационарный портал: Шаттрат. После перехода к точке взаимодействуй с порталом. Для Орды. Доступ может зависеть от заданий и фазы мира. Шаттрат → Оргриммар. Переход между картами выполняет сам портал.",
      "noteEn": "Fixed portal at Shattrath City. After teleporting to this point, interact with the portal. Horde route. Access may depend on quests and the current world phase. Shattrath City → Orgrimmar. The portal itself moves you between maps.",
      "clientFamilies": [
        "mop"
      ],
      "sourceURL": "https://github.com/alexkulya/pandaria_5.4.8/blob/e0a20613d73e2b9324ac13a4783c724fec1d4559/sql/base/world_04_03_2023.zip",
      "sourceEntryID": 183323,
      "sourceName": "183323",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shattrath-orgrimmar"
      ]
    },
    {
      "id": "shattrath-orgrimmar-wotlk",
      "name": "Шаттрат — портал в Оргриммар — WotLK",
      "nameEn": "Shattrath City — portal to Orgrimmar — WotLK",
      "aliases": [
        "Shattrath",
        "Outland",
        "Запределье"
      ],
      "category": "Порталы",
      "categoryEn": "Portals",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "x": -1934.49,
      "y": 5453.48,
      "z": -12.4279,
      "note": "Стационарный портал: Шаттрат. После перехода к точке взаимодействуй с порталом. Для Орды. Доступ может зависеть от заданий и фазы мира. Шаттрат → Оргриммар. Переход между картами выполняет сам портал.",
      "noteEn": "Fixed portal at Shattrath City. After teleporting to this point, interact with the portal. Horde route. Access may depend on quests and the current world phase. Shattrath City → Orgrimmar. The portal itself moves you between maps.",
      "clientFamilies": [
        "wotlk"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/gameobject.sql#L14900",
      "sourceEntryID": 183323,
      "sourceName": "183323",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-shattrath-orgrimmar"
      ]
    },
    {
      "id": "darkportal-stormwind",
      "name": "Запределье: Тёмный портал — в Штормград",
      "nameEn": "Outland: The Dark Portal — to Stormwind",
      "aliases": [
        "Dark Portal",
        "Hellfire Peninsula",
        "Полуостров Адского Пламени"
      ],
      "category": "Порталы",
      "categoryEn": "Portals",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "x": -337.492,
      "y": 962.619,
      "z": 54.2885,
      "note": "Стационарный портал: Тёмный портал со стороны Запределья. После перехода к точке взаимодействуй с порталом. Для Альянса. Доступ может зависеть от заданий и фазы мира. Тёмный портал со стороны Запределья → Штормград. Переход между картами выполняет сам портал.",
      "noteEn": "Fixed portal at the Dark Portal, Outland side. After teleporting to this point, interact with the portal. Alliance route. Access may depend on quests and the current world phase. The Dark Portal, Outland side → Stormwind. The portal itself moves you between maps.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/gameobject.sql#L201",
      "sourceEntryID": 195139,
      "sourceName": "195139",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-darkportal-stormwind"
      ]
    },
    {
      "id": "darkportal-orgrimmar",
      "name": "Запределье: Тёмный портал — в Оргриммар",
      "nameEn": "Outland: The Dark Portal — to Orgrimmar",
      "aliases": [
        "Dark Portal",
        "Hellfire Peninsula",
        "Полуостров Адского Пламени"
      ],
      "category": "Порталы",
      "categoryEn": "Portals",
      "map": 530,
      "mapName": "Запределье, Луносвет и Экзодар",
      "mapNameEn": "Outland, Silvermoon and Exodar",
      "x": -161.318,
      "y": 965.41,
      "z": 54.2904,
      "note": "Стационарный портал: Тёмный портал со стороны Запределья. После перехода к точке взаимодействуй с порталом. Для Орды. Доступ может зависеть от заданий и фазы мира. Тёмный портал со стороны Запределья → Оргриммар. Переход между картами выполняет сам портал.",
      "noteEn": "Fixed portal at the Dark Portal, Outland side. After teleporting to this point, interact with the portal. Horde route. Access may depend on quests and the current world phase. The Dark Portal, Outland side → Orgrimmar. The portal itself moves you between maps.",
      "clientFamilies": [
        "wotlk",
        "mop"
      ],
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/gameobject.sql#L196",
      "sourceEntryID": 195140,
      "sourceName": "195140",
      "liveGameVerified": false,
      "catalogSourceURL": "https://github.com/kolyanok/h-wow-macos/blob/main/resources/TeleportLocations.json",
      "catalogSourceIDs": [
        "midnight-darkportal-orgrimmar"
      ]
    }
  ]
};

  const freeze = value => {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  };
  freeze(data);
  const families = Object.freeze({
    wotlk: 'wotlk', mop: 'mop',
    'lasthavens-wotlk-layout-v1': 'wotlk',
    'shadopan-mop-layout-v1': 'mop'
  });
  const empty = Object.freeze([]);
  const byFamily = Object.freeze(Object.fromEntries(['wotlk', 'mop'].map(family =>
    [family, Object.freeze(data.locations.filter(item => item.clientFamilies.includes(family)))])));
  function forClient(profileId) {
    return byFamily[families[profileId]] || empty;
  }
  function filter(profileId, map, query = '') {
    if ((typeof map !== 'number' && typeof map !== 'string') ||
        (typeof map === 'string' && !/^\d+$/.test(map.trim()))) return empty;
    const mapID = Number(map);
    if (!Number.isSafeInteger(mapID) || mapID < 0) return empty;
    const terms = String(query ?? '').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    return Object.freeze(forClient(profileId).filter(item => {
      if (item.map !== mapID) return false;
      const text = [item.name, item.nameEn, item.category, item.categoryEn,
        item.mapName, item.mapNameEn, ...item.aliases].join(' ').toLocaleLowerCase();
      return terms.every(term => text.includes(term));
    }));
  }
  const api = Object.freeze({ ...data, forClient, filter });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWLocations', { value: api });
})();
