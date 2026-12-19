import type { CropKind, CustomerKind, Direction, DishSpriteId } from './assets/assetLoader';
import {
  CROP_DEFS,
  FERTILIZER_COST,
  INGREDIENT_META,
  RECIPES,
  UPGRADE_DEFS,
  getRecipeById,
  type IngredientId,
  type InventoryKey,
  type RecipeDef,
  type SeedId,
  type UpgradeId,
} from './tycoonData';

export const WORLD_W = 1040;
export const WORLD_H = 1280;
export const DAY_START_MINUTES = 6 * 60 + 30; // 06:30
export const DAY_END_MINUTES = 21 * 60; // 21:00

export type SkyPhase = 'morning' | 'sunset' | 'dusk' | 'night';
export type WeatherKind = 'sunny' | 'rain';
export type SoilPlotState = 'unplowed' | 'dry' | 'watered' | 'fertilized';
export type ProducerKind = 'chicken' | 'cow' | 'apple' | 'lemon' | 'beehive';
export type TableStyle = 'round' | 'booth' | 'umbrella';

export interface SoilPlot {
  id: string;
  x: number;
  y: number;
  state: SoilPlotState;
  crop: CropKind | null;
  growthProgress: number; // 0 .. 1
  fertilized: boolean;
}

export interface ProducerStation {
  id: string;
  kind: ProducerKind;
  name: string;
  outputId: IngredientId;
  outputAmount: number;
  x: number;
  y: number;
  cooldown: number;
  interval: number;
  ready: boolean;
}

export interface DiningTable {
  id: string;
  style: TableStyle;
  x: number;
  y: number;
  seatX: number;
  seatY: number;
  status: 'empty' | 'occupied' | 'dirty';
  customerId: string | null;
}

export interface CustomerActor {
  id: string;
  kind: CustomerKind;
  name: string;
  tableId: string;
  x: number;
  y: number;
  state: 'entering' | 'waiting' | 'eating' | 'happy_leaving' | 'angry_leaving';
  orderDishId: DishSpriteId;
  patience: number;
  maxPatience: number;
  stateTimer: number;
  animTime: number;
}

export interface OrderTicket {
  customerId: string;
  customerKind: CustomerKind;
  customerName: string;
  tableId: string;
  dishId: DishSpriteId;
  dishName: string;
  patienceRatio: number; // 0..1
  mood: 'green' | 'yellow' | 'red';
}

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlayerState {
  x: number;
  y: number;
  dir: Direction;
  moving: boolean;
  sprinting: boolean;
  animTime: number;
  stepDist: number;
  carryingDish: DishSpriteId | null;
  carryingDirtyPlates: number;
  actionAnim: {
    kind: 'water' | 'till' | 'cook' | 'harvest';
    timer: number;
    duration: number;
  } | null;
}

export interface CookingJob {
  recipeId: DishSpriteId;
  elapsed: number;
  duration: number;
}

export interface GameEvent {
  type: 'sfx' | 'fx' | 'toast';
  id: string;
  x?: number;
  y?: number;
  text?: string;
}

export type ContextActionKind =
  | 'till'
  | 'plant'
  | 'water'
  | 'harvest'
  | 'collect_producer'
  | 'cook'
  | 'serve'
  | 'pickup_plate'
  | 'wash'
  | 'compost'
  | 'deliver_crate'
  | 'pet';

export interface ContextAction {
  kind: ContextActionKind;
  icon: 'till' | 'water' | 'harvest' | 'cook' | 'serve' | 'wash';
  label: string;
  targetId?: string;
  x: number;
  y: number;
}

export interface TycoonGameState {
  day: number;
  timeMinutes: number;
  weather: WeatherKind;
  weatherTimer: number;
  coins: number;
  dayCoinsEarned: number;
  dayHappyCustomers: number;
  dayMissedCustomers: number;
  starPoints: number; // 0..500 -> maps to 1.0..5.0 stars
  inventory: Record<InventoryKey, number>;
  unlockedRecipes: DishSpriteId[];
  upgrades: UpgradeId[];
  selectedSeed: CropKind;
  player: PlayerState;
  plots: SoilPlot[];
  producers: ProducerStation[];
  tables: DiningTable[];
  customers: CustomerActor[];
  cookingJob: CookingJob | null;
  nextCustomerSpawnTimer: number;
  dayEnded: boolean;
  catSleeping: boolean;
  corgiPos: { x: number; y: number; dirX: number };
}

export const STATIONS = {
  flowerArch: { x: 145, y: 315 },
  stove: { x: 745, y: 295 },
  prepCounter: { x: 875, y: 310 },
  cashRegister: { x: 618, y: 392 },
  sink: { x: 890, y: 455 },
  compostBin: { x: 935, y: 540 },
  well: { x: 690, y: 1080 },
  deliveryCrate: { x: 860, y: 1080 },
  catCushion: { x: 645, y: 550 },
};

export const WORLD_COLLIDERS: WorldRect[] = [
  // Bistro north wall & roof edge
  { x: 380, y: 165, w: 615, h: 95 },
  // Kitchen stove & prep counter
  { x: 688, y: 252, w: 235, h: 65 },
  // Cash register
  { x: 582, y: 356, w: 72, h: 48 },
  // Sink & compost
  { x: 855, y: 418, w: 112, h: 68 },
  // Dining tables
  { x: 468, y: 310, w: 82, h: 60 },
  { x: 468, y: 466, w: 96, h: 66 },
  { x: 292, y: 466, w: 82, h: 60 },
  { x: 278, y: 282, w: 84, h: 62 },
  // Chicken coop & cow barn
  { x: 640, y: 710, w: 120, h: 92 },
  { x: 805, y: 830, w: 145, h: 110 },
  // Orchard trees & well
  { x: 140, y: 1035, w: 85, h: 80 },
  { x: 325, y: 1035, w: 85, h: 80 },
  { x: 505, y: 1045, w: 72, h: 66 },
  { x: 645, y: 1035, w: 78, h: 72 },
];

