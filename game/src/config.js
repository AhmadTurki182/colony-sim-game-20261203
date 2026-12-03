// Havenbrook: configuration — one place for every number the game balances on.
// Tiles are 40px; the map is 32 x 16 tiles (1280 x 640), drawn on one canvas.
export const TILE = 40;
export const COLS = 32;
export const ROWS = 16;

// A full day lasts 24 seconds at 1x speed; each season lasts 4 days.
export const DAY_LENGTH = 24;
export const SEASON_DAYS = 4;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_ICONS = ['🌱', '☀️', '🍂', '❄️'];

// Every building: what it costs, how long it takes to raise, and what it does.
// Costs are paid from the stockpile when the player places the plot.
export const BUILDINGS = {
  house: {
    key: 'house', name: 'House', icon: '🏠', color: '#b5651d',
    cost: { wood: 10 }, time: 12,
    desc: '+2 beds — newcomers arrive',
  },
  farm: {
    key: 'farm', name: 'Farm', icon: '🌾', color: '#d8a419',
    cost: { wood: 8 }, time: 10,
    desc: 'Grows food; farmer harvests +3',
  },
  lumber: {
    key: 'lumber', name: 'Lumber Camp', icon: '🪓', color: '#7a4a21',
    cost: { wood: 6 }, time: 8,
    desc: 'Woodcutters fell trees faster',
  },
  mine: {
    key: 'mine', name: 'Mine', icon: '⛏️', color: '#6b7280',
    cost: { wood: 8, stone: 4 }, time: 14,
    desc: 'Miners dig stone out of the rock',
  },
  well: {
    key: 'well', name: 'Well', icon: '💧', color: '#3b82f6',
    cost: { stone: 6 }, time: 8,
    desc: '+10 happiness for every colonist',
  },
  workshop: {
    key: 'workshop', name: 'Workshop', icon: '🔧', color: '#8b5cf6',
    cost: { wood: 10, stone: 6 }, time: 14,
    desc: '2 wood + 1 stone → 1 tool',
  },
  market: {
    key: 'market', name: 'Market', icon: '🛖', color: '#db2777',
    cost: { wood: 12, gold: 5 }, time: 12,
    desc: 'Sells surplus food and wood',
  },
  granary: {
    key: 'granary', name: 'Granary', icon: '🏚️', color: '#a16207',
    cost: { wood: 8 }, time: 10,
    desc: '+50 food storage, for winter',
  },
};
export const BUILD_ORDER = ['house', 'farm', 'lumber', 'mine', 'well', 'workshop', 'market', 'granary'];

// Jobs colonists can hold. The foreman assigns idle colonists by priority:
// raise what is under construction first, then feed the colony, then gather.
export const JOBS = {
  builder: { name: 'Builder', icon: '🔨' },
  farmer: { name: 'Farmer', icon: '🌾' },
  woodcutter: { name: 'Woodcutter', icon: '🪓' },
  miner: { name: 'Miner', icon: '⛏️' },
  smith: { name: 'Smith', icon: '🔧' },
  idle: { name: 'Idle', icon: '💤' },
};
export const JOB_PRIORITY = ['builder', 'farmer', 'woodcutter', 'miner', 'smith'];

export const NAMES = [
  'Mira', 'Bram', 'Sari', 'Dika', 'Lestari', 'Agus', 'Rina', 'Budi',
  'Dewi', 'Joko', 'Putri', 'Eko', 'Wulan', 'Raka', 'Nina', 'Tono',
];

// What the colony starts with: a stockpile, one house, five colonists.
export const START = {
  wood: 30, food: 20, stone: 10, tools: 0, gold: 5,
  foodCap: 50, population: 5,
};

// Work timings (seconds) and yields. A tool in hand makes every job 1.5x faster.
export const WORK = {
  chopTime: 3.0, chopYield: 2,
  harvestTime: 4.0, harvestYield: 3,
  mineTime: 5.0, mineYield: 2,
  smithTime: 6.0,
  walkSpeed: 70,
  toolBoost: 1.5,
  lumberBoost: 1.5, // a lumber camp speeds the woodcutters near it
};

// Needs and mood. A colonist eats 1 food at dusk; hunger drags happiness down,
// and a miserable colony loses people.
export const NEEDS = {
  foodPerColonistPerDay: 1,
  happinessBase: 50,
  happinessPerHouse: 5,
  happinessPerWell: 10,
  happinessHunger: -12,
  leaveBelow: 20,
  newColonistEveryDays: 2,
  foodForNewcomer: 15,
  maxPopulation: 12,
};

// The trader's standing offer, visited every third dawn.
export const TRADER = { everyDays: 3, buyFood: 10, buyPrice: 6, sellWood: 10, sellPrice: 8 };
