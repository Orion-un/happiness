const STORAGE_KEY = "happiness_100_days_save_v12";
const EVAC_DAY = 100;
const MIN_FLOOR = 1;
const MAX_FLOOR = 25;

const ROOM_BG_IMAGES = {
  home: "images/home.png",
  stairs: "images/stairs.png",
  market: "images/market.png",
  parking: "images/parking.png"
};

const ENTITY_SPRITES = {
  player: "images/player.png",
  zombie: "images/zombie.png",
  survivor: "images/survivor.png"
};

const SPECIAL_ROOM_TYPES = [
  {
    key: "storage",
    titlePrefix: "Кладовая",
    bg: "#26231c",
    gridColor: "rgba(218, 185, 118, 0.06)",
    lootPool: ["food", "food", "money"],
    lootCount: [3, 5],
    zombieCount: [1, 3],
    hpMod: 2,
    survivorChance: 0.35,
    notePool: [
      "«В кладовой на полках ещё оставались сухие пайки — но за дверью кто-то скребётся».",
      "«Свет мигает перед каждым отключением. Не засиживайтесь в тёмных углах»."
    ]
  },
  {
    key: "medbay",
    titlePrefix: "Медблок",
    bg: "#18282c",
    gridColor: "rgba(110, 215, 225, 0.06)",
    lootPool: ["meds", "meds", "food"],
    lootCount: [3, 5],
    zombieCount: [2, 3],
    hpMod: 4,
    survivorChance: 0.5,
    notePool: [
      "«Ампулы для сдерживания симптомов работают, пока не зашло слишком далеко».",
      "«После укусов не тяните с аптечкой и препаратами — лихорадка накрывает быстро»."
    ]
  },
  {
    key: "locked_room",
    titlePrefix: "Запертая комната",
    bg: "#2b1922",
    gridColor: "rgba(235, 120, 150, 0.06)",
    lootPool: ["money", "meds", "food"],
    lootCount: [4, 6],
    zombieCount: [3, 5],
    hpMod: 8,
    survivorChance: 0.4,
    notePool: [
      "«За этой дверью спрятали хорошие припасы, но шум сюда сгоняет всех заражённых».",
      "«На верхних этажах тише, но твари там крепче. Спускайтесь в лифт только при свете»."
    ]
  }
];

const QUEST_TEMPLATES = [
  {
    id: "gather_meds",
    title: "Собрать аптечки",
    desc: "Соберите или имейте минимум 2 аптечки",
    targetMeds: 2,
    rewardMoney: 35,
    rewardFood: 1
  },
  {
    id: "clear_zombies",
    title: "Зачистить угрозу",
    desc: "Победите хотя бы 2 зомби",
    targetKills: 2,
    rewardMoney: 40,
    rewardMeds: 1
  },
  {
    id: "stock_food",
    title: "Запас еды",
    desc: "Имейте минимум 4 единицы еды",
    targetFood: 4,
    rewardMoney: 30,
    rewardMeds: 1
  }
];

const roomBgAssets = {};
const entitySpriteAssets = {};

function createImageAsset(src) {
  const entry = {
    src,
    img: new Image(),
    loaded: false,
    failed: false
  };

  entry.img.onload = () => {
    if (entry.img.naturalWidth > 0) {
      entry.loaded = true;
      entry.failed = false;
    } else {
      entry.loaded = false;
      entry.failed = true;
    }
  };

  entry.img.onerror = () => {
    entry.loaded = false;
    entry.failed = true;
  };

  entry.img.src = src;
  return entry;
}

function isAssetReady(asset) {
  return Boolean(
    asset &&
    asset.loaded &&
    !asset.failed &&
    asset.img &&
    asset.img.complete &&
    asset.img.naturalWidth > 0
  );
}

function initVisualAssets() {
  Object.entries(ROOM_BG_IMAGES).forEach(([roomKey, src]) => {
    roomBgAssets[roomKey] = createImageAsset(src);
  });

  Object.entries(ENTITY_SPRITES).forEach(([entityKey, src]) => {
    entitySpriteAssets[entityKey] = createImageAsset(src);
  });
}

initVisualAssets();

const SHOP_ITEMS = [
  { id: "food", name: "Набор еды и воды", price: 25, desc: "Восстанавливает запасы для ночи и снижает напряжение", key: "food", qty: 2 },
  { id: "med", name: "Аптечка", price: 35, desc: "+35 HP при лечении и -10% заражения", key: "meds", qty: 1 },
  { id: "suppressant", name: "Подавитель симптомов", price: 45, desc: "Снижает заражение на 35% при приёме", key: "suppressant", qty: 1 },
  { id: "door_kit", name: "Укрепление двери", price: 40, desc: "Повышает прочность двери квартиры на +25%", key: "doorBoost", qty: 25 },
  { id: "weapon", name: "Усиление оружия", price: 50, desc: "+8 урона по зомби", key: "atkBonus", qty: 8 }
];

const APT_TYPES = ["Студия", "Двушка", "Семейная", "Пентхаус"];
const APT_CONDITIONS = [
  { label: "С остатками припасов", moneyBonus: 20, foodBonus: 2, medsBonus: 1 },
  { label: "Забаррикадированная", moneyBonus: 10, foodBonus: 1, medsBonus: 1 },
  { label: "Разгромленная", moneyBonus: 5, foodBonus: 0, medsBonus: 0 },
  { label: "Уютная и целая", moneyBonus: 15, foodBonus: 1, medsBonus: 0 }
];

const SURVIVOR_TEMPLATES = [
  {
    name: "Сосед Мин",
    line: "«Карантин затянулся... Если у вас есть безопасный угол, я помогу с дежурством и подскажу по этажам»."
  },
  {
    name: "Джи-су",
    line: "«Я спряталась здесь, когда отключили свет. Возьмёте с собой или поделитесь припасами?»"
  },
  {
    name: "Хён-у",
    line: "«Снаружи шумно. Я знаю, где чаще попадаются припасы, но нам нужно продержаться до 100-го дня»."
  },
  {
    name: "Су-бин",
    line: "«У меня почти кончились силы. Помогите с едой и деньгами или заберите в квартиру»."
  },
  {
    name: "Тэ-ён",
    line: "«Не верится, что в таком доме можно дождаться спасения. Что решаем?»"
  }
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function randomPoint(marginX = 135, marginY = 105) {
  return {
    x: randInt(marginX, 800 - marginX),
    y: randInt(marginY, 460 - marginY)
  };
}

function generateLoot(count, pool, rareBoost = false) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const pos = randomPoint(145, 100);
    const kind = pickRandom(pool);
    if (kind === "money") {
      list.push({
        id: `m_${Math.random()}`,
        x: pos.x,
        y: pos.y,
        type: "money",
        amount: rareBoost ? randInt(30, 65) : randInt(15, 45),
        taken: false
      });
    } else if (kind === "food") {
      list.push({
        id: `f_${Math.random()}`,
        x: pos.x,
        y: pos.y,
        type: "food",
        amount: rareBoost ? randInt(2, 3) : randInt(1, 2),
        taken: false
      });
    } else {
      list.push({
        id: `a_${Math.random()}`,
        x: pos.x,
        y: pos.y,
        type: "meds",
        amount: rareBoost && Math.random() < 0.35 ? 2 : 1,
        taken: false
      });
    }
  }
  return list;
}

function generateZombies(count, baseHp, prefix) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const pos = randomPoint(220, 115);
    const hp = baseHp + randInt(-5, 10);
    list.push({
      id: `${prefix}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      x: pos.x,
      y: pos.y,
      hp,
      maxHp: hp,
      alive: true,
      walkPhase: randInt(0, 628) / 100
    });
  }
  return list;
}

function generateSurvivors(count, prefix) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const pos = randomPoint(240, 120);
    const tpl = pickRandom(SURVIVOR_TEMPLATES);
    list.push({
      id: `${prefix}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      x: pos.x,
      y: pos.y,
      name: tpl.name,
      line: tpl.line,
      resolved: false,
      ignoredCooldown: 0
    });
  }
  return list;
}

function generateNote(floor, specTpl = null) {
  if (Math.random() > 0.45) return null;
  const pos = randomPoint(160, 120);
  const text = specTpl
    ? pickRandom(specTpl.notePool)
    : pickRandom([
        `Записка (${floor} эт.): «Шум привлекает заражённых ближе, чем кажется»`,
        `Записка (${floor} эт.): «Держите дверь квартиры крепкой, пока не кончился карантин»`,
        `Записка (${floor} эт.): «Подавители симптомов помогают сдержать заражение»`
      ]);
  return {
    x: pos.x,
    y: pos.y,
    text,
    read: false
  };
}