const CUSTOMER_NAMES: Record<CustomerKind, string> = {
  girl: 'Bé Na',
  hiker: 'Anh Minh',
  boy: 'Bé Bi',
  grandma: 'Bà Tư',
};

export function createInitialInventory(): Record<InventoryKey, number> {
  return {
    strawberry: 4,
    carrot: 4,
    tomato: 4,
    wheat: 5,
    egg: 3,
    milk: 3,
    apple: 2,
    lemon: 2,
    honey: 2,
    seed_strawberry: 3,
    seed_carrot: 3,
    seed_tomato: 3,
    seed_wheat: 3,
    fertilizer: 2,
  };
}

export function createInitialPlots(): SoilPlot[] {
  const plots: SoilPlot[] = [];
  const startX = 155;
  const startY = 755;
  const colGap = 112;
  const rowGap = 104;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      let state: SoilPlotState = 'unplowed';
      let crop: CropKind | null = null;
      let growthProgress = 0;
      if (idx === 0) {
        state = 'watered';
        crop = 'strawberry';
        growthProgress = 0.85;
      } else if (idx === 1) {
        state = 'watered';
        crop = 'carrot';
        growthProgress = 0.72;
      } else if (idx === 2 || idx === 3) {
        state = 'dry';
      }
      plots.push({
        id: `plot_${idx}`,
        x: startX + c * colGap,
        y: startY + r * rowGap,
        state,
        crop,
        growthProgress,
        fertilized: false,
      });
    }
  }
  return plots;
}

export function createInitialProducers(): ProducerStation[] {
  return [
    {
      id: 'coop',
      kind: 'chicken',
      name: 'Chuồng gà',
      outputId: 'egg',
      outputAmount: 2,
      x: 700,
      y: 785,
      cooldown: 0,
      interval: 24,
      ready: true,
    },
    {
      id: 'barn',
      kind: 'cow',
      name: 'Chuồng bò',
      outputId: 'milk',
      outputAmount: 2,
      x: 840,
      y: 940,
      cooldown: 0,
      interval: 28,
      ready: true,
    },
    {
      id: 'apple_tree',
      kind: 'apple',
      name: 'Cây táo',
      outputId: 'apple',
      outputAmount: 2,
      x: 185,
      y: 1090,
      cooldown: 0,
      interval: 26,
      ready: true,
    },
    {
      id: 'lemon_tree',
      kind: 'lemon',
      name: 'Cây chanh',
      outputId: 'lemon',
      outputAmount: 2,
      x: 365,
      y: 1090,
      cooldown: 0,
      interval: 25,
      ready: true,
    },
    {
      id: 'beehive',
      kind: 'beehive',
      name: 'Tổ ong mật',
      outputId: 'honey',
      outputAmount: 2,
      x: 540,
      y: 1090,
      cooldown: 0,
      interval: 30,
      ready: true,
    },
  ];
}

export function createInitialTables(): DiningTable[] {
  return [
    {
      id: 'table_1',
      style: 'round',
      x: 510,
      y: 340,
      seatX: 545,
      seatY: 345,
      status: 'empty',
      customerId: null,
    },
    {
      id: 'table_2',
      style: 'booth',
      x: 515,
      y: 498,
      seatX: 552,
      seatY: 492,
      status: 'empty',
      customerId: null,
    },
    {
      id: 'table_3',
      style: 'round',
      x: 332,
      y: 495,
      seatX: 366,
      seatY: 500,
      status: 'empty',
      customerId: null,
    },
    {
      id: 'table_4',
      style: 'umbrella',
      x: 320,
      y: 312,
      seatX: 356,
      seatY: 318,
      status: 'empty',
      customerId: null,
    },
  ];
}

export function createInitialGameState(): TycoonGameState {
  return {
    day: 1,
    timeMinutes: DAY_START_MINUTES + 60, // 07:30 sáng ấm áp
    weather: 'sunny',
    weatherTimer: 45,
    coins: 65,
    dayCoinsEarned: 0,
    dayHappyCustomers: 0,
    dayMissedCustomers: 0,
    starPoints: 250, // Khởi đầu 3.0 sao (thang 1.0..5.0 tương ứng 0..500)
    inventory: createInitialInventory(),
    unlockedRecipes: RECIPES.filter((r) => r.unlockedByDefault).map((r) => r.id),
    upgrades: [],
    selectedSeed: 'strawberry',
    player: {
      x: 470,
      y: 635,
      dir: 'up',
      moving: false,
      sprinting: false,
      animTime: 0,
      stepDist: 0,
      carryingDish: null,
      carryingDirtyPlates: 0,
      actionAnim: null,
    },
    plots: createInitialPlots(),
    producers: createInitialProducers(),
    tables: createInitialTables(),
    customers: [],
    cookingJob: null,
    nextCustomerSpawnTimer: 2.2,
    dayEnded: false,
    catSleeping: false,
    corgiPos: { x: 265, y: 585, dirX: 1 },
  };
}

export function getStarRating(starPoints: number): number {
  const clamped = Math.max(0, Math.min(500, starPoints));
  return Math.round((1 + (clamped / 500) * 4) * 10) / 10;
}

