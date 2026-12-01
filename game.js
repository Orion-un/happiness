const STORAGE_KEY = "happiness_100_days_save_v5";
const EVAC_DAY = 100;

const SHOP_ITEMS = [
  { id: "food", name: "Набор еды и воды", price: 25, desc: "Восстанавливает голод/силы при ночёвке", key: "food", qty: 2 },
  { id: "med", name: "Аптечка", price: 35, desc: "+35 HP при лечении", key: "meds", qty: 1 },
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
    line: "«Карантин затянулся... Если у вас есть безопасный угол, я готов помочь с дежурством до эвакуации»."
  },
  {
    name: "Джи-су",
    line: "«Я спряталась здесь, когда отключили свет. Возьмёте с собой или хотя бы поделитесь припасами?»"
  },
  {
    name: "Хён-у",
    line: "«Снаружи шумно. Я знаю кое-что про этот дом, но мне нужно продержаться до 100-го дня»."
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

function randomPoint(marginX = 130, marginY = 105) {
  return {
    x: randInt(marginX, 800 - marginX),
    y: randInt(marginY, 460 - marginY)
  };
}

function generateLoot(count, pool) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const pos = randomPoint(145, 100);
    const kind = pickRandom(pool);
    if (kind === "money") {
      list.push({ id: `m_${Math.random()}`, x: pos.x, y: pos.y, type: "money", amount: randInt(15, 45), taken: false });
    } else if (kind === "food") {
      list.push({ id: `f_${Math.random()}`, x: pos.x, y: pos.y, type: "food", amount: randInt(1, 2), taken: false });
    } else {
      list.push({ id: `a_${Math.random()}`, x: pos.x, y: pos.y, type: "meds", amount: 1, taken: false });
    }
  }
  return list;
}