function getFloorZoneLabel(floor) {
  if (floor <= 6) return "Нижние этажи";
  if (floor <= 17) return "Средние этажи";
  return "Верхние этажи";
}

function createSpecialRoom(floor, baseZombieHp) {
  const specTpl = pickRandom(SPECIAL_ROOM_TYPES);
  const zCount = randInt(specTpl.zombieCount[0], specTpl.zombieCount[1]);
  const lCount = randInt(specTpl.lootCount[0], specTpl.lootCount[1]);

  return {
    specType: specTpl.key,
    name: `${specTpl.titlePrefix} (${floor} эт.)`,
    floorLabel: `${floor} этаж · Особая комната`,
    bg: specTpl.bg,
    gridColor: specTpl.gridColor,
    rareLoot: true,
    lootPool: specTpl.lootPool,
    maxLoot: specTpl.lootCount[1],
    maxZombies: specTpl.zombieCount[1],
    baseZombieHp: baseZombieHp + specTpl.hpMod,
    note: generateNote(floor, specTpl),
    doors: [
      {
        x: 20,
        y: 190,
        w: 40,
        h: 80,
        to: `hall_f${floor}`,
        spawnX: 389,
        spawnY: 110,
        label: "← В коридор",
        labelOffsetX: -10
      }
    ],
    zombies: generateZombies(zCount, baseZombieHp + specTpl.hpMod, `f${floor}_sp_z`),
    loot: generateLoot(lCount, specTpl.lootPool, true),
    survivors: generateSurvivors(Math.random() < specTpl.survivorChance ? 1 : 0, `f${floor}_sp_s`)
  };
}

function createFloorData(floor, homeFloor) {
  const isLower = floor <= 8;
  const isUpper = floor >= 18;
  const baseZombieHp = 28 + Math.floor(floor * 0.55);
  const hasSpecialRoom = floor === homeFloor || Math.random() < 0.42;
  const specialRoom = hasSpecialRoom ? createSpecialRoom(floor, baseZombieHp) : null;

  const hallDoors = [
    { x: 20, y: 190, w: 40, h: 80, to: "stairs", spawnX: 95, spawnY: 220, label: "← Лестница", labelOffsetX: -10 },
    { x: 185, y: 20, w: 74, h: 34, to: "elevator_panel", spawnX: 222, spawnY: 85, label: "🛗 Лифт", labelOffsetX: -12 },
    { x: 740, y: 210, w: 40, h: 80, to: `neighbor_f${floor}`, spawnX: 90, spawnY: 220, label: "Соседняя кв. →", labelOffsetX: -105 }
  ];

  if (specialRoom) {
    hallDoors.push({
      x: 360,
      y: 404,
      w: 80,
      h: 36,
      to: `special_f${floor}`,
      spawnX: 95,
      spawnY: 220,
      label: `↓ ${specialRoom.name.split(" (")[0]}`,
      labelOffsetX: -45
    });
  }

  if (floor === homeFloor) {
    hallDoors.push({
      x: 520,
      y: 20,
      w: 84,
      h: 34,
      to: "home",
      spawnX: 685,
      spawnY: 220,
      label: "↑ Ваша квартира",
      labelOffsetX: -30
    });
  }

  return {
    floor,
    lastRefreshDay: 1,
    hall: {
      name: `Коридор (${floor} этаж)`,
      floorLabel: `${floor} эт. · ${getFloorZoneLabel(floor)}`,
      bg: isLower ? "#23202a" : isUpper ? "#1c2533" : "#21212e",
      gridColor: "rgba(180, 190, 225, 0.05)",
      note: generateNote(floor),
      doors: hallDoors,
      zombies: generateZombies(isLower ? randInt(2, 3) : isUpper ? randInt(2, 4) : randInt(1, 3), baseZombieHp, `f${floor}_h_z`),
      loot: generateLoot(randInt(1, 3), ["money", "food", "meds"], isUpper),
      survivors: generateSurvivors(Math.random() < 0.45 ? 1 : 0, `f${floor}_h_s`)
    },
    neighbor: {
      name: `Соседняя квартира (${floor} эт.)`,
      floorLabel: `${floor} этаж`,
      bg: isUpper ? "#291e2e" : "#281d26",
      gridColor: "rgba(220, 150, 175, 0.05)",
      note: generateNote(floor),
      doors: [
        { x: 20, y: 190, w: 40, h: 80, to: `hall_f${floor}`, spawnX: 680, spawnY: 240, label: "← В коридор", labelOffsetX: -10 }
      ],
      zombies: generateZombies(randInt(2, 3), baseZombieHp + 4, `f${floor}_n_z`),
      loot: generateLoot(randInt(2, 4), ["money", "meds", "food"], isUpper),
      survivors: generateSurvivors(randInt(1, 2), `f${floor}_n_s`)
    },
    special: specialRoom
  };
}

function ensureFloorRooms(world, floor, homeFloor, currentDay) {
  const clamped = Math.max(MIN_FLOOR, Math.min(MAX_FLOOR, floor));
  if (!world.floors) world.floors = {};

  if (!world.floors[clamped]) {
    const created = createFloorData(clamped, homeFloor);
    created.lastRefreshDay = currentDay;
    world.floors[clamped] = created;
  }

  const floorObj = world.floors[clamped];
  world[`hall_f${clamped}`] = floorObj.hall;
  world[`neighbor_f${clamped}`] = floorObj.neighbor;
  if (floorObj.special) {
    world[`special_f${clamped}`] = floorObj.special;
  }
  return floorObj;
}

function buildStairsDoors(currentFloor, homeFloor) {
  const doors = [
    {
      x: 740,
      y: 190,
      w: 40,
      h: 80,
      to: `hall_f${currentFloor}`,
      spawnX: 90,
      spawnY: 220,
      label: `Коридор ${currentFloor} эт. →`,
      labelOffsetX: -115
    },
    {
      x: 185,
      y: 20,
      w: 74,
      h: 34,
      to: "elevator_panel",
      spawnX: 222,
      spawnY: 85,
      label: "🛗 Лифт",
      labelOffsetX: -12
    }
  ];

  if (currentFloor < MAX_FLOOR) {
    doors.push({
      x: 470,
      y: 20,
      w: 84,
      h: 34,
      to: "stairs_up",
      spawnX: 389,
      spawnY: 325,
      label: `↑ Этаж ${currentFloor + 1}`,
      labelOffsetX: -20
    });
  }

  if (currentFloor > MIN_FLOOR) {
    doors.push({
      x: 360,
      y: 404,
      w: 80,
      h: 36,
      to: "stairs_down",
      spawnX: 389,
      spawnY: 105,
      label: `↓ Этаж ${currentFloor - 1}`,
      labelOffsetX: -25
    });
  } else {
    doors.push({
      x: 360,
      y: 404,
      w: 80,
      h: 36,
      to: "parking",
      spawnX: 389,
      spawnY: 105,
      label: "↓ Паркинг (-1)",
      labelOffsetX: -35
    });
  }

  if (currentFloor === 1) {
    doors.push({
      x: 20,
      y: 190,
      w: 40,
      h: 80,
      to: "market",
      spawnX: 389,
      spawnY: 325,
      label: "← Супермаркет",
      labelOffsetX: -10
    });
  } else if (currentFloor === homeFloor) {
    doors.push({
      x: 20,
      y: 190,
      w: 40,
      h: 80,
      to: "home",
      spawnX: 685,
      spawnY: 220,
      label: "← Ваша кв.",
      labelOffsetX: -10
    });
  }

  return doors;
}

function syncStairsRoom(world, currentFloor, homeFloor) {
  const clamped = Math.max(MIN_FLOOR, Math.min(MAX_FLOOR, currentFloor));
  if (!world.stairs) {
    world.stairs = {
      name: "Лестничная клетка ЖК",
      floorLabel: `${clamped} этаж`,
      bg: "#1d252c",
      gridColor: "rgba(140, 190, 210, 0.05)",
      doors: [],
      zombies: generateZombies(randInt(1, 2), 30, "st_init"),
      loot: generateLoot(randInt(1, 2), ["money", "food"], false),
      survivors: []
    };
  }
  world.stairs.name = `Лестничная клетка (${clamped} этаж)`;
  world.stairs.floorLabel = `Этажи ${MIN_FLOOR}–${MAX_FLOOR} · Вы на ${clamped} эт.`;
  world.stairs.doors = buildStairsDoors(clamped, homeFloor);
  return world.stairs;
}

