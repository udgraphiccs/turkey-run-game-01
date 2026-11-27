// Gobble Dash — the world: game state, the step function, collisions,
// scoring and the stage ladder from farmyard to kitchen to freedom.
// Screens: 'title' | 'play' | 'paused' | 'escaped' | 'caught'.
import {
  BASE_SPEED,
  CORN_SCORE,
  DASH_COOLDOWN,
  DASH_SPEED,
  DASH_TIME,
  ESCAPE_BONUS,
  FARMER_DASH_GAIN,
  FARMER_HIT_GAIN,
  FARMER_MAX_GAP,
  FARMER_MUD_GAIN,
  FARMER_RECOVER_PER_SEC,
  FARMER_START_GAP,
  GOAL_METRES,
  GOLD_CORN_SCORE,
  INVULN_SECONDS,
  MAX_SPEED,
  PX_PER_METRE,
  SCORE_PER_METRE,
  SPEED_PER_METRE,
  SPEED_PER_STAGE,
  STAGES,
  STAGE_BONUS,
  START_LIVES,
} from './config.js';
import { drawFarmer, makeFarmer, resetFarmer, stepFarmer } from './farmer.js';
import {
  clearsByJump,
  drawCorn,
  drawHazard,
  isSolid,
  slideClearance,
  spawnCorn,
  spawnHazard,
  spawnKnife,
  stepKnife,
} from './hazards.js';
import { makeRng, range } from './random.js';
import { makeTurkey, resetTurkey, stepTurkey, turkeyBox } from './turkey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_CAUGHT = 'caught';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_CORN = 4;
export const EVENT_STAGE = 8;

export function makeWorld(seed = 1) {
  const world = {
    seed,
    rng: makeRng(seed),
    screen: SCREEN_TITLE,
    time: 0,
    scrollPx: 0,
    distance: 0,
    score: 0,
    best: 0,
    lives: START_LIVES,
    stageIndex: 0,
    stageBanner: 0,
    speed: BASE_SPEED,
    dashTimer: 0,
    invulnTimer: 0,
    sinceHit: 99,
    turkey: makeTurkey(),
    farmer: makeFarmer(),
    hazards: [],
    corns: [],
    nextSpawnX: 700,
    knifeCount: 0,
    mudSlowTimer: 0,
    cornCollected: 0,
    hitsTaken: 0,
    onEvent: null,
  };
  return world;
}

export function resetWorld(world, seed = 1) {
  const keepBest = world.best;
  const fresh = makeWorld(seed);
  Object.assign(world, fresh);
  world.best = keepBest;
  resetTurkey(world.turkey);
  resetFarmer(world.farmer);
}