function generateZombies(count, baseHp, prefix) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const pos = randomPoint(220, 115);
    list.push({
      id: `${prefix}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      x: pos.x,
      y: pos.y,
      hp: baseHp + randInt(-5, 10),
      alive: true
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

function generateWorld(floor) {
  const isLowerFloor = floor <= 8;
  const isUpperFloor = floor >= 18;

  return {
    home: {
      name: "Ваша квартира",
      floorLabel: `${floor} этаж`,
      bg: "#1d2736",
      laptop: { x: 180, y: 120, w: 36, h: 28 },
      doors: [
        { x: 740, y: 190, w: 40, h: 80, to: "hall", spawnX: 90, spawnY: 220, label: "В коридор →", labelOffsetX: -85 }
      ],
      zombies: [],
      loot: generateLoot(randInt(0, 1), ["money", "food"]),
      survivors: []
    },
    hall: {
      name: "Коридор вашего этажа",
      floorLabel: `${floor} этаж`,
      bg: "#23222c",
      doors: [
        { x: 20, y: 190, w: 40, h: 80, to: "home", spawnX: 685, spawnY: 220, label: "← Квартира", labelOffsetX: -10 },
        { x: 740, y: 85, w: 40, h: 75, to: "neighbor", spawnX: 90, spawnY: 220, label: "Соседняя кв. →", labelOffsetX: -105 },
        { x: 740, y: 300, w: 40, h: 75, to: "stairs", spawnX: 90, spawnY: 220, label: "Лестница →", labelOffsetX: -85 }
      ],
      zombies: generateZombies(isLowerFloor ? randInt(2, 3) : randInt(1, 2), 28, "hall_z"),
      loot: generateLoot(randInt(1, 3), ["money", "food", "meds"]),
      survivors: generateSurvivors(randInt(0, 1), "hall_s")
    },
    neighbor: {
      name: "Соседняя квартира",
      floorLabel: `${floor} этаж`,
      bg: "#291e24",
      doors: [
        { x: 20, y: 190, w: 40, h: 80, to: "hall", spawnX: 680, spawnY: 120, label: "← В коридор", labelOffsetX: -10 }
      ],
      zombies: generateZombies(randInt(2, 3), 34, "nbr_z"),
      loot: generateLoot(randInt(2, 4), ["money", "meds", "food"]),
      survivors: generateSurvivors(randInt(1, 2), "nbr_s")
    },
    stairs: {
      name: "Лестничная клетка ЖК",
      floorLabel: `Этажи 1–25 (ваш: ${floor})`,
      bg: "#20262b",
      doors: [
        { x: 20, y: 190, w: 40, h: 80, to: "hall", spawnX: 680, spawnY: 330, label: "← На этаж", labelOffsetX: -10 },
        { x: 360, y: 20, w: 80, h: 36, to: "market", spawnX: 389, spawnY: 325, label: "↑ 1 эт. Супермаркет", labelOffsetX: -45 },
        { x: 360, y: 404, w: 80, h: 36, to: "parking", spawnX: 389, spawnY: 105, label: "↓ Паркинг", labelOffsetX: -25 }
      ],
      zombies: generateZombies(randInt(1, 3), 30, "st_z"),
      loot: generateLoot(randInt(1, 2), ["money", "food"]),
      survivors: []
    },
    market: {
      name: "Супермаркет ЖК",
      floorLabel: "1 этаж",
      bg: "#1f2b24",
      doors: [
        { x: 360, y: 404, w: 80, h: 36, to: "stairs", spawnX: 389, spawnY: 105, label: "↓ На лестницу", labelOffsetX: -35 }
      ],
      zombies: generateZombies(isUpperFloor ? randInt(3, 4) : randInt(2, 4), 36, "mkt_z"),
      loot: generateLoot(randInt(3, 5), ["food", "money", "meds"]),
      survivors: generateSurvivors(randInt(1, 2), "mkt_s")
    },
    parking: {
      name: "Подземный паркинг",
      floorLabel: "Уровень -1",
      bg: "#26211c",
      doors: [
        { x: 360, y: 20, w: 80, h: 36, to: "stairs", spawnX: 389, spawnY: 325, label: "↑ На лестницу", labelOffsetX: -35 }
      ],
      zombies: generateZombies(randInt(3, 5), 40, "pkg_z"),
      loot: generateLoot(randInt(3, 5), ["money", "meds", "food"]),
      survivors: generateSurvivors(randInt(1, 2), "pkg_s")
    }
  };
}

function createInitialState() {
  const aptNum = randInt(1, 1000);
  const floor = Math.max(1, Math.min(25, Math.ceil(aptNum / 40)));
  const aptType = pickRandom(APT_TYPES);
  const condition = pickRandom(APT_CONDITIONS);

  return {
    aptNum,
    floor,
    aptType,
    conditionLabel: condition.label,
    day: 1,
    hp: 100,
    maxHp: 100,
    atk: 15,
    money: 50 + condition.moneyBonus,
    food: 2 + condition.foodBonus,
    meds: 1 + condition.medsBonus,
    rescuedCount: 0,
    helpedCount: 0,
    pendingOrders: [],
    blackoutDays: 0,
    quarantineDays: 0,
    room: "home",
    player: { x: 110, y: 220, size: 22, speed: 3.6 },
    world: generateWorld(floor),
    gameOver: false,
    evacuated: false,
    lastLog: `Квартира №${aptNum} (${floor} эт., ${aptType}, ${condition.label.toLowerCase()}). До эвакуации ${EVAC_DAY - 1} дн.`
  };
}

let state = loadState();
let doorCooldown = 0;
let activeSurvivorRef = null;
const keys = {};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        blackoutDays: 0,
        quarantineDays: 0,
        helpedCount: 0,
        ...parsed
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

function isAnyModalOpen() {
  return (
    document.getElementById("laptopModal").classList.contains("open") ||
    document.getElementById("survivorModal").classList.contains("open")
  );
}

function getDailyFoodNeed() {
  return 1 + Math.floor(state.rescuedCount / 2);
}

function getStatusTagsHtml() {
  const tags = [];
  if (state.blackoutDays > 0) {
    tags.push(`<span class="tag-warn">⚡ Отключение света (${state.blackoutDays} дн.)</span>`);
  }
  if (state.quarantineDays > 0) {
    tags.push(`<span class="tag-alert">🚧 Жёсткий карантин (${state.quarantineDays} дн.)</span>`);
  }
  if (tags.length === 0) {
    tags.push(`<span class="tag-ok">Режим: обычный карантин</span>`);
  }
  return tags.join(" &nbsp;|&nbsp; ");
}

function updateHUD() {
  const daysLeft = Math.max(0, EVAC_DAY - state.day);
  const foodNeed = getDailyFoodNeed();
  document.getElementById("statsBar").innerHTML = `
    <span>День: <b>${state.day}/${EVAC_DAY}</b> (ост. ${daysLeft} дн.)</span>
    <span>HP: <b>${state.hp}/${state.maxHp}</b> | Атака: <b>${state.atk}</b></span>
    <span>₽: <b>${state.money}</b> | Еда: <b>${state.food}</b> (ночь: -${foodNeed}) | Аптечки: <b>${state.meds}</b></span>
    <span>Спасено: <b>${state.rescuedCount}</b> (помощь: <b>${state.helpedCount}</b>)</span>
  `;
  document.getElementById("aptInfoBar").innerHTML = `
    <span>Убежище: <b>Квартира №${state.aptNum}</b> (${state.floor} этаж, ${state.aptType})</span>
    <span>${getStatusTagsHtml()}</span>
  `;
  document.getElementById("logBox").textContent = state.lastLog;
}

function openSurvivorModal(survivor) {
  activeSurvivorRef = survivor;
  Object.keys(keys).forEach(k => {
    keys[k] = false;
  });

  document.getElementById("survivorTitle").textContent = `Встреча: ${survivor.name}`;
  document.getElementById("survivorReplica").textContent = survivor.line;
  document.getElementById("survivorStatusHint").textContent =
    `Ваши ресурсы: ${state.food} еды, ${state.money} ₽ | Уже принято в убежище: ${state.rescuedCount}`;

  const choicesBox = document.getElementById("survivorChoices");
  choicesBox.innerHTML = "";

  const btnTake = document.createElement("button");
  btnTake.className = "choice-btn";
  btnTake.innerHTML = `<b>Принять в убежище</b> — засчитывается в спасённые (+1 к эвакуации), но повышает расход еды при достижении каждого 2-го спасённого.`;
  btnTake.onclick = () => {
    survivor.resolved = true;
    state.rescuedCount += 1;
    closeSurvivorModal();
    log(`${survivor.name} принят в убежище! Всего спасено к 100-му дню: ${state.rescuedCount}.`);
    updateHUD();
  };

  const canShare = state.food >= 1 && state.money >= 15;
  const btnShare = document.createElement("button");
  btnShare.className = "choice-btn";
  btnShare.disabled = !canShare;
  btnShare.innerHTML = `<b>Поделиться припасами (-1 еда, -15 ₽)</b> — поддержать выжившего и получить +1 к очкам помощи${!canShare ? " (не хватает ресурсов)" : ""}.`;
  btnShare.onclick = () => {
    if (state.food < 1 || state.money < 15) return;
    state.food -= 1;
    state.money -= 15;
    state.helpedCount += 1;
    survivor.resolved = true;
    closeSurvivorModal();
    log(`Вы поделились едой и 15 ₽ с выжившим (${survivor.name}). Очки помощи: ${state.helpedCount}.`);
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
  const outsideFloor = state.room === "stairs" || state.room === "market" || state.room === "parking";
  let quarantinePenaltyText = "";

  if (state.quarantineDays > 0 && outsideFloor) {
    state.hp = Math.max(0, state.hp - 10);
    quarantinePenaltyText = " Из-за жёсткого карантина за пределами этажа вы получили -10 HP.";
  }

  if (state.blackoutDays > 0) state.blackoutDays -= 1;
  if (state.quarantineDays > 0) state.quarantineDays -= 1;

  const roll = Math.random();

  if (roll < 0.24) {
    const days = randInt(1, 2);
    state.blackoutDays = Math.max(state.blackoutDays, days);
    return `Событие: отключили свет (на ${days} дн.)! Темно, ноутбук в квартире не работает без питания.${quarantinePenaltyText}`;
  }

  if (roll < 0.46) {
    const days = randInt(1, 2);
    state.quarantineDays = Math.max(state.quarantineDays, days);
    return `Событие: введён жёсткий карантин (на ${days} дн.)! На лестнице, в магазине и паркинге стало опаснее.${quarantinePenaltyText}`;
  }

  if (roll < 0.72) {
    const targetRooms = ["hall", "neighbor", "stairs"];
    const chosenRoomKey = pickRandom(targetRooms);
    const addedCount = randInt(1, 2);
    const spawned = generateZombies(addedCount, 32, `ev_${state.day}`);
    state.world[chosenRoomKey].zombies.push(...spawned);
    return `Событие: в локации «${state.world[chosenRoomKey].name}» появились новые зомби (+${addedCount})!${quarantinePenaltyText}`;
  }

  if (roll < 0.86) {
    const bonusMoney = randInt(10, 25);
    state.money += bonusMoney;
    return `Событие: у двери квартиры вы нашли оставленный свёрток (+${bonusMoney} ₽).${quarantinePenaltyText}`;
  }

  return `Ночь прошла относительно спокойно.${quarantinePenaltyText}`;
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
  const foodNeed = getDailyFoodNeed();
  let foodMsg = "";

  if (state.food >= foodNeed) {
    state.food -= foodNeed;
  } else {
    state.food = 0;
    state.hp -= 15;
    foodMsg = ` Не хватило еды на ночь (нужно ${foodNeed}) — вы потеряли 15 HP.`;
  }

  const arrived = [];
  state.pendingOrders = state.pendingOrders.filter(order => {
    order.daysLeft -= 1;
    if (order.daysLeft <= 0) {
      if (order.key === "atkBonus") state.atk += order.qty;
      else state[order.key] += order.qty;
      arrived.push(order.name);
      return false;
    }
    return true;
  });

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

  updateHUD();
}

function healPlayer() {
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;
  if (state.meds <= 0) return log("Нет аптечек.");
  if (state.hp >= state.maxHp) return log("Здоровье уже полное.");
  state.meds -= 1;
  state.hp = Math.min(state.maxHp, state.hp + 35);
  log("Вы использовали аптечку (+35 HP).");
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
  const room = state.world[state.room];
  const p = state.player;
  let hitAny = false;

  room.zombies.forEach(z => {
    if (!z.alive) return;
    const dist = Math.hypot(z.x - p.x, z.y - p.y);
    if (dist < 62) {
      hitAny = true;
      z.hp -= state.atk;
      if (z.hp <= 0) {
        z.alive = false;
        const reward = randInt(10, 25);
        state.money += reward;
        log(`Зомби повержен! Найдено ${reward} ₽.`);
      } else {
        log(`Удар по зомби (-${state.atk} HP, осталось ${z.hp}).`);
      }
    }
  });

  if (!hitAny) log("Рядом нет зомби в радиусе удара.");
  updateHUD();
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.size > b.x && a.y < b.y + b.h && a.y + a.size > b.y;
}

function update() {
  if (doorCooldown > 0) doorCooldown -= 1;
  if (state.gameOver || state.evacuated || isAnyModalOpen()) return;

  const p = state.player;
  let dx = 0, dy = 0;
  if (keys["ArrowLeft"] || keys["KeyA"]) dx -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) dx += 1;
  if (keys["ArrowUp"] || keys["KeyW"]) dy -= 1;
  if (keys["ArrowDown"] || keys["KeyS"]) dy += 1;

  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  p.x = Math.max(12, Math.min(800 - p.size - 12, p.x + dx * p.speed));
  p.y = Math.max(12, Math.min(460 - p.size - 12, p.y + dy * p.speed));

  const room = state.world[state.room];
  if (!room) return;

  const pBox = { x: p.x, y: p.y, size: p.size };

  if (doorCooldown === 0 && room.doors) {
    for (const door of room.doors) {
      if (rectsOverlap(pBox, door) && state.world[door.to]) {
        state.room = door.to;
        p.x = door.spawnX;
        p.y = door.spawnY;
        doorCooldown = 18;
        log(`Вы перешли в локацию: «${state.world[state.room].name}».`);
        updateHUD();
        return;
      }
    }
  }

  room.loot.forEach(item => {
    if (item.taken) return;
    if (Math.hypot(item.x - (p.x + 11), item.y - (p.y + 11)) < 26) {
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
      updateHUD();
    }
  });

  room.survivors.forEach(s => {
    if (s.resolved) return;
    if (s.ignoredCooldown > 0) {
      s.ignoredCooldown -= 1;
      return;
    }
    if (!activeSurvivorRef && Math.hypot(s.x - (p.x + 11), s.y - (p.y + 11)) < 28) {
      openSurvivorModal(s);
    }
  });

  const enemySpeed = state.quarantineDays > 0 ? 1.45 : 1.15;
  const hitChance = state.quarantineDays > 0 ? 0.045 : 0.03;

  room.zombies.forEach(z => {
    if (!z.alive) return;
    const dist = Math.hypot(p.x - z.x, p.y - z.y);
    if (dist < 195 && dist > 4) {
      z.x += ((p.x - z.x) / dist) * enemySpeed;
      z.y += ((p.y - z.y) / dist) * enemySpeed;
    }
    if (dist < 24 && Math.random() < hitChance) {
      state.hp = Math.max(0, state.hp - 6);
      if (state.hp === 0) {
        state.gameOver = true;
        log(`Вас одолели зомби на ${state.day}-й день!`);
      } else {
        log("Зомби задел вас (-6 HP)! Отходите или бейте (Пробел/F).");
      }
      updateHUD();
    }
  });
}

function draw() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const room = state.world[state.room] || state.world.home;

  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#9fb0d4";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`${room.name} (${room.floorLabel}) — День ${state.day}/${EVAC_DAY}`, 20, 32);

  (room.doors || []).forEach(door => {
    ctx.fillStyle = "#3b6998";
    ctx.fillRect(door.x, door.y, door.w, door.h);
    ctx.fillStyle = "#e6eef8";
    ctx.font = "12px system-ui, sans-serif";
    const textX = Math.max(12, Math.min(660, door.x + door.labelOffsetX));
    const textY = door.y < 60 ? door.y + door.h + 15 : door.y - 8;
    ctx.fillText(door.label, textX, textY);
  });

  if (room.laptop) {
    ctx.fillStyle = state.blackoutDays > 0 ? "#475569" : "#48b5a3";
    ctx.fillRect(room.laptop.x, room.laptop.y, room.laptop.w, room.laptop.h);
    ctx.fillStyle = "#d8fff8";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(state.blackoutDays > 0 ? "Нет света" : "Ноутбук [E]", room.laptop.x - 16, room.laptop.y - 8);
  }

  (room.loot || []).forEach(item => {
    if (item.taken) return;
    if (item.type === "money") ctx.fillStyle = "#f2c14e";
    else if (item.type === "food") ctx.fillStyle = "#fb923c";
    else ctx.fillStyle = "#6ee7b7";

    ctx.beginPath();
    ctx.arc(item.x, item.y, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = "11px system-ui, sans-serif";
    const label = item.type === "money" ? `${item.amount}₽` : item.type === "food" ? `Еда +${item.amount}` : "Аптечка";
    ctx.fillText(label, item.x - 18, item.y - 14);
  });

  (room.survivors || []).forEach(s => {
    if (s.resolved) return;
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(s.x - 10, s.y - 10, 20, 20);
    ctx.fillStyle = "#dbeafe";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(s.name, s.x - 22, s.y - 15);
  });

  (room.zombies || []).forEach(z => {
    if (!z.alive) return;
    ctx.fillStyle = "#e05260";
    ctx.fillRect(z.x - 11, z.y - 11, 22, 22);
    ctx.fillStyle = "#ffd6db";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(`HP ${z.hp}`, z.x - 14, z.y - 15);
  });

  const p = state.player;
  ctx.fillStyle = "#4ade80";
  ctx.fillRect(p.x, p.y, p.size, p.size);
  ctx.fillStyle = "#dcfce7";
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillText("Вы", p.x + 3, p.y - 6);

  if (state.blackoutDays > 0) {
    const px = p.x + p.size / 2;
    const py = p.y + p.size / 2;
    const grad = ctx.createRadialGradient(px, py, 35, px, py, 165);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(5, 7, 12, 0.88)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", e => {
  if (isAnyModalOpen()) return;
  keys[e.code] = true;
  if (e.code === "Space" || e.code === "KeyF") {
    e.preventDefault();
    attackNearby();
  }
  if (e.code === "KeyE") {
    openLaptop();
  }
});

window.addEventListener("keyup", e => {
  keys[e.code] = false;
});

document.querySelectorAll(".pad-btn").forEach(btn => {
  const keyCode = btn.getAttribute("data-key");
  const press = e => {
    if (isAnyModalOpen()) return;
    e.preventDefault();
    keys[keyCode] = true;
  };
  const release = e => {
    e.preventDefault();
    keys[keyCode] = false;
  };
  btn.addEventListener("pointerdown", press);
  btn.addEventListener("pointerup", release);
  btn.addEventListener("pointerleave", release);
  btn.addEventListener("pointercancel", release);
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
document.getElementById("btnLaptop").onclick = openLaptop;
document.getElementById("btnCloseModal").onclick = closeLaptop;
document.getElementById("btnReset").onclick = () => {
  localStorage.removeItem(STORAGE_KEY);
  state = createInitialState();
  doorCooldown = 0;
  closeSurvivorModal();
  updateHUD();
  log(state.lastLog);
};

updateHUD();
loop();