function generateWorld(homeFloor, currentDay = 1) {
  const world = {
    floors: {},
    home: {
      name: "Ваша квартира",
      floorLabel: `${homeFloor} этаж`,
      bg: "#1b2638",
      gridColor: "rgba(148, 178, 224, 0.06)",
      laptop: { x: 175, y: 118, w: 42, h: 30 },
      reinforceSpot: { x: 465, y: 118, w: 110, h: 34 },
      doors: [
        { x: 740, y: 190, w: 40, h: 80, to: `hall_f${homeFloor}`, spawnX: 90, spawnY: 220, label: "В коридор →", labelOffsetX: -85 }
      ],
      zombies: [],
      loot: generateLoot(randInt(0, 1), ["money", "food"], false),
      survivors: []
    },
    market: {
      name: "Супермаркет ЖК",
      floorLabel: "1 этаж",
      bg: "#1c2a24",
      gridColor: "rgba(130, 210, 170, 0.05)",
      note: generateNote(1),
      doors: [
        { x: 360, y: 404, w: 80, h: 36, to: "stairs", spawnX: 389, spawnY: 220, label: "↓ На лестницу (1 эт.)", labelOffsetX: -55 },
        { x: 185, y: 20, w: 74, h: 34, to: "elevator_panel", spawnX: 222, spawnY: 85, label: "🛗 Лифт", labelOffsetX: -12 }
      ],
      zombies: generateZombies(randInt(2, 4), 36, "mkt_z"),
      loot: generateLoot(randInt(3, 5), ["food", "money", "meds"], false),
      survivors: generateSurvivors(randInt(1, 2), "mkt_s")
    },
    parking: {
      name: "Подземный паркинг",
      floorLabel: "Уровень -1",
      bg: "#24201b",
      gridColor: "rgba(215, 180, 130, 0.05)",
      note: generateNote(0),
      doors: [
        { x: 360, y: 20, w: 80, h: 36, to: "stairs", spawnX: 389, spawnY: 220, label: "↑ На лестницу (1 эт.)", labelOffsetX: -55 },
        { x: 185, y: 404, w: 74, h: 34, to: "elevator_panel", spawnX: 222, spawnY: 345, label: "🛗 Лифт", labelOffsetX: -12 }
      ],
      zombies: generateZombies(randInt(3, 5), 40, "pkg_z"),
      loot: generateLoot(randInt(3, 5), ["money", "meds", "food"], false),
      survivors: generateSurvivors(randInt(1, 2), "pkg_s")
    }
  };

  ensureFloorRooms(world, homeFloor, homeFloor, currentDay);
  if (homeFloor !== 1) {
    ensureFloorRooms(world, 1, homeFloor, currentDay);
  }
  syncStairsRoom(world, homeFloor, homeFloor);

  return world;
}

function refreshRoomSuppliesAndSpawns(room, prefix, baseZombieHp, maxZombies = 5, maxLoot = 5, lootPool = ["money", "food", "meds"], rareLoot = false) {
  if (!room) return;

  room.loot = (room.loot || []).filter(item => !item.taken);
  const missingLoot = Math.max(0, maxLoot - room.loot.length);
  if (missingLoot > 0 && Math.random() < (rareLoot ? 0.85 : 0.75)) {
    room.loot.push(...generateLoot(randInt(1, Math.min(2, missingLoot)), lootPool, rareLoot));
  }

  room.zombies = (room.zombies || []).filter(z => z.alive);
  const missingZombies = Math.max(0, maxZombies - room.zombies.length);
  if (missingZombies > 0 && Math.random() < 0.65) {
    room.zombies.push(...generateZombies(randInt(1, Math.min(2, missingZombies)), baseZombieHp, prefix));
  }

  (room.survivors || []).forEach(s => {
    if (!s.resolved) {
      s.ignoredCooldown = 0;
    }
  });
  const activeSurvivors = (room.survivors || []).filter(s => !s.resolved).length;
  if (activeSurvivors === 0 && Math.random() < 0.25) {
    room.survivors.push(...generateSurvivors(1, `${prefix}_s`));
  }
}

function refreshWorldOnNewDay(state) {
  const world = state.world;
  if (!world) return;

  refreshRoomSuppliesAndSpawns(world.market, `d${state.day}_mkt`, 36 + Math.floor(state.day * 0.1), 5, 5, ["food", "money", "meds"], false);
  refreshRoomSuppliesAndSpawns(world.parking, `d${state.day}_pkg`, 40 + Math.floor(state.day * 0.12), 6, 5, ["money", "meds", "food"], false);

  if (world.stairs) {
    refreshRoomSuppliesAndSpawns(world.stairs, `d${state.day}_st`, 31, 4, 3, ["money", "food", "meds"], false);
  }

  const floorKeys = Object.keys(world.floors || {});
  floorKeys.forEach(fKey => {
    const floorObj = world.floors[fKey];
    const fNum = Number(fKey);
    if (!floorObj) return;
    if (fNum === state.floor || Math.random() < 0.45) {
      refreshRoomSuppliesAndSpawns(floorObj.hall, `d${state.day}_f${fNum}_h`, 28 + Math.floor(fNum * 0.55), 4, 4, ["money", "food", "meds"], fNum >= 18);
      refreshRoomSuppliesAndSpawns(floorObj.neighbor, `d${state.day}_f${fNum}_n`, 32 + Math.floor(fNum * 0.55), 4, 4, ["money", "meds", "food"], fNum >= 18);
      if (floorObj.special) {
        refreshRoomSuppliesAndSpawns(
          floorObj.special,
          `d${state.day}_f${fNum}_sp`,
          floorObj.special.baseZombieHp || 35,
          floorObj.special.maxZombies || 4,
          floorObj.special.maxLoot || 5,
          floorObj.special.lootPool || ["money", "meds", "food"],
          true
        );
      }
      floorObj.lastRefreshDay = state.day;
    }
  });
}

function createInitialState() {
  const aptNum = randInt(1, 1000);
  const floor = Math.max(MIN_FLOOR, Math.min(MAX_FLOOR, Math.ceil(aptNum / 40)));
  const aptType = pickRandom(APT_TYPES);
  const condition = pickRandom(APT_CONDITIONS);
  const quest = pickRandom(QUEST_TEMPLATES);

  return {
    aptNum,
    floor,
    currentFloor: floor,
    aptType,
    conditionLabel: condition.label,
    day: 1,
    hp: 100,
    maxHp: 100,
    atk: 15,
    infection: 0,
    suppressants: 1,
    doorIntegrity: 100,
    tension: 10,
    noise: 0,
    killsCount: 0,
    activeQuest: { ...quest, completed: false },
    money: 50 + condition.moneyBonus,
    food: 2 + condition.foodBonus,
    meds: 1 + condition.medsBonus,
    rescuedCount: 0,
    helpedCount: 0,
    pendingOrders: [],
    blackoutDays: 0,
    quarantineDays: 0,
    room: "home",
    player: { x: 110, y: 220, size: 22, speed: 3.6, facingX: 1, facingY: 0, animTimer: 0, attackAnim: 0 },
    world: generateWorld(floor, 1),
    gameOver: false,
    evacuated: false,
    lastLog: `Квартира №${aptNum} (${floor} эт., ${aptType}). Задача: «${quest.title}» (${quest.desc}).`
  };
}

let state = loadState();
let doorCooldown = 0;
let activeSurvivorRef = null;
let elevatorOpen = false;
let elevatorButtons = [];
const keys = {};

const stickState = {
  active: false,
  pointerId: null,
  x: 0,
  y: 0
};

const joystickBase = document.getElementById("joystickBase");
const joystickKnob = document.getElementById("joystickKnob");

