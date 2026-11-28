/* WotLK locations from AzerothCore game_tele; selecting a point does not change maps. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' &&
      (location.origin !== 'https://lasthavens.com' || location.pathname !== '/play')) return;
  if (globalThis.HWoWLocations) return;
  const data = {
  "schemaVersion": 1,
  "maps": [
    {
      "mapID": 0,
      "name": "Восточные королевства"
    },
    {
      "mapID": 1,
      "name": "Калимдор"
    },
    {
      "mapID": 530,
      "name": "Запределье, Луносвет и Экзодар"
    },
    {
      "mapID": 571,
      "name": "Нордскол"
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
    },
    {
      "id": "orgrimmar",
      "name": "Оргриммар",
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
      "note": "Столица Орды в Дуротаре.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L739",
      "sourceEntryID": 703,
      "sourceName": "Orgrimmar",
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
    },
    {
      "id": "auberdine",
      "name": "Аубердин",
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
    },
    {
      "id": "theramore",
      "name": "Терамор",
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
      "note": "Город Альянса в Пылевых топях. Точка в городе, не на посадочном пирсе.",
      "sourceURL": "https://github.com/azerothcore/azerothcore-wotlk/blob/master/data/sql/base/db_world/game_tele.sql#L1157",
      "sourceEntryID": 1121,
      "sourceName": "Theramore",
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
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
      "liveGameVerified": false
    }
  ]
};
  function freeze(value) {
    if (value && typeof value === 'object') {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
    return value;
  }
  const api = freeze(data);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWLocations', { value: api });
})();
