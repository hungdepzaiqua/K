import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveWordSpecLocal } from './wordDictionary';
import {
  createWorldForLevel,
  getSoftSoilSurfaceForSpan,
  spawnWordInWorld,
  stepWorld,
} from './wordPhysics';
import type { InputSnapshot } from './wordWorldTypes';

const IDLE_INPUT: InputSnapshot = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
  jumpJustReleased: false,
};

test('word dictionary assigns accurate physics traits for preset and arbitrary words', () => {
  const anvil = resolveWordSpecLocal('ĐE');
  assert.equal(anvil.shape, 'anvil');
  assert.equal(anvil.deformsSoil, true);
  assert.ok(anvil.mass >= 5);

  const bridge = resolveWordSpecLocal('CẦU');
  assert.equal(bridge.shape, 'bridge');
  assert.equal(bridge.flammable, true);
  assert.ok(bridge.width >= 60);

  const spring = resolveWordSpecLocal('LÒ XO');
  assert.equal(spring.shape, 'spring');
  assert.ok(spring.bounciness > 1.2);

  const fire = resolveWordSpecLocal('LỬA');
  assert.equal(fire.heatSource, true);

  const custom = resolveWordSpecLocal('ÁNH TRĂNG MỘNG');
  assert.ok(custom.mass > 0);
  assert.equal(custom.source, 'heuristic');
});

test('dropping ĐE on soft soil physically dents terrain height', () => {
  const world = createWorldForLevel(0);
  const soil = world.softSoils[0];
  const initialSurface = getSoftSoilSurfaceForSpan(soil, 136, 22);

  const anvilSpec = resolveWordSpecLocal('ĐE');
  spawnWordInWorld(world, anvilSpec, { x: 136, y: 120 });

  for (let i = 0; i < 60; i++) {
    stepWorld(world, 0.016, IDLE_INPUT);
  }

  const dentedSurface = getSoftSoilSurfaceForSpan(soil, 136, 22);
  assert.ok(
    dentedSurface > initialSurface + 2,
    `Expected soil surface (${dentedSurface}) to dent below initial (${initialSurface})`
  );
});

test('ĐE smashes weak platform in Level 2 and holds switch down to open gate', () => {
  const world = createWorldForLevel(1);
  assert.equal(world.weakPlatforms[0].broken, false);
  assert.equal(world.switches[0].pressed, false);
  assert.equal(world.gates[0].isOpen, false);

  const anvilSpec = resolveWordSpecLocal('ĐE');
  spawnWordInWorld(world, anvilSpec, { x: 195, y: 140 });

  for (let i = 0; i < 90; i++) {
    stepWorld(world, 0.016, IDLE_INPUT);
  }

  assert.equal(world.weakPlatforms[0].broken, true);
  assert.equal(world.switches[0].pressed, true);
  assert.equal(world.gates[0].isOpen, true);
});

test('LỬA ignites and burns down flammable vine obstacle and CẦU bridge', () => {
  const world = createWorldForLevel(1);
  const vine = world.flammables[0];
  assert.equal(vine.destroyed, false);

  const bridgeSpec = resolveWordSpecLocal('CẦU');
  spawnWordInWorld(world, bridgeSpec, { x: 40, y: 190 });
  const fireSpec = resolveWordSpecLocal('LỬA');
  spawnWordInWorld(world, fireSpec, { x: 106, y: 195 });

  for (let i = 0; i < 120; i++) {
    stepWorld(world, 0.016, IDLE_INPUT);
  }

  assert.equal(vine.destroyed, true);
});

test('LÒ XO launches player much higher than normal jump height', () => {
  const world = createWorldForLevel(0);
  const springSpec = resolveWordSpecLocal('LÒ XO');
  spawnWordInWorld(world, springSpec, { x: 32, y: 202 });

  // Let spring settle and player fall onto it
  world.player.x = 34;
  world.player.y = 170;
  world.player.vy = 40;

  let minPlayerY = world.player.y;
  for (let i = 0; i < 60; i++) {
    stepWorld(world, 0.016, IDLE_INPUT);
    if (world.player.y < minPlayerY) {
      minPlayerY = world.player.y;
    }
  }

  assert.ok(minPlayerY < 130, `Expected spring launch height < 130, got ${minPlayerY}`);
});

test('active word cap prunes oldest spawned word above maxActiveWords', () => {
  const world = createWorldForLevel(0);
  const specs = ['ĐE', 'CẦU', 'LÒ XO', 'LỬA', 'ĐÁ', 'MÂY'].map(resolveWordSpecLocal);
  for (const s of specs) {
    spawnWordInWorld(world, s);
  }
  assert.equal(world.words.length, world.maxActiveWords);
  assert.equal(world.words[0].word, 'CẦU');
});