export function stageOf(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

export function currentStage(world) {
  return STAGES[world.stageIndex];
}

function currentSpeed(world) {
  let speed = BASE_SPEED + world.stageIndex * SPEED_PER_STAGE + world.distance * SPEED_PER_METRE;
  if (world.dashTimer > 0) speed = Math.max(speed, DASH_SPEED);
  if (world.mudSlowTimer > 0) speed *= 0.55;
  return Math.min(speed, MAX_SPEED);
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * The collision box of a hazard. A slide hazard (branch, heat lamp) only
 * occupies its upper part: `clearance` px of open air hang below it, so a
 * sliding turkey — 34 px tall — ducks straight under, while a standing
 * turkey — 64 px tall — clips it.
 */
function slideBox(hazard) {
  if (clearsByJump(hazard)) return { x: hazard.x, y: hazard.y, w: hazard.w, h: hazard.h };
  const clearance = slideClearance(hazard);
  return { x: hazard.x, y: hazard.y, w: hazard.w, h: hazard.h - clearance };
}

function spawnAhead(world) {
  const stage = currentStage(world);
  while (world.nextSpawnX < world.scrollPx + 1100) {
    const gap = range(world.rng, stage.spawnMin, stage.spawnMax);
    const x = world.nextSpawnX + gap;
    world.nextSpawnX = x + 90;
    const hazard = spawnHazard(world.rng, x, stage, world.speed);
    world.hazards.push(hazard);
    // Corn often trails a hazard, rewarding the jump that clears it.
    if (world.rng() < 0.55) {
      world.corns.push(spawnCorn(world.rng, x + 40 + world.rng() * 90));
    } else if (world.rng() < 0.4) {
      world.corns.push(spawnCorn(world.rng, x - 140));
    }
    // Knives rain more often in later stages. A knife never lands
    // close to another hazard: the turkey must always have room to
    // land from one jump before jumping the next thing.
    world.knifeCount += 1;
    if (stage.knifeEvery !== 9999 && world.knifeCount % stage.knifeEvery === 0) {
      const knife = spawnKnife(world.rng, world.scrollPx + 220, world.speed);
      const crowded = world.hazards.some(
        (h) => h.active && Math.abs(h.x - knife.targetX) < 260,
      );
      if (!crowded) world.hazards.push(knife);
    }
  }
}

function pruneBehind(world) {
  const cut = world.scrollPx - 260;
  world.hazards = world.hazards.filter((h) => h.x + h.w > cut);
  world.corns = world.corns.filter((c) => c.x + c.w > cut && c.active);
}

function hitTurkey(world) {
  world.lives -= 1;
  world.hitsTaken += 1;
  world.invulnTimer = INVULN_SECONDS;
  world.sinceHit = 0;
  world.farmer.gap = Math.max(0, world.farmer.gap - FARMER_HIT_GAIN);
  if (world.lives <= 0 || world.farmer.gap <= 0) {
    endRun(world, SCREEN_CAUGHT);
    return EVENT_OVER | EVENT_HIT;
  }
  return EVENT_HIT;
}

function endRun(world, screen) {
  world.screen = screen;
  if (screen === SCREEN_ESCAPED) world.score += ESCAPE_BONUS;
  if (world.score > world.best) world.best = world.score;
}

/**
 * Step the world one frame. `act` is { jump, slideHeld, dash }.
 * Returns a bitmask of events (EVENT_*). On title / end screens the
 * world idles; the caller switches screens.
 */
export function stepWorld(world, dt, act) {
  if (world.screen !== SCREEN_PLAY) {
    world.time += dt;
    stepFarmer(world.farmer, dt, 0);
    return 0;
  }
  world.time += dt;
  let events = 0;

  // Timers.
  if (world.invulnTimer > 0) world.invulnTimer -= dt;
  if (world.stageBanner > 0) world.stageBanner -= dt;
  if (world.mudSlowTimer > 0) world.mudSlowTimer -= dt;
  world.sinceHit += dt;
  if (world.turkey.dashCooldown > 0) world.turkey.dashCooldown -= dt;

  // Dash: a burst that also pulls the turkey away from the farmer.
  if (act.dash && world.turkey.dashCooldown <= 0 && world.turkey.onGround) {
    world.dashTimer = DASH_TIME;
    world.turkey.dashCooldown = DASH_COOLDOWN;
    world.farmer.gap = Math.min(FARMER_MAX_GAP, world.farmer.gap + FARMER_DASH_GAIN);
    if (world.onEvent) world.onEvent('dash');
  }
  if (world.dashTimer > 0) world.dashTimer -= dt;

  world.speed = currentSpeed(world);
  const prevScroll = world.scrollPx;
  world.scrollPx += world.speed * dt;
  world.distance = world.scrollPx / PX_PER_METRE;
  world.score += ((world.scrollPx - prevScroll) / PX_PER_METRE) * SCORE_PER_METRE;

  // The farmer slowly falls behind while the turkey runs clean.
  if (world.sinceHit > 5) {
    world.farmer.gap = Math.min(FARMER_MAX_GAP, world.farmer.gap + FARMER_RECOVER_PER_SEC * dt);
  }

  // Stage ladder.
  const stageIndex = stageOf(world.distance);
  if (stageIndex !== world.stageIndex) {
    world.stageIndex = stageIndex;
    world.stageBanner = 2.2;
    world.score += STAGE_BONUS;
    events |= EVENT_STAGE;
    if (world.onEvent) world.onEvent('stage');
  }

  spawnAhead(world);
  pruneBehind(world);

  // Falling knives.
  for (const hazard of world.hazards) {
    if (hazard.kind === 'knife' && hazard.falling) {
      const landed = stepKnife(hazard, dt);
      if (landed === 'landed' && world.onEvent) world.onEvent('clang');
    }
  }

  // The turkey.
  stepTurkey(world.turkey, dt, act, world.speed);
  if (world.turkey.justLanded && world.onEvent) world.onEvent('land');

  const tBox = turkeyBox(world.turkey);

  // Hazards: collisions, passing, mud. Hazard positions are world
  // coordinates; the turkey's box is screen coordinates, so hazards
  // are shifted by the scroll before the overlap test.
  for (const hazard of world.hazards) {
    if (!hazard.active) continue;
    if (hazard.kind === 'mud') {
      const mudBox = { x: hazard.x - world.scrollPx, y: hazard.y, w: hazard.w, h: hazard.h };
      if (boxesOverlap(tBox, mudBox) && world.mudSlowTimer <= 0) {
        world.mudSlowTimer = 0.6;
        world.farmer.gap = Math.max(0, world.farmer.gap - FARMER_MUD_GAIN);
      }
      continue;
    }
    if (hazard.falling) {
      // A falling knife only hurts if it lands on the turkey.
      continue;
    }
    const hBox = slideBox(hazard);
    hBox.x -= world.scrollPx;
    if (!hazard.passed && hazard.x + hazard.w < world.scrollPx + world.turkey.x) {
      hazard.passed = true;
    }
    if (world.invulnTimer > 0) continue;
    if (!boxesOverlap(tBox, hBox)) continue;
    events |= hitTurkey(world);
    if (world.screen !== SCREEN_PLAY) return events;
    break;
  }

  // Corn pickups (corn positions are world coordinates too).
  for (const corn of world.corns) {
    if (!corn.active) continue;
    const cBox = { x: corn.x - world.scrollPx, y: corn.y, w: corn.w, h: corn.h };
    if (boxesOverlap(tBox, cBox)) {
      corn.active = false;
      world.cornCollected += 1;
      world.score += corn.kind === 'goldcorn' ? GOLD_CORN_SCORE : CORN_SCORE;
      events |= EVENT_CORN;
      if (world.onEvent) world.onEvent(corn.kind === 'goldcorn' ? 'goldcorn' : 'corn');
    }
  }

  stepFarmer(world.farmer, dt, world.speed);

  // Caught by the farmer, or free at last.
  if (world.farmer.gap <= 0) {
    endRun(world, SCREEN_CAUGHT);
    return events | EVENT_OVER;
  }
  if (world.distance >= GOAL_METRES) {
    endRun(world, SCREEN_ESCAPED);
    return events | EVENT_OVER;
  }
  return events;
}

/** Start a fresh run from the title screen. */
export function startRun(world, seed) {
  resetWorld(world, seed === undefined ? Math.floor(Math.random() * 100000) : seed);
  world.screen = SCREEN_PLAY;
  world.stageBanner = 2.2;
}

export { drawFarmer, drawCorn, drawHazard };