export function evaluateSkyAndLighting(
  timeMinutes: number,
  weather: WeatherKind
): { phase: SkyPhase; darkness: number; lightsOn: boolean; label: string } {
  if (timeMinutes < 16 * 60) {
    return {
      phase: 'morning',
      darkness: weather === 'rain' ? 0.14 : 0,
      lightsOn: false,
      label: 'Ban ngày',
    };
  }
  if (timeMinutes < 18 * 60) {
    const t = (timeMinutes - 16 * 60) / 120;
    return {
      phase: 'sunset',
      darkness: 0.08 + t * 0.16 + (weather === 'rain' ? 0.06 : 0),
      lightsOn: t > 0.65,
      label: 'Hoàng hôn',
    };
  }
  if (timeMinutes < 19 * 60 + 20) {
    const t = (timeMinutes - 18 * 60) / 80;
    return {
      phase: 'dusk',
      darkness: 0.24 + t * 0.22,
      lightsOn: true,
      label: 'Chạng vạng',
    };
  }
  return {
    phase: 'night',
    darkness: 0.46,
    lightsOn: true,
    label: 'Ban đêm',
  };
}

export function canCookRecipe(
  inventory: Record<InventoryKey, number>,
  recipe: RecipeDef
): boolean {
  for (const [ing, qty] of Object.entries(recipe.ingredients)) {
    const need = qty ?? 0;
    if ((inventory[ing as IngredientId] ?? 0) < need) return false;
  }
  return true;
}

export function consumeIngredientsForRecipe(
  inventory: Record<InventoryKey, number>,
  recipe: RecipeDef
): Record<InventoryKey, number> {
  const next = { ...inventory };
  for (const [ing, qty] of Object.entries(recipe.ingredients)) {
    const need = qty ?? 0;
    next[ing as IngredientId] = Math.max(0, (next[ing as IngredientId] ?? 0) - need);
  }
  return next;
}

export function getCropStage(plot: SoilPlot): number {
  if (!plot.crop) return 0;
  if (plot.growthProgress >= 1) return 3;
  if (plot.growthProgress >= 0.62) return 2;
  if (plot.growthProgress >= 0.28) return 1;
  return 0;
}

export function isPlotRipe(plot: SoilPlot): boolean {
  return Boolean(plot.crop) && plot.growthProgress >= 1;
}

export function stepSoilPlots(plots: SoilPlot[], dt: number, isRaining: boolean): void {
  for (const plot of plots) {
    if (isRaining && plot.state === 'dry') {
      plot.state = 'watered';
    }
    if (plot.crop && plot.growthProgress < 1) {
      const wateredOrRain = plot.state === 'watered' || plot.state === 'fertilized' || isRaining;
      if (wateredOrRain) {
        const def = CROP_DEFS[plot.crop];
        const speedMult = plot.fertilized ? 1.65 : 1.0;
        plot.growthProgress = Math.min(1, plot.growthProgress + (dt * speedMult) / def.growSeconds);
      }
    }
  }
}

export function stepProducers(producers: ProducerStation[], dt: number): void {
  for (const p of producers) {
    if (p.ready) continue;
    p.cooldown += dt;
    if (p.cooldown >= p.interval) {
      p.cooldown = 0;
      p.ready = true;
    }
  }
}

export function stepPlayerMovement(
  player: PlayerState,
  input: {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    sprint: boolean;
    joyX: number;
    joyY: number;
  },
  dt: number
): { footstepTriggered: boolean } {
  let vx = input.joyX;
  let vy = input.joyY;
  if (input.left) vx -= 1;
  if (input.right) vx += 1;
  if (input.up) vy -= 1;
  if (input.down) vy += 1;

  const mag = Math.hypot(vx, vy);
  if (mag < 0.08 || player.actionAnim) {
    player.moving = false;
    player.sprinting = false;
    player.animTime += dt;
    return { footstepTriggered: false };
  }

  const clampedMag = Math.min(1, mag);
  const nx = vx / mag;
  const ny = vy / mag;

  const isSprint = input.sprint || clampedMag >= 0.88;
  player.sprinting = isSprint;
  player.moving = true;
  player.animTime += dt;

  if (Math.abs(nx) > Math.abs(ny)) {
    player.dir = nx < 0 ? 'left' : 'right';
  } else {
    player.dir = ny < 0 ? 'up' : 'down';
  }

  const speed = isSprint ? 245 : 165;
  const dx = nx * clampedMag * speed * dt;
  const dy = ny * clampedMag * speed * dt;

  const collides = (px: number, py: number): boolean => {
    if (px < 48 || px > WORLD_W - 48 || py < 225 || py > WORLD_H - 48) return true;
    const hw = 16;
    const hh = 12;
    for (const r of WORLD_COLLIDERS) {
      if (px + hw > r.x && px - hw < r.x + r.w && py + hh > r.y && py - hh < r.y + r.h) {
        return true;
      }
    }
    return false;
  };

  if (!collides(player.x + dx, player.y)) player.x += dx;
  if (!collides(player.x, player.y + dy)) player.y += dy;

  player.stepDist += Math.hypot(dx, dy);
  let footstepTriggered = false;
  if (player.stepDist >= 46) {
    player.stepDist = 0;
    footstepTriggered = true;
  }
  return { footstepTriggered };
}

