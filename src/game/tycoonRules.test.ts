import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceToNextDay,
  buyShopItem,
  canCookRecipe,
  collectProducerStation,
  createInitialGameState,
  detectContextAction,
  getActiveOrderTickets,
  getStarRating,
  performPlotAction,
  pickupDirtyPlates,
  serveCustomerAtTable,
  startCookingDish,
  stepCustomersAndOrders,
  stepSoilPlots,
  stepTycoonSimulation,
  washCarriedPlates,
} from './tycoonRules';
import { getRecipeById } from './tycoonData';

test('farming loop: till -> plant -> water -> fertilize -> grow -> harvest', () => {
  const state = createInitialGameState();
  const plot = state.plots.find((p) => p.state === 'unplowed')!;
  assert.ok(plot);

  const tillRes = performPlotAction(state, plot.id, 'till');
  assert.equal(tillRes.ok, true);
  assert.equal(plot.state, 'dry');

  const prevSeeds = state.inventory.seed_strawberry;
  const plantRes = performPlotAction(state, plot.id, 'plant', 'strawberry');
  assert.equal(plantRes.ok, true);
  assert.equal(plot.crop, 'strawberry');
  assert.equal(state.inventory.seed_strawberry, prevSeeds - 1);

  const waterRes = performPlotAction(state, plot.id, 'water');
  assert.equal(waterRes.ok, true);
  assert.equal(plot.state, 'watered');

  const fertRes = performPlotAction(state, plot.id, 'fertilize');
  assert.equal(fertRes.ok, true);
  assert.equal(plot.state, 'fertilized');
  assert.equal(plot.fertilized, true);

  // Advance enough seconds to reach full maturity
  stepSoilPlots(state.plots, 20, false);
  assert.equal(plot.growthProgress, 1);

  const prevStrawberries = state.inventory.strawberry;
  const harvRes = performPlotAction(state, plot.id, 'harvest');
  assert.equal(harvRes.ok, true);
  // Base yield 2 + 1 fertilized bonus = 3
  assert.equal(state.inventory.strawberry, prevStrawberries + 3);
  assert.equal(plot.crop, null);
});

test('rain automatically waters dry tilled soil plots', () => {
  const state = createInitialGameState();
  const dryPlot = state.plots.find((p) => p.state === 'dry')!;
  assert.ok(dryPlot);
  stepSoilPlots(state.plots, 1, true);
  assert.equal(dryPlot.state, 'watered');
});

test('cooking, serving with Lucky Cat bonus, dirty plates & sink washing loop', () => {
  const state = createInitialGameState();
  state.upgrades.push('pet_lucky_cat');

  const recipe = getRecipeById('strawberry_cake');
  assert.equal(canCookRecipe(state.inventory, recipe), true);

  const cookStart = startCookingDish(state, 'strawberry_cake');
  assert.equal(cookStart.ok, true);
  assert.ok(state.cookingJob);

  // Step until cooking finishes
  for (let i = 0; i < 40; i++) {
    stepTycoonSimulation(state, 0.1, () => 0.5);
  }
  assert.equal(state.cookingJob, null);
  assert.equal(state.player.carryingDish, 'strawberry_cake');

  // Spawn a waiting customer ordering strawberry_cake at table_1
  const table = state.tables[0];
  table.status = 'occupied';
  table.customerId = 'c_test';
  state.customers.push({
    id: 'c_test',
    kind: 'girl',
    name: 'Bé Na',
    tableId: table.id,
    x: table.seatX,
    y: table.seatY,
    state: 'waiting',
    orderDishId: 'strawberry_cake',
    patience: 40,
    maxPatience: 54,
    stateTimer: 0,
    animTime: 0,
  });

  const tickets = getActiveOrderTickets(state);
  const myTicket = tickets.find((t) => t.customerId === 'c_test');
  assert.ok(myTicket);
  assert.equal(myTicket.dishId, 'strawberry_cake');
  assert.equal(myTicket.mood, 'green');

  const serveRes = serveCustomerAtTable(state, table.id);
  assert.equal(serveRes.ok, true);
  assert.equal(state.player.carryingDish, null);

  const coinsBefore = state.coins;
  // Advance eating timer -> customer pays (32 * 1.25 = 40) and leaves dirty plates
  stepCustomersAndOrders(state, 2.5, () => 0.5);
  assert.equal(state.coins, coinsBefore + 40);
  assert.equal(table.status, 'dirty');

  const pickRes = pickupDirtyPlates(state, table.id);
  assert.equal(pickRes.ok, true);
  assert.equal(table.status, 'empty');
  assert.equal(state.player.carryingDirtyPlates, 1);

  const washRes = washCarriedPlates(state);
  assert.equal(washRes.ok, true);
  assert.equal(state.player.carryingDirtyPlates, 0);
});

test('shop purchases unlock recipes and pets and enforce coin check', () => {
  const state = createInitialGameState();
  state.coins = 50;

  const buyPizza = buyShopItem(state, { kind: 'recipe', recipeId: 'pizza' });
  assert.equal(buyPizza.ok, true);
  assert.equal(state.coins, 10);
  assert.ok(state.unlockedRecipes.includes('pizza'));

  const buyExpensivePet = buyShopItem(state, { kind: 'upgrade', upgradeId: 'pet_lucky_cat' });
  assert.equal(buyExpensivePet.ok, false);
  assert.equal(state.coins, 10);
});

test('producers, context action detection, and day rollover work cleanly', () => {
  const state = createInitialGameState();
  const coop = state.producers.find((p) => p.id === 'coop')!;
  const eggsBefore = state.inventory.egg;
  const colRes = collectProducerStation(state, coop.id);
  assert.equal(colRes.ok, true);
  assert.equal(state.inventory.egg, eggsBefore + coop.outputAmount);
  assert.equal(coop.ready, false);

  // Move player to stove -> context action should be cook
  state.player.x = 745;
  state.player.y = 325;
  const ctx = detectContextAction(state);
  assert.equal(ctx?.kind, 'cook');
  assert.equal(ctx?.icon, 'cook');

  state.dayCoinsEarned = 120;
  state.dayEnded = true;
  advanceToNextDay(state);
  assert.equal(state.day, 2);
  assert.equal(state.dayEnded, false);
  assert.equal(state.dayCoinsEarned, 0);
  assert.equal(coop.ready, true);
  assert.ok(getStarRating(state.starPoints) >= 1 && getStarRating(state.starPoints) <= 5);
});
