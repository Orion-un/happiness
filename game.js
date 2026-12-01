const STORAGE_KEY = "happiness_100_days_save_v1";
const EVAC_DAY = 100;

const SHOP_ITEMS = [
  { id: "food", name: "Набор еды и воды", price: 25, desc: "Восстанавливает голод/силы при ночёвке", key: "food", qty: 2 },
  { id: "med", name: "Аптечка", price: 35, desc: "+35 HP при лечении", key: "meds", qty: 1 },
  { id: "weapon", name: "Усиление оружия", price: 50, desc: "+8 урона по зомби", key: "atkBonus", qty: 8 }
];

const ROOMS = {
  home: {
    name: "Ваша квартира",
    bg: "#1d2736",
    doorTo: "hall",
    doorLabel: "Выход в коридор →",
    doorRect: { x: 740, y: 190, w: 40, h: 80 },
    laptop: { x: 180, y: 120, w: 36, h: 28 },
    zombies: [],
    loot: [],
    survivors: []
  },
  hall: {
    name: "Коридор этажа",
    bg: "#23222c",
    doorTo: "home",
    doorLabel: "← В квартиру",
    doorRect: { x: 20, y: 190, w: 40, h: 80 },
    nextRoom: "neighbor",
    nextRect: { x: 740, y: 190, w: 40, h: 80 },
    nextLabel: "Соседняя кв. →",
    zombies: [
      { id: "z1", x: 420, y: 220, hp: 30, alive: true }
    ],
    loot: [
      { id: "l1", x: 540, y: 120, type: "money", amount: 25, taken: false }
    ],
    survivors: []
  },
  neighbor: {
    name: "Соседняя квартира",
    bg: "#291e24",
    doorTo: "hall",
    doorLabel: "← В коридор",
    doorRect: { x: 20, y: 190, w: 40, h: 80 },
    zombies: [
      { id: "z2", x: 380, y: 160, hp: 35, alive: true },
      { id: "z3", x: 520, y: 290, hp: 35, alive: true }
    ],
    loot: [
      { id: "l2", x: 630, y: 110, type: "meds", amount: 1, taken: false },
      { id: "l3", x: 630, y: 310, type: "money", amount: 40, taken: false }
    ],
    survivors: [
      { id: "s1", x: 660, y: 220, rescued: false, name: "Сосед Мин" }
    ]
  }
};

function createInitialState() {
  const aptNum = Math.floor(Math.random() * 1000) + 1;
  const floor = Math.max(1, Math.min(25, Math.ceil(aptNum / 40)));
  return {
    aptNum,
    floor,
    day: 1,
    hp: 100,
    maxHp: 100,
    atk: 15,
    money: 60,
    food: 2,
    meds: 1,
    rescuedCount: 0,
    pendingOrders: [],
    room: "home",
    player: { x: 110, y: 220, size: 22, speed: 3.3 },
    world: JSON.parse(JSON.stringify(ROOMS)),
    gameOver: false,
    evacuated: false,
    lastLog: `Вы заселились в квартиру №${aptNum} (${floor} этаж). До эвакуации ${EVAC_DAY - 1} дн.`
  };
}

let state = loadState();
const keys = {};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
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

function updateHUD() {
  const daysLeft = Math.max(0, EVAC_DAY - state.day);
  document.getElementById("statsBar").innerHTML = `
    <span><b>Кв. №${state.aptNum}</b> (эт. ${state.floor})</span>
    <span>День: <b>${state.day}/${EVAC_DAY}</b> (ост. ${daysLeft} дн.)</span>
    <span>HP: <b>${state.hp}/${state.maxHp}</b> | Атака: <b>${state.atk}</b></span>
    <span>₽: <b>${state.money}</b> | Еда: <b>${state.food}</b> | Аптечки: <b>${state.meds}</b></span>
    <span>Спасено: <b>${state.rescuedCount}</b></span>
  `;
  document.getElementById("logBox").textContent = state.lastLog;
}