export function getActiveOrderTickets(state: TycoonGameState): OrderTicket[] {
  const tickets: OrderTicket[] = [];
  for (const c of state.customers) {
    if (c.state !== 'waiting' && c.state !== 'entering') continue;
    const recipe = getRecipeById(c.orderDishId);
    const ratio = Math.max(0, Math.min(1, c.patience / Math.max(1, c.maxPatience)));
    const mood: OrderTicket['mood'] =
      ratio > 0.55 ? 'green' : ratio > 0.25 ? 'yellow' : 'red';
    tickets.push({
      customerId: c.id,
      customerKind: c.kind,
      customerName: c.name,
      tableId: c.tableId,
      dishId: c.orderDishId,
      dishName: recipe.name,
      patienceRatio: ratio,
      mood,
    });
    if (tickets.length >= 3) break;
  }
  return tickets;
}

export function calculateServeCoins(
  recipe: RecipeDef,
  upgrades: UpgradeId[]
): number {
  let coins = recipe.sellPrice;
  if (upgrades.includes('pet_lucky_cat')) {
    coins = Math.round(coins * 1.25);
  }
  if (
    upgrades.includes('upgrade_juice_cart') &&
    (recipe.category === 'dessert' || recipe.id === 'strawberry_juice' || recipe.id === 'iced_coffee' || recipe.id === 'lemonade')
  ) {
    coins += 12;
  }
  return coins;
}

export function stepCustomersAndOrders(
  state: TycoonGameState,
  dt: number,
  rng: () => number = Math.random
): GameEvent[] {
  const events: GameEvent[] = [];

  // Spawn new customer if < 3 waiting/active customers and an empty table exists
  const activeCount = state.customers.filter(
    (c) => c.state === 'entering' || c.state === 'waiting' || c.state === 'eating'
  ).length;
  if (!state.dayEnded && state.timeMinutes < DAY_END_MINUTES - 45 && activeCount < 3) {
    state.nextCustomerSpawnTimer -= dt;
    if (state.nextCustomerSpawnTimer <= 0) {
      const emptyTables = state.tables.filter((t) => t.status === 'empty');
      if (emptyTables.length > 0) {
        const table = emptyTables[Math.floor(rng() * emptyTables.length)];
        const kinds: CustomerKind[] = ['girl', 'hiker', 'boy', 'grandma'];
        const kind = kinds[Math.floor(rng() * kinds.length)];
        const pool = state.unlockedRecipes.length > 0 ? state.unlockedRecipes : (['strawberry_cake'] as DishSpriteId[]);
        const dishId = pool[Math.floor(rng() * pool.length)];
        const patienceBonus =
          (state.upgrades.includes('pet_cat') ? 1.1 : 1) *
          (state.upgrades.includes('pet_corgi') ? 1.15 : 1);
        const maxPatience = 54 * patienceBonus;
        const id = `cust_${Date.now()}_${Math.floor(rng() * 10000)}`;

        table.status = 'occupied';
        table.customerId = id;
        state.customers.push({
          id,
          kind,
          name: CUSTOMER_NAMES[kind],
          tableId: table.id,
          x: STATIONS.flowerArch.x,
          y: STATIONS.flowerArch.y + 18,
          state: 'entering',
          orderDishId: dishId,
          patience: maxPatience,
          maxPatience,
          stateTimer: 0,
          animTime: 0,
        });
        state.nextCustomerSpawnTimer = 6.5 + rng() * 4.5;
      } else {
        state.nextCustomerSpawnTimer = 3.0;
      }
    }
  }

  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    c.animTime += dt;
    const table = state.tables.find((t) => t.id === c.tableId);

    if (c.state === 'entering') {
      if (!table) {
        state.customers.splice(i, 1);
        continue;
      }
      const dx = table.seatX - c.x;
      const dy = table.seatY - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 6) {
        c.x = table.seatX;
        c.y = table.seatY;
        c.state = 'waiting';
      } else {
        const spd = 115;
        c.x += (dx / dist) * spd * dt;
        c.y += (dy / dist) * spd * dt;
      }
    } else if (c.state === 'waiting') {
      c.patience -= dt;
      if (c.patience <= 0) {
        c.patience = 0;
        c.state = 'angry_leaving';
        c.stateTimer = 1.4;
        state.dayMissedCustomers += 1;
        state.starPoints = Math.max(0, state.starPoints - 12);
        if (table) {
          table.status = 'empty';
          table.customerId = null;
        }
        events.push({
          type: 'toast',
          id: 'angry_customer',
          text: `${c.name} đã chờ quá lâu và bỏ về!`,
        });
      }
    } else if (c.state === 'eating') {
      c.stateTimer -= dt;
      if (c.stateTimer <= 0) {
        const recipe = getRecipeById(c.orderDishId);
        const earned = calculateServeCoins(recipe, state.upgrades);
        const starBonus = state.upgrades.includes('upgrade_string_lights') ? 2 : 0;
        state.coins += earned;
        state.dayCoinsEarned += earned;
        state.dayHappyCustomers += 1;
        state.starPoints = Math.min(500, state.starPoints + recipe.starPoints + starBonus);
        c.state = 'happy_leaving';
        c.stateTimer = 1.8;
        if (table) {
          table.status = 'dirty';
          table.customerId = null;
        }
        events.push({ type: 'sfx', id: 'coin_pickup' });
        events.push({ type: 'fx', id: 'coin', x: c.x, y: c.y - 36 });
        events.push({ type: 'fx', id: 'heart', x: c.x - 16, y: c.y - 44 });
        events.push({
          type: 'toast',
          id: 'paid',
          text: `+${earned} xu từ ${c.name}! Hãy dọn đĩa bẩn.`,
        });
      }
    } else if (c.state === 'happy_leaving' || c.state === 'angry_leaving') {
      c.stateTimer -= dt;
      const dx = STATIONS.flowerArch.x - c.x;
      const dy = STATIONS.flowerArch.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        c.x += (dx / dist) * 115 * dt;
        c.y += (dy / dist) * 115 * dt;
      }
      if (dist <= 10 || c.stateTimer <= -2.5) {
        state.customers.splice(i, 1);
      }
    }
  }

  return events;
}

