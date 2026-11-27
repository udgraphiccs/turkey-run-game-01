// Gobble Dash — screenshot scenes. Each scene plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (jump the hazards ahead, slide under the low ones,
// dash when the farmer closes in), so every frame is what a real game
// looks like and the same seed always gives the same frame.
//
// Scenes: 'start' (title), 'farm' (a run in the farmyard), 'kitchen'
// (a run past the oven), 'escaped' (the win screen). Any other name is
// the title.
import { PLAYER_X } from './config.js';
import {
  SCREEN_ESCAPED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  resetWorld,
  startRun,
  stepWorld,
} from './world.js';

const SAMPLE = 1 / 60;
const START_SECONDS = 4;
const FARM_SECONDS = 14;
const KITCHEN_SECONDS = 46;
const ESCAPE_LIMIT_SECONDS = 400;

/**
 * How far ahead, in px, the autopilot reacts to a hazard: far enough to
 * jump cleanly, close enough to look human.
 */
const LOOKAHEAD = 200;

/** Decide this frame's action from the world ahead of the turkey. */
function autopilot(world) {
  const act = { jump: false, slideHeld: false, dash: false };
  const turkey = world.turkey;
  const frontX = PLAYER_X + turkey.w;
  let nearest = null;
  let nearestGap = Infinity;
  for (const hazard of world.hazards) {
    if (!hazard.active || hazard.falling) continue;
    // Hazard positions are world coordinates; the turkey sits at a
    // fixed screen x, so compare in screen coordinates.
    const gap = hazard.x - world.scrollPx - frontX;
    if (gap < -40 || gap > LOOKAHEAD) continue;
    if (gap < nearestGap) {
      nearestGap = gap;
      nearest = hazard;
    }
  }
  if (nearest) {
    const kind = nearest.kind;
    if (kind === 'branch' || kind === 'lamp') {
      if (nearestGap < 110) act.slideHeld = true;
    } else if (kind === 'mud') {
      // Run straight through the mud; jumping it is wasted effort.
    } else if (turkey.onGround && nearestGap < 100) {
      // Jump late enough that the turkey is still high when the
      // obstacle's far edge passes, early enough to clear its front.
      act.jump = true;
    }
  }
  // A falling knife is ignored until it sticks: the jump above then
  // clears it like any other hazard. Jumping while it falls would land
  // the turkey on the blade.
  // Dash when the farmer is breathing down the turkey's neck.
  if (world.farmer.gap < 80 && turkey.dashCooldown <= 0) act.dash = true;
  return act;
}

/**
 * Stage `world` into the named scene and return the screen to draw and
 * the best score to show. The world is stepped with the autopilot, so
 * the frame is a genuine moment of play.
 */
export function stageShot(name, world) {
  if (name === 'farm' || name === 'kitchen' || name === 'escaped') {
    startRun(world, 7);
    const limit = name === 'farm' ? FARM_SECONDS : name === 'kitchen' ? KITCHEN_SECONDS : ESCAPE_LIMIT_SECONDS;
    for (let t = 0; t < limit; t += SAMPLE) {
      stepWorld(world, SAMPLE, autopilot(world));
      if (world.screen !== SCREEN_PLAY) break;
    }
    if (name === 'escaped' && world.screen !== SCREEN_ESCAPED) {
      // The pilot got caught on the way: show the run in play instead of
      // faking a win — a screenshot must be a real render of the game.
      return { screen: SCREEN_PLAY, best: world.score };
    }
    return { screen: world.screen, best: world.score };
  }
  // Title scene: idle on the title screen for a few seconds.
  resetWorld(world, 7);
  world.screen = SCREEN_TITLE;
  for (let t = 0; t < START_SECONDS; t += SAMPLE) {
    stepWorld(world, SAMPLE, { jump: false, slideHeld: false, dash: false });
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