function setKnobOffset(ox, oy) {
  if (!joystickKnob) return;
  joystickKnob.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px)`;
}

function resetJoystick() {
  stickState.active = false;
  stickState.pointerId = null;
  stickState.x = 0;
  stickState.y = 0;
  if (joystickBase) {
    joystickBase.classList.remove("active");
  }
  setKnobOffset(0, 0);
}

function updateJoystickFromClientPoint(clientX, clientY) {
  if (!joystickBase) return;
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxRadius = Math.max(24, rect.width * 0.34);

  let rawX = clientX - cx;
  let rawY = clientY - cy;
  const dist = Math.hypot(rawX, rawY);

  if (dist > maxRadius && dist > 0) {
    rawX = (rawX / dist) * maxRadius;
    rawY = (rawY / dist) * maxRadius;
  }

  setKnobOffset(rawX, rawY);

  const deadzone = 7;
  if (dist < deadzone) {
    stickState.x = 0;
    stickState.y = 0;
  } else {
    const norm = Math.min(1, (dist - deadzone) / (maxRadius - deadzone));
    const angle = Math.atan2(clientY - cy, clientX - cx);
    stickState.x = Math.cos(angle) * norm;
    stickState.y = Math.sin(angle) * norm;
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const baseFloor = parsed.floor || 10;
      const world = parsed.world || generateWorld(baseFloor, parsed.day || 1);
      if (world.home && !world.home.reinforceSpot) {
        world.home.reinforceSpot = { x: 465, y: 118, w: 110, h: 34 };
      }
      const currentFloor = parsed.currentFloor || baseFloor;
      ensureFloorRooms(world, currentFloor, baseFloor, parsed.day || 1);
      syncStairsRoom(world, currentFloor, baseFloor);

      return {
        blackoutDays: 0,
        quarantineDays: 0,
        helpedCount: 0,
        infection: 0,
        suppressants: 1,
        doorIntegrity: 100,
        tension: 10,
        noise: 0,
        killsCount: 0,
        activeQuest: { ...pickRandom(QUEST_TEMPLATES), completed: false },
        currentFloor,
        ...parsed,
        world,
        player: {
          facingX: 1,
          facingY: 0,
          animTimer: 0,
          attackAnim: 0,
          ...(parsed.player || {})
        }
      };
    }
  } catch (e) {}
  return createInitialState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

function log(msg) {
  state.lastLog = msg;
  document.getElementById("logBox").textContent = msg;
  saveState();
}

function checkQuestProgress() {
  const q = state.activeQuest;
  if (!q || q.completed) return;

  let done = false;
  if (q.id === "gather_meds" && state.meds >= q.targetMeds) done = true;
  if (q.id === "clear_zombies" && state.killsCount >= q.targetKills) done = true;
  if (q.id === "stock_food" && state.food >= q.targetFood) done = true;

  if (done) {
    q.completed = true;
    state.money += q.rewardMoney || 0;
    state.food += q.rewardFood || 0;
    state.meds += q.rewardMeds || 0;
    const nextQ = pickRandom(QUEST_TEMPLATES.filter(item => item.id !== q.id)) || QUEST_TEMPLATES[0];
    state.activeQuest = { ...nextQ, completed: false };
    log(`Задача «${q.title}» выполнена! Новая задача: «${nextQ.title}».`);
  }
}

function useSuppressant() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;
  if (state.suppressants <= 0) return log("Нет подавителей симптомов — закажите через ноутбук.");
  state.suppressants -= 1;
  state.infection = Math.max(0, state.infection - 35);
  log(`Принят подавитель симптомов. Заражение снижено до ${state.infection}%.`);
  updateHUD();
}

function reinforceDoorInHome() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;
  if (state.room !== "home") {
    return log("Укрепить дверь можно только внутри своей квартиры.");
  }
  if (state.doorIntegrity >= 100) {
    return log("Дверь квартиры уже в отличном состоянии (100%).");
  }
  if (state.food >= 1) {
    state.food -= 1;
    state.doorIntegrity = Math.min(100, state.doorIntegrity + 25);
    state.tension = Math.max(0, state.tension - 8);
    log(`Дверь укреплена за 1 еду: прочность ${state.doorIntegrity}%.`);
  } else if (state.money >= 20) {
    state.money -= 20;
    state.doorIntegrity = Math.min(100, state.doorIntegrity + 25);
    log(`Дверь укреплена за 20 ₽: прочность ${state.doorIntegrity}%.`);
  } else {
    return log("Нужна 1 еда или 20 ₽ для укрепления двери.");
  }
  checkQuestProgress();
  updateHUD();
}

function isAnyModalOpen() {
  return (
    elevatorOpen ||
    document.getElementById("laptopModal").classList.contains("open") ||
    document.getElementById("survivorModal").classList.contains("open")
  );
}

function openElevator() {
  if (state.gameOver || state.evacuated) return;
  if (state.blackoutDays > 0) {
    return log("Лифт обесточен из-за отключения света — спускайтесь/поднимайтесь по лестнице.");
  }
  resetJoystick();
  Object.keys(keys).forEach(k => {
    keys[k] = false;
  });
  elevatorOpen = true;
  log("Панель лифта открыта: выберите этаж или локацию.");
}

function closeElevator() {
  elevatorOpen = false;
  elevatorButtons = [];
}

function rideElevatorToFloor(targetFloor) {
  const p = state.player;
  const clamped = Math.max(MIN_FLOOR, Math.min(MAX_FLOOR, targetFloor));
  ensureFloorRooms(state.world, clamped, state.floor, state.day);
  syncStairsRoom(state.world, clamped, state.floor);
  state.currentFloor = clamped;
  state.room = `hall_f${clamped}`;
  state.noise = Math.min(100, state.noise + 12);
  p.x = 222;
  p.y = 85;
  doorCooldown = 20;
  closeElevator();
  log(`Лифт доставил вас на ${clamped}-й этаж (коридор).`);
  updateHUD();
}

function rideElevatorToSpecial(targetKey) {
  const p = state.player;
  state.noise = Math.min(100, state.noise + 14);
  if (targetKey === "market") {
    ensureFloorRooms(state.world, 1, state.floor, state.day);
    syncStairsRoom(state.world, 1, state.floor);
    state.currentFloor = 1;
    state.room = "market";
    p.x = 222;
    p.y = 85;
    doorCooldown = 20;
    closeElevator();
    log("Лифт приехал на 1-й этаж — вы вошли в супермаркет ЖК.");
    updateHUD();
    return;
  }

  if (targetKey === "parking") {
    state.currentFloor = 0;
    state.room = "parking";
    p.x = 222;
    p.y = 335;
    doorCooldown = 20;
    closeElevator();
    log("Лифт спустился на уровень -1 — подземный паркинг.");
    updateHUD();
  }
}

function getDailyFoodNeed() {
  return 1 + Math.floor(state.rescuedCount / 2);
}

function getStatusTagsHtml() {
  const tags = [];
  if (state.blackoutDays > 0) {
    tags.push(`<span class="tag-warn">⚡ Свет (${state.blackoutDays} дн.)</span>`);
  }
  if (state.quarantineDays > 0) {
    tags.push(`<span class="tag-alert">🚧 Карантин (${state.quarantineDays} дн.)</span>`);
  }
  tags.push(`<span>Заражение: <b>${state.infection}%</b></span>`);
  tags.push(`<span>Дверь: <b>${state.doorIntegrity}%</b></span>`);
  tags.push(`<span>Напряжение: <b>${state.tension}%</b></span>`);
  return tags.join(" &nbsp;|&nbsp; ");
}

function updateHUD() {
  const daysLeft = Math.max(0, EVAC_DAY - state.day);
  const foodNeed = getDailyFoodNeed();
  const q = state.activeQuest;
  document.getElementById("statsBar").innerHTML = `
    <span>День: <b>${state.day}/${EVAC_DAY}</b> (ост. ${daysLeft} дн.)</span>
    <span>HP: <b>${state.hp}/${state.maxHp}</b> | Атака: <b>${state.atk}</b> | Шум: <b>${Math.round(state.noise)}%</b></span>
    <span>₽: <b>${state.money}</b> | Еда: <b>${state.food}</b> (-${foodNeed}/н) | Аптечки: <b>${state.meds}</b> | Преп.: <b>${state.suppressants}</b></span>
    <span>Спасено: <b>${state.rescuedCount}</b> (помощь: <b>${state.helpedCount}</b>)</span>
  `;
  document.getElementById("aptInfoBar").innerHTML = `
    <span>Дом: <b>№${state.aptNum} (${state.floor} эт.)</b> · Сейчас: <b>${state.currentFloor} эт.</b> · Задача: <b>${q ? q.title : "—"}</b></span>
    <span>${getStatusTagsHtml()}</span>
  `;
  document.getElementById("logBox").textContent = state.lastLog;

  const btnSup = document.getElementById("btnSuppressant");
  if (btnSup) {
    btnSup.textContent = `Подавитель [Q] (${state.suppressants})`;
    btnSup.disabled = state.suppressants <= 0 || state.infection <= 0;
  }

  const btnDoor = document.getElementById("btnReinforceDoor");
  if (btnDoor) {
    const canAffordDoor = state.food >= 1 || state.money >= 20;
    btnDoor.textContent = `Укрепить дверь [R] (${state.doorIntegrity}%)`;
    btnDoor.disabled = state.room !== "home" || state.doorIntegrity >= 100 || !canAffordDoor;
  }
}

function openSurvivorModal(survivor) {
  activeSurvivorRef = survivor;
  resetJoystick();
  Object.keys(keys).forEach(k => {
    keys[k] = false;
  });

  document.getElementById("survivorTitle").textContent = `Встреча: ${survivor.name}`;
  document.getElementById("survivorReplica").textContent = survivor.line;
  document.getElementById("survivorStatusHint").textContent =
    `Ваши ресурсы: ${state.food} еды, ${state.money} ₽ | Принято: ${state.rescuedCount} | Напряжение: ${state.tension}%`;

  const choicesBox = document.getElementById("survivorChoices");
  choicesBox.innerHTML = "";

  const btnTake = document.createElement("button");
  btnTake.className = "choice-btn";
  btnTake.innerHTML = `<b>Принять в убежище</b> — +1 к спасённым и помощь в дежурстве, но +12% напряжения и выше расход еды на каждых 2 человек.`;
  btnTake.onclick = () => {
    survivor.resolved = true;
    state.rescuedCount += 1;
    state.tension = Math.min(100, state.tension + 12);
    closeSurvivorModal();
    log(`${survivor.name} принят в убежище! Всего спасено: ${state.rescuedCount}, напряжение: ${state.tension}%.`);
    updateHUD();
  };

  const canShare = state.food >= 1 && state.money >= 15;
  const btnShare = document.createElement("button");
  btnShare.className = "choice-btn";
  btnShare.disabled = !canShare;
  btnShare.innerHTML = `<b>Поделиться припасами (-1 еда, -15 ₽)</b> — +1 к очкам помощи и -5% напряжения${!canShare ? " (не хватает ресурсов)" : ""}.`;
  btnShare.onclick = () => {
    if (state.food < 1 || state.money < 15) return;
    state.food -= 1;
    state.money -= 15;
    state.helpedCount += 1;
    state.tension = Math.max(0, state.tension - 5);
    survivor.resolved = true;
    closeSurvivorModal();
    log(`Вы поделились припасами с выжившим (${survivor.name}). Очки помощи: ${state.helpedCount}.`);
    checkQuestProgress();
    updateHUD();
  };

  const btnPass = document.createElement("button");
  btnPass.className = "choice-btn";
  btnPass.innerHTML = `<b>Пройти мимо</b> — не тратить ресурсы сейчас (можно вернуться позже).`;
  btnPass.onclick = () => {
    survivor.ignoredCooldown = 45;
    closeSurvivorModal();
    log(`Вы прошли мимо выжившего (${survivor.name}).`);
    updateHUD();
  };

  choicesBox.appendChild(btnTake);
  choicesBox.appendChild(btnShare);
  choicesBox.appendChild(btnPass);

  document.getElementById("survivorModal").classList.add("open");
}

function closeSurvivorModal() {
  activeSurvivorRef = null;
  document.getElementById("survivorModal").classList.remove("open");
}

function rollDailyEvent() {
  const outsideHome = state.room !== "home";
  let notes = [];

  if (state.quarantineDays > 0 && outsideHome) {
    state.hp = Math.max(0, state.hp - 10);
    notes.push("из-за жёсткого карантина вне квартиры получено -10 HP");
  }

  if (state.rescuedCount > 0 || state.blackoutDays > 0 || state.quarantineDays > 0) {
    const pressureGain = state.rescuedCount * 3 + (state.blackoutDays > 0 ? 8 : 0) + (state.quarantineDays > 0 ? 6 : 0);
    state.tension = Math.min(100, state.tension + pressureGain);
  }

  if (state.tension >= 75 || state.blackoutDays > 0 || state.quarantineDays > 0) {
    const dmg = state.tension >= 75 ? 15 : 8;
    state.doorIntegrity = Math.max(0, state.doorIntegrity - dmg);
    notes.push(`дверь убежища получила повреждение (-${dmg}%, осталось ${state.doorIntegrity}%)`);
  }

  if (state.infection >= 100) {
    state.hp = Math.max(0, state.hp - 25);
    state.infection = 65;
    notes.push("критический всплеск заражения нанёс -25 HP");
  }

  if (state.blackoutDays > 0) state.blackoutDays -= 1;
  if (state.quarantineDays > 0) state.quarantineDays -= 1;

  const roll = Math.random();
  let eventLine = "Ночь прошла относительно спокойно.";

  if (roll < 0.24) {
    const days = randInt(1, 2);
    state.blackoutDays = Math.max(state.blackoutDays, days);
    eventLine = `Событие: отключили свет (на ${days} дн.)! Лифт и ноутбук не работают.`;
  } else if (roll < 0.46) {
    const days = randInt(1, 2);
    state.quarantineDays = Math.max(state.quarantineDays, days);
    eventLine = `Событие: введён жёсткий карантин (на ${days} дн.)!`;
  } else if (roll < 0.72) {
    const randomFloor = randInt(MIN_FLOOR, MAX_FLOOR);
    const floorObj = ensureFloorRooms(state.world, randomFloor, state.floor, state.day);
    const targetRoom = floorObj.special && Math.random() < 0.3
      ? floorObj.special
      : Math.random() < 0.6
      ? floorObj.hall
      : floorObj.neighbor;
    const addedCount = randInt(1, 2);
    const spawned = generateZombies(addedCount, 30 + Math.floor(randomFloor * 0.55), `ev_${state.day}_f${randomFloor}`);
    targetRoom.zombies.push(...spawned);
    eventLine = `Событие: в локации «${targetRoom.name}» появились новые зомби (+${addedCount})!`;
  } else if (roll < 0.86) {
    const bonusMoney = randInt(10, 25);
    state.money += bonusMoney;
    eventLine = `Событие: у двери квартиры вы нашли свёрток (+${bonusMoney} ₽).`;
  }

  return `${eventLine}${notes.length > 0 ? ` (${notes.join("; ")}).` : ""}`;
}

function nextDay() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;

  if (state.day >= EVAC_DAY) {
    state.evacuated = true;
    log(`100-й день настал! Эвакуация прибыла. Спасено: ${state.rescuedCount}, помощь: ${state.helpedCount}.`);
    updateHUD();
    return;
  }

  state.day += 1;
  state.noise = 0;
  const foodNeed = getDailyFoodNeed();
  let foodMsg = "";

  if (state.food >= foodNeed) {
    state.food -= foodNeed;
    const calmBonus = Math.min(12, state.rescuedCount * 2);
    state.tension = Math.max(0, state.tension - (10 + calmBonus));
  } else {
    state.food = 0;
    state.hp -= 15;
    state.tension = Math.min(100, state.tension + 15);
    foodMsg = ` Не хватило еды на ночь (нужно ${foodNeed}) — -15 HP и рост напряжения.`;
  }

  const arrived = [];
  state.pendingOrders = state.pendingOrders.filter(order => {
    order.daysLeft -= 1;
    if (order.daysLeft <= 0) {
      if (order.key === "atkBonus") state.atk += order.qty;
      else if (order.key === "suppressant") state.suppressants += order.qty;
      else if (order.key === "doorBoost") state.doorIntegrity = Math.min(100, state.doorIntegrity + order.qty);
      else state[order.key] += order.qty;
      arrived.push(order.name);
      return false;
    }
    return true;
  });

  refreshWorldOnNewDay(state);
  const eventMsg = rollDailyEvent();
  const deliveryMsg = arrived.length > 0 ? ` Доставлено: ${arrived.join(", ")}.` : "";

  if (state.hp <= 0) {
    state.hp = 0;
    state.gameOver = true;
    log(`Вы погибли на ${state.day}-й день.${foodMsg}${eventMsg}`);
  } else if (state.day === EVAC_DAY) {
    state.evacuated = true;
    log(`ДЕНЬ 100! Эвакуация прибыла! Спасено: ${state.rescuedCount}, помощь: ${state.helpedCount}.`);
  } else {
    log(`День ${state.day}.${foodMsg}${deliveryMsg} ${eventMsg}`.trim());
  }

  checkQuestProgress();
  updateHUD();
}

function healPlayer() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;
  if (state.meds <= 0) return log("Нет аптечек.");
  if (state.hp >= state.maxHp && state.infection <= 0) return log("Здоровье полное и заражения нет.");
  state.meds -= 1;
  state.hp = Math.min(state.maxHp, state.hp + 35);
  state.infection = Math.max(0, state.infection - 10);
  log(`Использована аптечка (+35 HP, заражение ${state.infection}%).`);
  updateHUD();
}

function openLaptop() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;
  if (state.room !== "home") {
    return log("Ноутбук остался дома — вернитесь в свою квартиру.");
  }
  if (state.blackoutDays > 0) {
    return log("Нет электричества — ноутбук не включается до восстановления света.");
  }
  resetJoystick();
  document.getElementById("modalMoney").textContent = state.money;
  const list = document.getElementById("shopList");
  list.innerHTML = "";

  SHOP_ITEMS.forEach(item => {
    const row = document.createElement("div");
    row.className = "shop-item";
    row.innerHTML = `
      <div>
        <div><b>${item.name}</b> — ${item.price} ₽</div>
        <div class="hint">${item.desc} (доставка: 1 день)</div>
      </div>
      <button>Заказать</button>
    `;
    row.querySelector("button").onclick = () => {
      if (state.money < item.price) return log("Недостаточно средств для заказа.");
      state.money -= item.price;
      state.pendingOrders.push({
        name: item.name,
        key: item.key,
        qty: item.qty,
        daysLeft: 1
      });
      document.getElementById("modalMoney").textContent = state.money;
      updateHUD();
      log(`Заказано: «${item.name}». Прибудет завтра.`);
    };
    list.appendChild(row);
  });

  document.getElementById("laptopModal").classList.add("open");
}

function closeLaptop() {
  document.getElementById("laptopModal").classList.remove("open");
}

function attackNearby() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;
  state.player.attackAnim = 8;
  state.noise = Math.min(100, state.noise + 18);
  const room = state.world[state.room];
  const p = state.player;
  const cx = p.x + p.size / 2;
  const cy = p.y + p.size / 2;
  let hitAny = false;

  (room.zombies || []).forEach(z => {
    if (!z.alive) return;
    const dist = Math.hypot(z.x - cx, z.y - cy);
    if (dist < 64) {
      hitAny = true;
      z.hp -= state.atk;
      if (z.hp <= 0) {
        z.alive = false;
        state.killsCount += 1;
        const reward = randInt(10, 25);
        state.money += reward;
        log(`Зомби повержен! Найдено ${reward} ₽.`);
        checkQuestProgress();
      } else {
        log(`Удар по зомби (-${state.atk} HP, осталось ${z.hp}).`);
      }
    }
  });

  if (!hitAny) log("Рядом нет зомби в радиусе удара (шум вырос).");
  updateHUD();
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.size > b.x && a.y < b.y + b.h && a.y + a.size > b.y;
}

function handleDoorTransition(door, p) {
  if (door.to === "elevator_panel") {
    openElevator();
    return true;
  }

  if (door.to === "stairs_up") {
    state.currentFloor = Math.min(MAX_FLOOR, state.currentFloor + 1);
    ensureFloorRooms(state.world, state.currentFloor, state.floor, state.day);
    syncStairsRoom(state.world, state.currentFloor, state.floor);
    state.room = "stairs";
    state.noise = Math.min(100, state.noise + 6);
    p.x = door.spawnX;
    p.y = door.spawnY;
    log(`Вы поднялись на ${state.currentFloor}-й этаж лестничной клетки.`);
    return true;
  }

  if (door.to === "stairs_down") {
    state.currentFloor = Math.max(MIN_FLOOR, state.currentFloor - 1);
    ensureFloorRooms(state.world, state.currentFloor, state.floor, state.day);
    syncStairsRoom(state.world, state.currentFloor, state.floor);
    state.room = "stairs";
    state.noise = Math.min(100, state.noise + 6);
    p.x = door.spawnX;
    p.y = door.spawnY;
    log(`Вы спустились на ${state.currentFloor}-й этаж лестничной клетки.`);
    return true;
  }

  if (door.to === "stairs") {
    if (state.room === "market" || state.room === "parking") {
      state.currentFloor = 1;
    }
    ensureFloorRooms(state.world, state.currentFloor, state.floor, state.day);
    syncStairsRoom(state.world, state.currentFloor, state.floor);
    state.room = "stairs";
    p.x = door.spawnX;
    p.y = door.spawnY;
    log(`Вы перешли в локацию: «${state.world.stairs.name}».`);
    return true;
  }

  if (
    door.to.startsWith("hall_f") ||
    door.to.startsWith("neighbor_f") ||
    door.to.startsWith("special_f")
  ) {
    const fMatch = Number(door.to.replace(/\D+/g, "")) || state.currentFloor;
    state.currentFloor = fMatch;
    ensureFloorRooms(state.world, fMatch, state.floor, state.day);
  } else if (door.to === "home") {
    state.currentFloor = state.floor;
  } else if (door.to === "market" || door.to === "parking") {
    state.currentFloor = door.to === "market" ? 1 : 0;
  }

  if (state.world[door.to]) {
    state.room = door.to;
    p.x = door.spawnX;
    p.y = door.spawnY;
    log(`Вы перешли в локацию: «${state.world[state.room].name}».`);
    return true;
  }

  return false;
}

function update() {
  if (doorCooldown > 0) doorCooldown -= 1;
  if (state.player.attackAnim > 0) state.player.attackAnim -= 1;
  if (state.noise > 0) state.noise = Math.max(0, state.noise - 0.12);
  if (state.gameOver || state.evacuated || isAnyModalOpen()) {
    if (stickState.active) resetJoystick();
    return;
  }

  const p = state.player;
  let dx = 0, dy = 0;
  if (keys["ArrowLeft"] || keys["KeyA"]) dx -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) dx += 1;
  if (keys["ArrowUp"] || keys["KeyW"]) dy -= 1;
  if (keys["ArrowDown"] || keys["KeyS"]) dy += 1;

  if (stickState.active) {
    dx += stickState.x;
    dy += stickState.y;
  }

  const mag = Math.hypot(dx, dy);
  if (mag > 1) {
    dx /= mag;
    dy /= mag;
  }

  if (mag > 0.05) {
    p.facingX = dx;
    p.facingY = dy;
    p.animTimer += 0.22;
    state.noise = Math.min(100, state.noise + 0.35 * Math.min(1, mag));
  } else {
    p.animTimer = 0;
  }

  p.x = Math.max(12, Math.min(800 - p.size - 12, p.x + dx * p.speed));
  p.y = Math.max(12, Math.min(460 - p.size - 12, p.y + dy * p.speed));

  const room = state.world[state.room];
  if (!room) return;

  const pBox = { x: p.x, y: p.y, size: p.size };
  const cx = p.x + p.size / 2;
  const cy = p.y + p.size / 2;

  if (doorCooldown === 0 && room.doors) {
    for (const door of room.doors) {
      if (rectsOverlap(pBox, door)) {
        if (handleDoorTransition(door, p)) {
          doorCooldown = 18;
          updateHUD();
          return;
        }
      }
    }
  }

  if (room.note && !room.note.read && Math.hypot(room.note.x - cx, room.note.y - cy) < 28) {
    room.note.read = true;
    log(`Записка: ${room.note.text}`);
    updateHUD();
  }

  (room.loot || []).forEach(item => {
    if (item.taken) return;
    if (Math.hypot(item.x - cx, item.y - cy) < 28) {
      item.taken = true;
      if (item.type === "money") {
        state.money += item.amount;
        log(`Подобрано: +${item.amount} ₽.`);
      } else if (item.type === "food") {
        state.food += item.amount;
        log(`Найдена еда (+${item.amount}).`);
      } else if (item.type === "meds") {
        state.meds += item.amount;
        log(`Подобрана аптечка (+${item.amount}).`);
      }
      checkQuestProgress();
      updateHUD();
    }
  });

  (room.survivors || []).forEach(s => {
    if (s.resolved) return;
    if (s.ignoredCooldown > 0) {
      s.ignoredCooldown -= 1;
      return;
    }
    if (!activeSurvivorRef && Math.hypot(s.x - cx, s.y - cy) < 30) {
      openSurvivorModal(s);
    }
  });

  const noiseBonus = state.noise / 100;
  const enemySpeed = (state.quarantineDays > 0 ? 1.45 : 1.15) + noiseBonus * 0.45;
  const detectRange = 195 + noiseBonus * 85;
  const hitChance = (state.quarantineDays > 0 ? 0.045 : 0.03) + noiseBonus * 0.015;

  (room.zombies || []).forEach(z => {
    if (!z.alive) return;
    z.walkPhase += 0.14;
    const dist = Math.hypot(cx - z.x, cy - z.y);
    if (dist < detectRange && dist > 6) {
      z.x += ((cx - z.x) / dist) * enemySpeed;
      z.y += ((cy - z.y) / dist) * enemySpeed;
    }
    if (dist < 26 && Math.random() < hitChance) {
      state.hp = Math.max(0, state.hp - 6);
      state.infection = Math.min(100, state.infection + 8);
      if (state.hp === 0) {
        state.gameOver = true;
        log(`Вас одолели зомби на ${state.day}-й день!`);
      } else {
        log(`Зомби задел вас (-6 HP, заражение ${state.infection}%).`);
      }
      updateHUD();
    }
  });
}

function drawRoomFloor(ctx, room, canvas, roomKey) {
  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bgAsset = roomBgAssets[roomKey];
  if (isAssetReady(bgAsset)) {
    try {
      ctx.drawImage(bgAsset.img, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(10, 14, 22, 0.34)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } catch (e) {
      bgAsset.failed = true;
      bgAsset.loaded = false;
    }
  } else {
    ctx.strokeStyle = room.gridColor;
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x <= canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = room.rareLoot ? "rgba(250, 204, 21, 0.28)" : "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
}

function drawReinforceSpot(ctx, spot, doorIntegrity) {
  if (!spot) return;
  ctx.fillStyle = "rgba(30, 58, 95, 0.72)";
  ctx.beginPath();
  ctx.roundRect(spot.x, spot.y, spot.w, spot.h, 6);
  ctx.fill();
  ctx.strokeStyle = "#93c5fd";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(spot.x, spot.y, spot.w, spot.h);

  ctx.fillStyle = "#e0f2fe";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText(`Дверь ${doorIntegrity}% [R]`, spot.x + 10, spot.y + 21);
}

function drawNote(ctx, note) {
  if (!note) return;
  ctx.fillStyle = note.read ? "#64748b" : "#fef08a";
  ctx.fillRect(note.x - 9, note.y - 7, 18, 14);
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 1;
  ctx.strokeRect(note.x - 9, note.y - 7, 18, 14);

  ctx.fillStyle = "#fef9c3";
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(note.read ? "Записка" : "Записка !", note.x - 22, note.y - 12);
}

function drawDoors(ctx, doors) {
  (doors || []).forEach(door => {
    const isElevator = door.to === "elevator_panel";
    ctx.fillStyle = isElevator ? "#4c3675" : "#2b4d73";
    ctx.fillRect(door.x, door.y, door.w, door.h);
    ctx.strokeStyle = isElevator ? "#c4b5fd" : "#7ab2f5";
    ctx.lineWidth = 2;
    ctx.strokeRect(door.x, door.y, door.w, door.h);

    ctx.fillStyle = isElevator ? "#ede9fe" : "#bfdbfe";
    ctx.beginPath();
    ctx.arc(door.x + door.w / 2, door.y + door.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e6eef8";
    ctx.font = "bold 12px system-ui, sans-serif";
    const textX = Math.max(14, Math.min(615, door.x + door.labelOffsetX));
    const textY = door.y < 60 ? door.y + door.h + 16 : door.y - 8;
    ctx.fillText(door.label, textX, textY);
  });
}

function drawLaptop(ctx, laptop, isBlackout) {
  if (!laptop) return;
  const { x, y, w, h } = laptop;

  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(x - 2, y + h - 2, w + 4, 7);

  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h - 6, 4);
  ctx.fill();

  ctx.fillStyle = isBlackout ? "#1e293b" : "#2dd4bf";
  ctx.fillRect(x + 4, y + 3, w - 8, h - 12);

  ctx.fillStyle = "#64748b";
  ctx.fillRect(x - 3, y + h - 5, w + 6, 5);

  ctx.fillStyle = isBlackout ? "#94a3b8" : "#99f6e4";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText(isBlackout ? "Нет света" : "Ноутбук [E]", x - 16, y - 8);
}

function drawLoot(ctx, lootList) {
  (lootList || []).forEach(item => {
    if (item.taken) return;
    const { x, y, type, amount } = item;

    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y + 9, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (type === "money") {
      ctx.fillStyle = "#eab308";
      ctx.fillRect(x - 10, y - 7, 20, 14);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 8, y - 5, 16, 10);
      ctx.fillStyle = "#422006";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.fillText("₽", x - 3, y + 3);
    } else if (type === "food") {
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 8, 20, 16, 3);
      ctx.fill();
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(x - 7, y - 5, 14, 4);
    } else {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 9, 20, 18, 3);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x - 2, y - 6, 4, 12);
      ctx.fillRect(x - 6, y - 2, 12, 4);
    }

    ctx.fillStyle = "#f8fafc";
    ctx.font = "11px system-ui, sans-serif";
    const label = type === "money" ? `${amount}₽` : type === "food" ? `Еда +${amount}` : "Аптечка";
    ctx.fillText(label, x - 20, y - 14);
  });
}

function drawVectorSurvivor(ctx, x, y, name) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#3b82f6";
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 2, 20, 13, 5);
  ctx.fill();

  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(x, y - 8, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#93c5fd";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText("!", x - 2, y - 28);
  ctx.fillStyle = "#dbeafe";
  ctx.fillText(name, x - 24, y - 17);
}

function drawSurvivors(ctx, survivors) {
  const spriteAsset = entitySpriteAssets.survivor;
  (survivors || []).forEach(s => {
    if (s.resolved) return;
    const { x, y, name } = s;

    if (isAssetReady(spriteAsset)) {
      try {
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.beginPath();
        ctx.ellipse(x, y + 12, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(spriteAsset.img, x - 16, y - 18, 32, 32);

        ctx.fillStyle = "#93c5fd";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText("!", x - 2, y - 29);
        ctx.fillStyle = "#dbeafe";
        ctx.fillText(name, x - 24, y - 20);
        return;
      } catch (e) {
        spriteAsset.failed = true;
        spriteAsset.loaded = false;
      }
    }

    drawVectorSurvivor(ctx, x, y, name);
  });
}

function drawVectorZombie(ctx, x, y, z) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#991b1b";
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 2, 20, 13, 4);
  ctx.fill();

  ctx.strokeStyle = "#84cc16";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 2);
  ctx.lineTo(x - 15, y + 5);
  ctx.moveTo(x + 9, y + 2);
  ctx.lineTo(x + 15, y + 5);
  ctx.stroke();

  ctx.fillStyle = "#84cc16";
  ctx.beginPath();
  ctx.arc(x, y - 8, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fef08a";
  ctx.fillRect(x - 4, y - 10, 2.5, 2.5);
  ctx.fillRect(x + 2, y - 10, 2.5, 2.5);

  const maxHp = z.maxHp || 35;
  const ratio = Math.max(0, Math.min(1, z.hp / maxHp));
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(x - 14, y - 23, 28, 5);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(x - 14, y - 23, 28 * ratio, 5);
}

function drawZombies(ctx, zombies) {
  const spriteAsset = entitySpriteAssets.zombie;
  (zombies || []).forEach(z => {
    if (!z.alive) return;
    const wobble = Math.sin(z.walkPhase) * 2.2;
    const x = z.x + wobble;
    const y = z.y;

    if (isAssetReady(spriteAsset)) {
      try {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.beginPath();
        ctx.ellipse(x, y + 12, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(spriteAsset.img, x - 16, y - 18, 32, 32);

        const maxHp = z.maxHp || 35;
        const ratio = Math.max(0, Math.min(1, z.hp / maxHp));
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(x - 14, y - 24, 28, 5);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(x - 14, y - 24, 28 * ratio, 5);
        return;
      } catch (e) {
        spriteAsset.failed = true;
        spriteAsset.loaded = false;
      }
    }

    drawVectorZombie(ctx, x, y, z);
  });
}

function drawVectorPlayer(ctx, p, cx, cy) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
  ctx.beginPath();
  ctx.ellipse(p.x + p.size / 2, p.y + p.size + 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.roundRect(cx - 10, cy - 2, 20, 13, 5);
  ctx.fill();

  ctx.fillStyle = "#fed7aa";
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#14532d";
  ctx.beginPath();
  ctx.arc(cx, cy - 10, 7.5, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#bbf7d0";
  ctx.beginPath();
  ctx.arc(cx + p.facingX * 11, cy + p.facingY * 11, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p) {
  const bob = p.animTimer > 0 ? Math.sin(p.animTimer) * 2 : 0;
  const cx = p.x + p.size / 2;
  const cy = p.y + p.size / 2 + bob;

  if (p.attackAnim > 0) {
    ctx.strokeStyle = "rgba(74, 222, 128, 0.75)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, -0.9, 0.9);
    ctx.stroke();
  }

  const spriteAsset = entitySpriteAssets.player;
  if (isAssetReady(spriteAsset)) {
    try {
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.beginPath();
      ctx.ellipse(p.x + p.size / 2, p.y + p.size + 2, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(spriteAsset.img, cx - 17, cy - 19, 34, 34);

      ctx.fillStyle = "#bbf7d0";
      ctx.beginPath();
      ctx.arc(cx + p.facingX * 13, cy + p.facingY * 13, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    } catch (e) {
      spriteAsset.failed = true;
      spriteAsset.loaded = false;
    }
  }

  drawVectorPlayer(ctx, p, cx, cy);
}

function drawElevatorPanel(ctx, canvas) {
  elevatorButtons = [];

  ctx.fillStyle = "rgba(5, 8, 15, 0.82)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const boxX = 110;
  const boxY = 42;
  const boxW = 580;
  const boxH = 376;

  ctx.fillStyle = "#182032";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = "#8b5cf6";
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(`🛗 Лифт ЖК · Текущий этаж: ${state.currentFloor} (Ваш: ${state.floor})`, boxX + 22, boxY + 32);

  const quickButtons = [
    { label: `Свой этаж (${state.floor})`, action: () => rideElevatorToFloor(state.floor), accent: "#16a34a" },
    { label: "1 эт. · Супермаркет", action: () => rideElevatorToSpecial("market"), accent: "#0d9488" },
    { label: "-1 · Паркинг", action: () => rideElevatorToSpecial("parking"), accent: "#b45309" },
    { label: "Закрыть [Esc]", action: closeElevator, accent: "#475569" }
  ];

  let qx = boxX + 22;
  const qy = boxY + 50;
  quickButtons.forEach(qb => {
    const qw = qb.label.includes("Супермаркет") ? 158 : qb.label.includes("Свой") ? 136 : 112;
    ctx.fillStyle = qb.accent;
    ctx.beginPath();
    ctx.roundRect(qx, qy, qw, 32, 6);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillText(qb.label, qx + 10, qy + 20);

    elevatorButtons.push({ x: qx, y: qy, w: qw, h: 32, action: qb.action });
    qx += qw + 10;
  });

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText("Выберите этаж (1–25):", boxX + 22, boxY + 106);

  const cols = 5;
  const btnW = 96;
  const btnH = 38;
  const gapX = 12;
  const gapY = 10;
  const startX = boxX + 22;
  const startY = boxY + 120;

  for (let f = MIN_FLOOR; f <= MAX_FLOOR; f++) {
    const idx = f - 1;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const bx = startX + col * (btnW + gapX);
    const by = startY + row * (btnH + gapY);

    const isCurrent = f === state.currentFloor;
    const isHome = f === state.floor;

    ctx.fillStyle = isCurrent ? "#7c3aed" : isHome ? "#1e3a5f" : "#263147";
    ctx.beginPath();
    ctx.roundRect(bx, by, btnW, btnH, 6);
    ctx.fill();

    ctx.strokeStyle = isHome ? "#60a5fa" : "#475569";
    ctx.lineWidth = isHome ? 2 : 1;
    ctx.strokeRect(bx, by, btnW, btnH);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillText(isHome ? `${f} эт. ★` : `${f} этаж`, bx + 16, by + 24);

    elevatorButtons.push({
      x: bx,
      y: by,
      w: btnW,
      h: btnH,
      action: () => rideElevatorToFloor(f)
    });
  }
}

function draw() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const roomKey = state.world[state.room] ? state.room : "home";
  const room = state.world[roomKey];

  drawRoomFloor(ctx, room, canvas, roomKey);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`${room.name} (${room.floorLabel}) — День ${state.day}/${EVAC_DAY}`, 22, 32);

  drawDoors(ctx, room.doors);
  drawLaptop(ctx, room.laptop, state.blackoutDays > 0);
  drawReinforceSpot(ctx, room.reinforceSpot, state.doorIntegrity);
  drawNote(ctx, room.note);
  drawLoot(ctx, room.loot);
  drawSurvivors(ctx, room.survivors);
  drawZombies(ctx, room.zombies);
  drawPlayer(ctx, state.player);

  if (state.blackoutDays > 0) {
    const px = state.player.x + state.player.size / 2;
    const py = state.player.y + state.player.size / 2;
    const grad = ctx.createRadialGradient(px, py, 35, px, py, 165);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(5, 7, 12, 0.88)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (elevatorOpen) {
    drawElevatorPanel(ctx, canvas);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

document.getElementById("game").addEventListener("pointerdown", e => {
  if (!elevatorOpen) return;
  const canvas = e.currentTarget;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (e.clientX - rect.left) * scaleX;
  const y = (e.clientY - rect.top) * scaleY;

  for (const btn of elevatorButtons) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      btn.action();
      return;
    }
  }
});

if (joystickBase) {
  joystickBase.addEventListener("pointerdown", e => {
    if (isAnyModalOpen() || state.gameOver || state.evacuated) return;
    e.preventDefault();
    stickState.active = true;
    stickState.pointerId = e.pointerId;
    joystickBase.classList.add("active");
    if (joystickBase.setPointerCapture) {
      try {
        joystickBase.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    updateJoystickFromClientPoint(e.clientX, e.clientY);
  });

  joystickBase.addEventListener("pointermove", e => {
    if (!stickState.active || e.pointerId !== stickState.pointerId) return;
    if (isAnyModalOpen()) {
      resetJoystick();
      return;
    }
    e.preventDefault();
    updateJoystickFromClientPoint(e.clientX, e.clientY);
  });

  const endStick = e => {
    if (!stickState.active) return;
    if (e && e.pointerId !== undefined && stickState.pointerId !== null && e.pointerId !== stickState.pointerId) {
      return;
    }
    if (e && e.preventDefault) e.preventDefault();
    resetJoystick();
  };

  joystickBase.addEventListener("pointerup", endStick);
  joystickBase.addEventListener("pointercancel", endStick);
  window.addEventListener("pointerup", endStick);
  window.addEventListener("pointercancel", endStick);
}

window.addEventListener("keydown", e => {
  if (elevatorOpen) {
    if (e.code === "Escape") {
      closeElevator();
    }
    return;
  }
  if (isAnyModalOpen()) return;
  keys[e.code] = true;
  if (e.code === "Space" || e.code === "KeyF") {
    e.preventDefault();
    attackNearby();
  }
  if (e.code === "KeyE") {
    openLaptop();
  }
  if (e.code === "KeyR") {
    reinforceDoorInHome();
  }
  if (e.code === "KeyQ") {
    useSuppressant();
  }
});

window.addEventListener("keyup", e => {
  keys[e.code] = false;
});

document.getElementById("btnAttack").onclick = attackNearby;
document.getElementById("padAttackBtn").addEventListener("pointerdown", e => {
  e.preventDefault();
  attackNearby();
});
document.getElementById("padLaptopBtn").addEventListener("pointerdown", e => {
  e.preventDefault();
  openLaptop();
});

document.getElementById("btnNextDay").onclick = nextDay;
document.getElementById("btnHeal").onclick = healPlayer;
document.getElementById("btnSuppressant").onclick = useSuppressant;
document.getElementById("btnReinforceDoor").onclick = reinforceDoorInHome;
document.getElementById("btnLaptop").onclick = openLaptop;
document.getElementById("btnCloseModal").onclick = closeLaptop;
document.getElementById("btnReset").onclick = () => {
  localStorage.removeItem(STORAGE_KEY);
  state = createInitialState();
  doorCooldown = 0;
  resetJoystick();
  closeElevator();
  closeSurvivorModal();
  updateHUD();
  log(state.lastLog);
};
const gameApp = document.getElementById("gameApp");
const btnFullscreen = document.getElementById("btnFullscreen");

function isFullscreenActive() {
  return Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement
  );
}

function syncFullscreenButton() {
  if (!btnFullscreen) return;
  btnFullscreen.textContent = isFullscreenActive() ? "Выйти из полного экрана" : "На весь экран";
}

async function toggleFullscreenLandscape() {
  try {
    if (!isFullscreenActive()) {
      const target = gameApp || document.documentElement;
      if (target.requestFullscreen) {
        await target.requestFullscreen({ navigationUI: "hide" });
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
      if (screen.orientation && typeof screen.orientation.lock === "function") {
        try {
          await screen.orientation.lock("landscape");
        } catch (err) {}
      }
      log("Полноэкранный режим включён. Поверните телефон горизонтально для удобного обзора.");
    } else {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        try {
          screen.orientation.unlock();
        } catch (err) {}
      }
      log("Полноэкранный режим выключен.");
    }
  } catch (err) {
    log("Поверните телефон горизонтально — интерфейс подстроится автоматически.");
  } finally {
    syncFullscreenButton();
  }
}

if (btnFullscreen) {
  btnFullscreen.onclick = toggleFullscreenLandscape;
}

document.addEventListener("fullscreenchange", () => {
  resetJoystick();
  syncFullscreenButton();
});
document.addEventListener("webkitfullscreenchange", () => {
  resetJoystick();
  syncFullscreenButton();
});
window.addEventListener("orientationchange", () => {
  resetJoystick();
});

syncFullscreenButton();

updateHUD();
loop();