export function stepTycoonSimulation(
  state: TycoonGameState,
  dt: number,
  rng: () => number = Math.random
): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.dayEnded) return events;

  // Player action animation countdown
  if (state.player.actionAnim) {
    state.player.actionAnim.timer += dt;
    if (state.player.actionAnim.timer >= state.player.actionAnim.duration) {
      state.player.actionAnim = null;
    }
  }

  // Cooking job progress
  if (state.cookingJob) {
    state.cookingJob.elapsed += dt;
    if (state.cookingJob.elapsed >= state.cookingJob.duration) {
      const finishedId = state.cookingJob.recipeId;
      state.cookingJob = null;
      state.player.carryingDish = finishedId;
      events.push({ type: 'sfx', id: 'serve_bell' });
      events.push({ type: 'fx', id: 'sparkle', x: STATIONS.stove.x, y: STATIONS.stove.y - 24 });
      events.push({
        type: 'toast',
        id: 'cooked',
        text: `Nấu xong ${getRecipeById(finishedId).name}! Mang ra bàn cho khách.`,
      });
    }
  }

  // Day/Night clock (~150s per in-game day from 06:30 to 21:00)
  state.timeMinutes += dt * 5.8;
  if (state.timeMinutes >= DAY_END_MINUTES) {
    state.timeMinutes = DAY_END_MINUTES;
    state.dayEnded = true;
    events.push({ type: 'sfx', id: 'quest_chime' });
    return events;
  }

  // Weather timer (occasional gentle rain)
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    if (state.weather === 'sunny') {
      state.weather = rng() < 0.35 ? 'rain' : 'sunny';
      state.weatherTimer = state.weather === 'rain' ? 22 : 35;
      if (state.weather === 'rain') {
        events.push({
          type: 'toast',
          id: 'rain_start',
          text: 'Mưa phùn nhẹ! Cây trồng ngoài vườn tự động được tưới nước.',
        });
      }
    } else {
      state.weather = 'sunny';
      state.weatherTimer = 42;
    }
  }

  // Gentle cat nap & corgi patrol
  state.catSleeping = state.timeMinutes >= 18 * 60 || Math.floor(state.timeMinutes / 90) % 2 === 1;
  if (state.upgrades.includes('pet_corgi')) {
    state.corgiPos.x += state.corgiPos.dirX * 36 * dt;
    if (state.corgiPos.x > 400) {
      state.corgiPos.x = 400;
      state.corgiPos.dirX = -1;
    } else if (state.corgiPos.x < 190) {
      state.corgiPos.x = 190;
      state.corgiPos.dirX = 1;
    }
  }

  stepSoilPlots(state.plots, dt, state.weather === 'rain');
  stepProducers(state.producers, dt);
  events.push(...stepCustomersAndOrders(state, dt, rng));

  return events;
}

