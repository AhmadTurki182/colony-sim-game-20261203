// Havenbrook: the colony's economy — the day clock, the seasons, hunger and
// happiness, newcomers, the trader, and the market. One tick advances the
// whole colony; the colonists' own work lives in colonists.js.
import { DAY_LENGTH, SEASON_DAYS, SEASONS, NEEDS, TRADER, START, BUILDINGS } from './config.js';
import { countBuilt } from './world.js';
import { createColonist } from './colonists.js';

// A fresh colony: day 1, spring morning, the starting stockpile.
export function createEconomy() {
  return {
    day: 1,
    time: 0, // 0..1 across the day, 0 is 06:00
    season: 'Spring',
    resources: { wood: START.wood, food: START.food, stone: START.stone, tools: START.tools, gold: START.gold },
    foodCap: START.foodCap,
    happiness: NEEDS.happinessBase,
    events: [],
    score: 0,
    fedToday: 0,
    hungryToday: 0,
  };
}

// The hour on the clock (the day runs 06:00 to 06:00).
export function clockHour(game) {
  return Math.floor((6 + game.time * 24) % 24);
}

// The season of a day number: four days each, cycling.
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % 4];
}

// One simulation step: move the clock, grow crops, and roll the day over.
export function tickEconomy(game, dt) {
  game.time += dt / DAY_LENGTH;
  // Crops grow back on tended farms while the season allows it.
  if (game.season !== 'Winter') {
    for (const b of game.world.buildings) {
      if (b.type === 'farm' && b.built && b.crop < 1) b.crop = Math.min(1, b.crop + dt / 8);
    }
  }
  if (game.time < 1) return;
  game.time -= 1;
  endDay(game);
}

// Dusk: everyone eats, the trader may call, the market sells, and the colony
// reckons its mood. A new day dawns.
function endDay(game) {
  game.day += 1;
  game.season = seasonOf(game.day);
  game.fedToday = 0;
  game.hungryToday = 0;
  // Supper: each colonist walks to the stockpile and eats one food. Carriers
  // finish their delivery first, so no load is ever dropped on the way.
  for (const c of game.colonists) {
    if (c.state === 'carry') continue;
    c.state = 'eat';
    c.job = 'idle';
    c.work = null;
  }
  // The market sells surplus for gold.
  if (countBuilt(game.world, 'market') > 0) {
    if (game.resources.food > 40) {
      game.resources.food -= 5;
      game.resources.gold += 3;
      game.log(`Day ${game.day}: the market sold 5 food for 3 gold.`);
    } else if (game.resources.wood > 60) {
      game.resources.wood -= 5;
      game.resources.gold += 3;
      game.log(`Day ${game.day}: the market sold 5 wood for 3 gold.`);
    }
  }
  // The trader calls every third dawn.
  if (game.day % TRADER.everyDays === 0) {
    if (game.resources.food < 30 && game.resources.gold >= TRADER.buyPrice) {
      game.resources.gold -= TRADER.buyPrice;
      game.resources.food += TRADER.buyFood;
      game.log(`Day ${game.day}: a trader sold ${TRADER.buyFood} food for ${TRADER.buyPrice} gold.`);
    } else if (game.resources.wood > 30) {
      game.resources.wood -= TRADER.sellWood;
      game.resources.gold += TRADER.sellPrice;
      game.log(`Day ${game.day}: a trader bought ${TRADER.sellWood} wood for ${TRADER.sellPrice} gold.`);
    }
  }
  // A newcomer arrives when there is a free bed and food to share.
  if (game.day % NEEDS.newColonistEveryDays === 0) {
    const beds = countBuilt(game.world, 'house') * 2 + 1;
    if (game.colonists.length < beds && game.colonists.length < NEEDS.maxPopulation && game.resources.food >= NEEDS.foodForNewcomer) {
      const name = game.nextName();
      const c = createColonist(game.colonists.length, name, 40, 40, game.rng);
      game.colonists.push(c);
      game.log(`Day ${game.day}: ${name} joined the colony.`);
    }
  }
  // Winter warning, the day before it bites.
  if (seasonOf(game.day + 1) === 'Winter' && game.season !== 'Winter') {
    game.log(`Day ${game.day}: winter comes tomorrow — farms will sleep. Stockpile food!`);
  }
  if (game.season === 'Winter' && seasonOf(game.day - 1) !== 'Winter') {
    game.log(`Day ${game.day}: winter is here. Farms are dormant.`);
  }
  // Mood: houses and wells lift it, hunger drags it down.
  let mood = NEEDS.happinessBase
    + countBuilt(game.world, 'house') * NEEDS.happinessPerHouse
    + countBuilt(game.world, 'well') * NEEDS.happinessPerWell;
  if (game.resources.food <= 0) mood += NEEDS.happinessHunger;
  game.happiness = Math.max(0, Math.min(100, mood));
  if (game.happiness < NEEDS.leaveBelow && game.colonists.length > 1) {
    const leaver = game.colonists[game.colonists.length - 1];
    game.colonists.pop();
    game.log(`Day ${game.day}: ${leaver.name} left — the colony feels miserable.`);
  }
  // Food storage grows with every granary.
  game.foodCap = START.foodCap + countBuilt(game.world, 'granary') * 50;
  if (game.resources.food > game.foodCap) game.resources.food = game.foodCap;
  updateScore(game);
}

// The score the game-over screen reports: days, people and stockpile.
export function updateScore(game) {
  const r = game.resources;
  game.score = game.day * 10
    + game.colonists.length * 15
    + r.wood + r.food + r.stone + r.tools * 3 + r.gold * 2;
}

// Can the colony afford this building's cost?
export function canAfford(resources, key) {
  const def = BUILDINGS[key];
  if (!def) return false;
  return Object.entries(def.cost).every(([res, amount]) => (resources[res] ?? 0) >= amount);
}

// The cost as a short string for the build menu ("10 wood · 4 stone").
export function costText(key) {
  const def = BUILDINGS[key];
  return Object.entries(def.cost).map(([res, amount]) => `${amount} ${res}`).join(' · ');
}