function nextDay() {
  if (state.gameOver || state.evacuated) return;

  if (state.day >= EVAC_DAY) {
    state.evacuated = true;
    log(`100-й день настал! Эвакуация прибыла. Вы выжили и спасли людей: ${state.rescuedCount}.`);
    updateHUD();
    return;
  }

  state.day += 1;

  if (state.food > 0) {
    state.food -= 1;
  } else {
    state.hp -= 15;
    log("Не хватило еды на ночь — вы потеряли 15 HP!");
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

  if (state.hp <= 0) {
    state.hp = 0;
    state.gameOver = true;
    log(`Вы погибли на ${state.day}-й день. Нажмите «Новая игра», чтобы попробовать снова.`);
  } else if (state.day === EVAC_DAY) {
    state.evacuated = true;
    log(`ДЕНЬ 100! Эвакуация у подъезда! Спасённых выживших: ${state.rescuedCount}.`);
  } else if (arrived.length > 0) {
    log(`Наступил день ${state.day}. Доставлено с ноутбука: ${arrived.join(", ")}.`);
  } else if (state.food >= 0 && state.hp > 0 && !state.lastLog.includes("15 HP")) {
    log(`Наступил день ${state.day}. Вы переночевали в квартире №${state.aptNum}.`);
  }

  updateHUD();
}

function healPlayer() {
  if (state.gameOver || state.evacuated) return;
  if (state.meds <= 0) return log("Нет аптечек.");
  if (state.hp >= state.maxHp) return log("Здоровье уже полное.");
  state.meds -= 1;
  state.hp = Math.min(state.maxHp, state.hp + 35);
  log("Вы использовали аптечку (+35 HP).");
  updateHUD();
}

function openLaptop() {
  if (state.room !== "home") {
    return log("Ноутбук остался дома — вернитесь в свою квартиру.");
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
  if (state.gameOver || state.evacuated) return;
  const room = state.world[state.room];
  const p = state.player;
  let hitAny = false;

  room.zombies.forEach(z => {
    if (!z.alive) return;
    const dist = Math.hypot(z.x - p.x, z.y - p.y);
    if (dist < 55) {
      hitAny = true;
      z.hp -= state.atk;
      if (z.hp <= 0) {
        z.alive = false;
        state.money += 15;
        log("Зомби повержен! Найдено 15 ₽.");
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
  if (state.gameOver || state.evacuated) return;
  if (document.getElementById("laptopModal").classList.contains("open")) return;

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
  const pBox = { x: p.x, y: p.y, size: p.size };

  if (room.doorRect && rectsOverlap(pBox, room.doorRect)) {
    state.room = room.doorTo;
    p.x = room.doorTo === "home" ? 690 : 80;
    p.y = 215;
    log(`Вы перешли в локацию: «${state.world[state.room].name}».`);
    updateHUD();
    return;
  }

  if (room.nextRect && rectsOverlap(pBox, room.nextRect)) {
    state.room = room.nextRoom;
    p.x = 80;
    p.y = 215;
    log(`Вы вошли в локацию: «${state.world[state.room].name}».`);
    updateHUD();
    return;
  }

  room.loot.forEach(item => {
    if (item.taken) return;
    if (Math.hypot(item.x - (p.x + 11), item.y - (p.y + 11)) < 26) {
      item.taken = true;
      if (item.type === "money") {
        state.money += item.amount;
        log(`Подобрано: +${item.amount} ₽.`);
      } else if (item.type === "meds") {
        state.meds += item.amount;
        log(`Подобрана аптечка (+${item.amount}).`);
      }
      updateHUD();
    }
  });

  room.survivors.forEach(s => {
    if (s.rescued) return;
    if (Math.hypot(s.x - (p.x + 11), s.y - (p.y + 11)) < 28) {
      s.rescued = true;
      state.rescuedCount += 1;
      log(`Вы спасли выжившего (${s.name})! Всего спасено: ${state.rescuedCount}.`);
      updateHUD();
    }
  });

  room.zombies.forEach(z => {
    if (!z.alive) return;
    const dist = Math.hypot(p.x - z.x, p.y - z.y);
    if (dist < 190 && dist > 4) {
      z.x += ((p.x - z.x) / dist) * 1.1;
      z.y += ((p.y - z.y) / dist) * 1.1;
    }
    if (dist < 24 && Math.random() < 0.03) {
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
  const room = state.world[state.room];

  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#9fb0d4";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`${room.name} — День ${state.day}/${EVAC_DAY}`, 20, 32);

  if (room.doorRect) {
    ctx.fillStyle = "#3b6998";
    ctx.fillRect(room.doorRect.x, room.doorRect.y, room.doorRect.w, room.doorRect.h);
    ctx.fillStyle = "#e6eef8";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(room.doorLabel, room.doorRect.x - 95, room.doorRect.y - 8);
  }

  if (room.nextRect) {
    ctx.fillStyle = "#3b6998";
    ctx.fillRect(room.nextRect.x, room.nextRect.y, room.nextRect.w, room.nextRect.h);
    ctx.fillStyle = "#e6eef8";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(room.nextLabel, room.nextRect.x - 95, room.nextRect.y - 8);
  }

  if (room.laptop) {
    ctx.fillStyle = "#48b5a3";
    ctx.fillRect(room.laptop.x, room.laptop.y, room.laptop.w, room.laptop.h);
    ctx.fillStyle = "#d8fff8";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText("Ноутбук [E]", room.laptop.x - 14, room.laptop.y - 8);
  }

  room.loot.forEach(item => {
    if (item.taken) return;
    ctx.fillStyle = item.type === "money" ? "#f2c14e" : "#6ee7b7";
    ctx.beginPath();
    ctx.arc(item.x, item.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(item.type === "money" ? `${item.amount}₽` : "Аптечка", item.x - 16, item.y - 14);
  });

  room.survivors.forEach(s => {
    if (s.rescued) return;
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(s.x - 10, s.y - 10, 20, 20);
    ctx.fillStyle = "#dbeafe";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(s.name, s.x - 20, s.y - 15);
  });

  room.zombies.forEach(z => {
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
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", e => {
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

document.getElementById("btnNextDay").onclick = nextDay;
document.getElementById("btnHeal").onclick = healPlayer;
document.getElementById("btnLaptop").onclick = openLaptop;
document.getElementById("btnCloseModal").onclick = closeLaptop;
document.getElementById("btnReset").onclick = () => {
  localStorage.removeItem(STORAGE_KEY);
  state = createInitialState();
  updateHUD();
  log(state.lastLog);
};

updateHUD();
loop();