export function detectContextAction(state: TycoonGameState): ContextAction | null {
  const p = state.player;

  // 1. Carrying dirty plates -> sink
  if (p.carryingDirtyPlates > 0) {
    if (Math.hypot(p.x - STATIONS.sink.x, p.y - STATIONS.sink.y) <= 105) {
      return {
        kind: 'wash',
        icon: 'wash',
        label: 'Rửa chén',
        x: STATIONS.sink.x,
        y: STATIONS.sink.y,
      };
    }
  }

  // 2. Carrying dish -> matching waiting customer table (or any waiting customer table)
  if (p.carryingDish) {
    let bestMatch: { table: DiningTable; dist: number; exact: boolean } | null = null;
    for (const t of state.tables) {
      if (t.status !== 'occupied' || !t.customerId) continue;
      const cust = state.customers.find((c) => c.id === t.customerId && c.state === 'waiting');
      if (!cust) continue;
      const d = Math.hypot(p.x - t.x, p.y - t.y);
      const exact = cust.orderDishId === p.carryingDish;
      if (d <= 105 && (!bestMatch || (exact && !bestMatch.exact) || (exact === bestMatch.exact && d < bestMatch.dist))) {
        bestMatch = { table: t, dist: d, exact };
      }
    }
    if (bestMatch) {
      return {
        kind: 'serve',
        icon: 'serve',
        label: bestMatch.exact ? 'Phục vụ' : 'Đưa món',
        targetId: bestMatch.table.id,
        x: bestMatch.table.x,
        y: bestMatch.table.y,
      };
    }
  }

  // 3. Dirty table -> pickup dirty plates
  for (const t of state.tables) {
    if (t.status === 'dirty' && Math.hypot(p.x - t.x, p.y - t.y) <= 95) {
      return {
        kind: 'pickup_plate',
        icon: 'wash',
        label: 'Dọn đĩa',
        targetId: t.id,
        x: t.x,
        y: t.y,
      };
    }
  }

  // 4. Stove or Prep Counter -> Cook
  if (
    Math.hypot(p.x - STATIONS.stove.x, p.y - STATIONS.stove.y) <= 105 ||
    Math.hypot(p.x - STATIONS.prepCounter.x, p.y - STATIONS.prepCounter.y) <= 105
  ) {
    return {
      kind: 'cook',
      icon: 'cook',
      label: 'Nấu ăn',
      x: STATIONS.stove.x,
      y: STATIONS.stove.y,
    };
  }

  // 5. Nearest Farm Soil Plot
  let nearestPlot: { plot: SoilPlot; dist: number } | null = null;
  for (const plot of state.plots) {
    const d = Math.hypot(p.x - plot.x, p.y - plot.y);
    if (d <= 78 && (!nearestPlot || d < nearestPlot.dist)) {
      nearestPlot = { plot, dist: d };
    }
  }
  if (nearestPlot) {
    const plot = nearestPlot.plot;
    if (isPlotRipe(plot)) {
      return { kind: 'harvest', icon: 'harvest', label: 'Thu hoạch', targetId: plot.id, x: plot.x, y: plot.y };
    }
    if (plot.state === 'unplowed') {
      return { kind: 'till', icon: 'till', label: 'Xới đất', targetId: plot.id, x: plot.x, y: plot.y };
    }
    if (!plot.crop) {
      return { kind: 'plant', icon: 'till', label: 'Gieo hạt', targetId: plot.id, x: plot.x, y: plot.y };
    }
    if (plot.state === 'dry') {
      return { kind: 'water', icon: 'water', label: 'Tưới nước', targetId: plot.id, x: plot.x, y: plot.y };
    }
    if (!plot.fertilized && state.inventory.fertilizer > 0) {
      return { kind: 'water', icon: 'water', label: 'Bón phân', targetId: plot.id, x: plot.x, y: plot.y };
    }
  }

  // 6. Livestock & Orchard Producers
  for (const prod of state.producers) {
    if (prod.ready && Math.hypot(p.x - prod.x, p.y - prod.y) <= 95) {
      return {
        kind: 'collect_producer',
        icon: 'harvest',
        label: 'Thu hoạch',
        targetId: prod.id,
        x: prod.x,
        y: prod.y,
      };
    }
  }

  // 7. Delivery Crate (sell surplus raw ingredients)
  if (Math.hypot(p.x - STATIONS.deliveryCrate.x, p.y - STATIONS.deliveryCrate.y) <= 95) {
    return {
      kind: 'deliver_crate',
      icon: 'serve',
      label: 'Giao hàng',
      x: STATIONS.deliveryCrate.x,
      y: STATIONS.deliveryCrate.y,
    };
  }

  // 8. Compost bin
  if (Math.hypot(p.x - STATIONS.compostBin.x, p.y - STATIONS.compostBin.y) <= 90) {
    return {
      kind: 'compost',
      icon: 'till',
      label: 'Ủ phân',
      x: STATIONS.compostBin.x,
      y: STATIONS.compostBin.y,
    };
  }

  // 9. Petting Cat if unlocked
  if (
    state.upgrades.includes('pet_cat') &&
    Math.hypot(p.x - STATIONS.catCushion.x, p.y - STATIONS.catCushion.y) <= 85
  ) {
    return {
      kind: 'pet',
      icon: 'serve',
      label: 'Vuốt ve',
      x: STATIONS.catCushion.x,
      y: STATIONS.catCushion.y,
    };
  }

  return null;
}

export function performPlotAction(
  state: TycoonGameState,
  plotId: string,
  action: 'till' | 'plant' | 'water' | 'fertilize' | 'harvest',
  seedCrop?: CropKind
): { ok: boolean; events: GameEvent[] } {
  const plot = state.plots.find((pl) => pl.id === plotId);
  if (!plot) return { ok: false, events: [] };
  const events: GameEvent[] = [];

  if (action === 'till' && plot.state === 'unplowed') {
    plot.state = 'dry';
    state.player.actionAnim = { kind: 'till', timer: 0, duration: 0.42 };
    events.push({ type: 'sfx', id: 'till_soil' });
    events.push({ type: 'toast', id: 'till', text: 'Đã xới đất! Chọn hạt để gieo trồng.' });
    return { ok: true, events };
  }

  if (action === 'plant' && plot.state !== 'unplowed' && !plot.crop) {
    const crop = seedCrop ?? state.selectedSeed;
    const seedKey = CROP_DEFS[crop].seedId;
    if ((state.inventory[seedKey] ?? 0) <= 0) {
      events.push({
        type: 'toast',
        id: 'no_seed',
        text: `Hết ${CROP_DEFS[crop].seedName}! Mua thêm trong Cửa hàng.`,
      });
      return { ok: false, events };
    }
    state.inventory[seedKey] -= 1;
    plot.crop = crop;
    plot.growthProgress = 0;
    state.player.actionAnim = { kind: 'till', timer: 0, duration: 0.35 };
    events.push({ type: 'sfx', id: 'till_soil' });
    events.push({ type: 'toast', id: 'plant', text: `Đã gieo ${CROP_DEFS[crop].name}!` });
    return { ok: true, events };
  }

  if (action === 'water' && plot.state === 'dry') {
    plot.state = state.weather === 'rain' || plot.fertilized ? 'fertilized' : 'watered';
    if (!plot.fertilized) plot.state = 'watered';
    state.player.actionAnim = { kind: 'water', timer: 0, duration: 0.48 };
    events.push({ type: 'sfx', id: 'water_crops' });
    events.push({ type: 'fx', id: 'water', x: plot.x, y: plot.y });
    return { ok: true, events };
  }

  if (action === 'fertilize' && plot.crop && !plot.fertilized && state.inventory.fertilizer > 0) {
    state.inventory.fertilizer -= 1;
    plot.fertilized = true;
    plot.state = 'fertilized';
    state.player.actionAnim = { kind: 'water', timer: 0, duration: 0.38 };
    events.push({ type: 'sfx', id: 'water_crops' });
    events.push({ type: 'fx', id: 'sparkle', x: plot.x, y: plot.y });
    events.push({ type: 'toast', id: 'fert', text: 'Đã bón phân! Cây lớn nhanh & thêm sản lượng.' });
    return { ok: true, events };
  }

  if (action === 'harvest' && isPlotRipe(plot) && plot.crop) {
    const def = CROP_DEFS[plot.crop];
    const amount = def.baseYield + (plot.fertilized ? 1 : 0);
    state.inventory[plot.crop] = (state.inventory[plot.crop] ?? 0) + amount;
    plot.crop = null;
    plot.growthProgress = 0;
    plot.fertilized = false;
    plot.state = state.weather === 'rain' ? 'watered' : 'dry';
    state.player.actionAnim = { kind: 'harvest', timer: 0, duration: 0.45 };
    events.push({ type: 'sfx', id: 'harvest_pop' });
    events.push({ type: 'fx', id: 'sparkle', x: plot.x, y: plot.y });
    events.push({
      type: 'toast',
      id: 'harvest',
      text: `Thu hoạch +${amount} ${def.name}!`,
    });
    return { ok: true, events };
  }

  return { ok: false, events };
}

export function collectProducerStation(
  state: TycoonGameState,
  producerId: string
): { ok: boolean; events: GameEvent[] } {
  const prod = state.producers.find((p) => p.id === producerId);
  if (!prod || !prod.ready) return { ok: false, events: [] };

  prod.ready = false;
  prod.cooldown = 0;
  state.inventory[prod.outputId] = (state.inventory[prod.outputId] ?? 0) + prod.outputAmount;
  state.player.actionAnim = { kind: 'harvest', timer: 0, duration: 0.42 };

  const events: GameEvent[] = [];
  if (prod.kind === 'chicken') {
    events.push({ type: 'sfx', id: 'chicken_cluck' });
  } else if (prod.kind === 'cow') {
    events.push({ type: 'sfx', id: 'cow_moo' });
  } else {
    events.push({ type: 'sfx', id: 'harvest_pop' });
  }
  events.push({ type: 'fx', id: 'sparkle', x: prod.x, y: prod.y - 16 });
  events.push({
    type: 'toast',
    id: 'prod',
    text: `Thu được +${prod.outputAmount} ${INGREDIENT_META[prod.outputId].name}!`,
  });
  return { ok: true, events };
}

export function startCookingDish(
  state: TycoonGameState,
  dishId: DishSpriteId
): { ok: boolean; events: GameEvent[] } {
  if (state.cookingJob || state.player.carryingDish) {
    return {
      ok: false,
      events: [{ type: 'toast', id: 'busy', text: 'Hãy phục vụ món đang cầm trước khi nấu món mới!' }],
    };
  }
  const recipe = getRecipeById(dishId);
  if (!state.unlockedRecipes.includes(dishId)) {
    return {
      ok: false,
      events: [{ type: 'toast', id: 'locked', text: 'Hãy mở khóa công thức này trong Cửa hàng!' }],
    };
  }
  if (!canCookRecipe(state.inventory, recipe)) {
    return {
      ok: false,
      events: [{ type: 'toast', id: 'missing', text: `Thiếu nguyên liệu nấu ${recipe.name}!` }],
    };
  }
  state.inventory = consumeIngredientsForRecipe(state.inventory, recipe);
  state.cookingJob = {
    recipeId: dishId,
    elapsed: 0,
    duration: recipe.cookSeconds,
  };
  state.player.actionAnim = { kind: 'cook', timer: 0, duration: 0.65 };
  return {
    ok: true,
    events: [
      { type: 'sfx', id: 'cooking_sizzle' },
      { type: 'fx', id: 'fire', x: STATIONS.stove.x, y: STATIONS.stove.y - 20 },
    ],
  };
}

export function serveCustomerAtTable(
  state: TycoonGameState,
  tableId: string
): { ok: boolean; events: GameEvent[] } {
  if (!state.player.carryingDish) return { ok: false, events: [] };
  const table = state.tables.find((t) => t.id === tableId);
  if (!table || table.status !== 'occupied' || !table.customerId) {
    return { ok: false, events: [] };
  }
  const cust = state.customers.find((c) => c.id === table.customerId && c.state === 'waiting');
  if (!cust) return { ok: false, events: [] };

  const dishId = state.player.carryingDish;
  if (cust.orderDishId !== dishId) {
    return {
      ok: false,
      events: [
        {
          type: 'toast',
          id: 'wrong_table',
          text: `${cust.name} gọi ${getRecipeById(cust.orderDishId).name}, không phải món này!`,
        },
      ],
    };
  }

  state.player.carryingDish = null;
  cust.state = 'eating';
  cust.stateTimer = 2.2;
  return {
    ok: true,
    events: [
      { type: 'sfx', id: 'serve_bell' },
      { type: 'fx', id: 'heart', x: cust.x, y: cust.y - 36 },
      { type: 'toast', id: 'served', text: `Đã phục vụ ${cust.name}!` },
    ],
  };
}

export function pickupDirtyPlates(
  state: TycoonGameState,
  tableId: string
): { ok: boolean; events: GameEvent[] } {
  const table = state.tables.find((t) => t.id === tableId);
  if (!table || table.status !== 'dirty') return { ok: false, events: [] };
  table.status = 'empty';
  state.player.carryingDirtyPlates += 1;
  return {
    ok: true,
    events: [
      { type: 'sfx', id: 'ui_click' },
      { type: 'toast', id: 'plates', text: 'Đã gom đĩa bẩn! Mang tới bồn rửa chén.' },
    ],
  };
}

export function washCarriedPlates(state: TycoonGameState): { ok: boolean; events: GameEvent[] } {
  if (state.player.carryingDirtyPlates <= 0) return { ok: false, events: [] };
  const count = state.player.carryingDirtyPlates;
  state.player.carryingDirtyPlates = 0;
  state.starPoints = Math.min(500, state.starPoints + count * 2);
  return {
    ok: true,
    events: [
      { type: 'sfx', id: 'wash_dishes' },
      { type: 'fx', id: 'water', x: STATIONS.sink.x, y: STATIONS.sink.y - 20 },
      { type: 'toast', id: 'washed', text: `Đã rửa sạch ${count} chồng đĩa! (+${count * 2} điểm sao)` },
    ],
  };
}

export function buyShopItem(
  state: TycoonGameState,
  item:
    | { kind: 'seed'; crop: CropKind; qty: number }
    | { kind: 'fertilizer'; qty: number }
    | { kind: 'recipe'; recipeId: DishSpriteId }
    | { kind: 'upgrade'; upgradeId: UpgradeId }
): { ok: boolean; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (item.kind === 'seed') {
    const def = CROP_DEFS[item.crop];
    const total = def.seedCost * item.qty;
    if (state.coins < total) {
      return { ok: false, events: [{ type: 'toast', id: 'no_coin', text: 'Chưa đủ xu!' }] };
    }
    state.coins -= total;
    state.inventory[def.seedId] = (state.inventory[def.seedId] ?? 0) + item.qty;
    events.push({ type: 'sfx', id: 'coin_pickup' });
    events.push({ type: 'toast', id: 'buy_seed', text: `Đã mua +${item.qty} ${def.seedName}` });
    return { ok: true, events };
  }

  if (item.kind === 'fertilizer') {
    const total = FERTILIZER_COST * item.qty;
    if (state.coins < total) {
      return { ok: false, events: [{ type: 'toast', id: 'no_coin', text: 'Chưa đủ xu!' }] };
    }
    state.coins -= total;
    state.inventory.fertilizer = (state.inventory.fertilizer ?? 0) + item.qty;
    events.push({ type: 'sfx', id: 'coin_pickup' });
    events.push({ type: 'toast', id: 'buy_fert', text: `Đã mua +${item.qty} Bao phân bón` });
    return { ok: true, events };
  }

  if (item.kind === 'recipe') {
    const recipe = getRecipeById(item.recipeId);
    if (state.unlockedRecipes.includes(recipe.id)) {
      return { ok: false, events: [] };
    }
    if (state.coins < recipe.unlockCost) {
      return { ok: false, events: [{ type: 'toast', id: 'no_coin', text: 'Chưa đủ xu mở khóa món!' }] };
    }
    state.coins -= recipe.unlockCost;
    state.unlockedRecipes.push(recipe.id);
    events.push({ type: 'sfx', id: 'quest_chime' });
    events.push({ type: 'toast', id: 'unlock_recipe', text: `Đã mở khóa món ${recipe.name}!` });
    return { ok: true, events };
  }

  if (item.kind === 'upgrade') {
    const upg = UPGRADE_DEFS.find((u) => u.id === item.upgradeId);
    if (!upg || state.upgrades.includes(upg.id)) return { ok: false, events: [] };
    if (state.coins < upg.cost) {
      return { ok: false, events: [{ type: 'toast', id: 'no_coin', text: 'Chưa đủ xu nâng cấp!' }] };
    }
    state.coins -= upg.cost;
    state.upgrades.push(upg.id);
    events.push({ type: 'sfx', id: 'quest_chime' });
    events.push({ type: 'toast', id: 'buy_upg', text: `Đã sở hữu ${upg.name}!` });
    return { ok: true, events };
  }

  return { ok: false, events };
}

export function deliverSurplusCrop(state: TycoonGameState): { ok: boolean; events: GameEvent[] } {
  const sellable: IngredientId[] = ['strawberry', 'carrot', 'tomato', 'wheat', 'egg', 'milk', 'apple', 'lemon', 'honey'];
  for (const id of sellable) {
    if ((state.inventory[id] ?? 0) > 2) {
      state.inventory[id] -= 1;
      const val = INGREDIENT_META[id].sellValue;
      state.coins += val;
      state.dayCoinsEarned += val;
      return {
        ok: true,
        events: [
          { type: 'sfx', id: 'coin_pickup' },
          { type: 'fx', id: 'coin', x: STATIONS.deliveryCrate.x, y: STATIONS.deliveryCrate.y - 24 },
          { type: 'toast', id: 'deliver', text: `Giao 1 ${INGREDIENT_META[id].name} (+${val} xu)` },
        ],
      };
    }
  }
  return {
    ok: false,
    events: [{ type: 'toast', id: 'keep_stock', text: 'Cần dư trên 2 nông sản mới có thể giao bán!' }],
  };
}

export function advanceToNextDay(state: TycoonGameState): void {
  state.day += 1;
  state.timeMinutes = DAY_START_MINUTES;
  state.dayEnded = false;
  state.dayCoinsEarned = 0;
  state.dayHappyCustomers = 0;
  state.dayMissedCustomers = 0;
  state.customers = [];
  state.cookingJob = null;
  state.player.carryingDish = null;
  state.player.carryingDirtyPlates = 0;
  for (const t of state.tables) {
    t.status = 'empty';
    t.customerId = null;
  }
  for (const prod of state.producers) {
    prod.ready = true;
    prod.cooldown = 0;
  }
  state.nextCustomerSpawnTimer = 2.0;
}

export function formatClock(timeMinutes: number): string {
  const m = Math.floor(timeMinutes);
  const hh = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
