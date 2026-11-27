// Gobble Dash — hazards and pickups: what the turkey dodges and what it
// grabs. Each hazard knows its size, how it is cleared (jump / slide /
// slow), and how to draw itself. Knives fall from the sky with a
// telegraphed shadow, then stick in the ground as spikes to jump.
import { CORN_HIGH_Y, CORN_LOW_Y, GROUND_Y, HAZARDS } from './config.js';
import { pick, range } from './random.js';

// A falling knife takes 0.9 s to land; it is spawned that far ahead.
const KNIFE_FALL_SECONDS = 0.9;

/**
 * Spawn the next hazard ahead of the camera. `worldX` is the world
 * position to place it at; `stage` is the current stage table; `rng`
 * is the seeded generator. Returns the hazard object, or null.
 */
export function spawnHazard(rng, worldX, stage, speed) {
  const kind = pick(rng, stage.hazards);
  const def = HAZARDS[kind];
  const hazard = {
    kind,
    x: worldX,
    y: GROUND_Y - def.h,
    w: def.w,
    h: def.h,
    active: true,
    passed: false,
    // Falling knives only.
    falling: false,
    fallT: 0,
    targetX: 0,
  };
  return hazard;
}

/** Spawn a falling knife aimed to land just ahead of the turkey. */
export function spawnKnife(rng, turkeyWorldX, speed) {
  const fallDistance = speed * KNIFE_FALL_SECONDS;
  // It lands ~140 px ahead of the turkey: the shadow telegraphs the
  // spot for the whole fall, so the player has time to jump it.
  return {
    kind: 'knife',
    x: turkeyWorldX + fallDistance + 140,
    y: -90,
    w: HAZARDS.knife.w,
    h: HAZARDS.knife.h,
    active: true,
    passed: false,
    falling: true,
    fallT: 0,
    targetX: turkeyWorldX + fallDistance + 140,
  };
}

/** Spawn a corn cob at a low or high height, sometimes golden. */
export function spawnCorn(rng, worldX) {
  const high = rng() < 0.45;
  return {
    kind: rng() < 0.12 ? 'goldcorn' : 'corn',
    x: worldX,
    y: high ? CORN_HIGH_Y : CORN_LOW_Y,
    w: 30,
    h: 30,
    active: true,
    bobPhase: rng() * Math.PI * 2,
  };
}

/** Step a falling knife; returns 'landed' on the frame it sticks. */
export function stepKnife(knife, dt) {
  if (!knife.falling) return null;
  knife.fallT += dt;
  const t = Math.min(1, knife.fallT / KNIFE_FALL_SECONDS);
  // Ease in: it hangs a beat, then drops fast.
  const eased = t * t * (3 - 2 * t);
  knife.y = -90 + (GROUND_Y - HAZARDS.knife.h + 90) * eased;
  if (t >= 1) {
    knife.falling = false;
    knife.y = GROUND_Y - HAZARDS.knife.h;
    return 'landed';
  }
  return null;
}

/** The knife's shadow on the ground while it falls — the telegraph. */
export function knifeShadowX(knife) {
  return knife.targetX;
}

/** Does this hazard hurt the turkey on contact? Mud only slows. */
export function isSolid(hazard) {
  return hazard.kind !== 'mud';
}

/** Does the hazard need a jump (true) or a slide (false) to clear it? */
export function clearsByJump(hazard) {
  const def = HAZARDS[hazard.kind];
  return Boolean(def && def.jump);
}

/** The height the turkey must duck under for a slide hazard. */
export function slideClearance(hazard) {
  const def = HAZARDS[hazard.kind];
  return def && def.clearance ? def.clearance : 0;
}

export function drawHazard(ctx, hazard, camX, time) {
  const x = hazard.x - camX;
  if (x < -160 || x > 1120) return;
  switch (hazard.kind) {
    case 'fence':
      drawFence(ctx, x, hazard);
      break;
    case 'hay':
      drawHay(ctx, x, hazard);
      break;
    case 'crate':
      drawCrate(ctx, x, hazard);
      break;
    case 'branch':
      drawBranch(ctx, x, hazard);
      break;
    case 'lamp':
      drawLamp(ctx, x, hazard);
      break;
    case 'oven':
      drawOven(ctx, x, hazard, time);
      break;
    case 'mud':
      drawMud(ctx, x, hazard);
      break;
    case 'knife':
      drawKnife(ctx, x, hazard);
      break;
    default:
      break;
  }
}

function drawFence(ctx, x, h) {
  const top = GROUND_Y - h.h;
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x, top + 8, 6, h.h - 8);
  ctx.fillRect(x + h.w - 6, top + 8, 6, h.h - 8);
  ctx.fillStyle = '#96683d';
  ctx.fillRect(x - 4, top, h.w + 8, 10);
  ctx.fillRect(x - 4, top + 30, h.w + 8, 10);
  ctx.fillStyle = '#b98a5a';
  ctx.fillRect(x - 4, top, h.w + 8, 3);
}

function drawHay(ctx, x, h) {
  const top = GROUND_Y - h.h;
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(x + h.w / 2, GROUND_Y - 6, h.w / 2, h.h / 2, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#b9832f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const a = Math.PI + (i / 4) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + h.w / 2, GROUND_Y - 6);
    ctx.lineTo(x + h.w / 2 + Math.cos(a) * (h.w / 2 - 4), GROUND_Y - 6 + Math.sin(a) * (h.h / 2 - 4));
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(x + 4, GROUND_Y - 8, h.w - 8, 4);
}

function drawCrate(ctx, x, h) {
  const top = GROUND_Y - h.h;
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(x, top, h.w, h.h);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, top + 2, h.w - 4, h.h - 4);
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x + h.w, GROUND_Y);
  ctx.moveTo(x + h.w, top);
  ctx.lineTo(x, GROUND_Y);
  ctx.stroke();
}

function drawBranch(ctx, x, h) {
  // A low-hanging branch: the turkey slides under it.
  const top = GROUND_Y - h.h;
  ctx.fillStyle = '#5d7f43';
  ctx.beginPath();
  ctx.ellipse(x + h.w / 2, top + 26, h.w / 2 + 8, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7da05c';
  ctx.beginPath();
  ctx.ellipse(x + h.w / 2 - 12, top + 18, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x + 4, top + 44, h.w - 8, 8);
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.arc(x + 12, top + 34, 6, 0, Math.PI * 2);
  ctx.arc(x + h.w - 14, top + 30, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawLamp(ctx, x, h) {
  // A hanging heat lamp in the kitchen: slide under its glow.
  const top = GROUND_Y - h.h;
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + h.w / 2, 0);
  ctx.lineTo(x + h.w / 2, top + 30);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x + 6, top + 30);
  ctx.lineTo(x + h.w - 6, top + 30);
  ctx.lineTo(x + h.w / 2 + 10, top + 62);
  ctx.lineTo(x + h.w / 2 - 10, top + 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(x + h.w / 2, top + 66, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 215, 106, 0.18)';
  ctx.beginPath();
  ctx.moveTo(x + h.w / 2 - 8, top + 70);
  ctx.lineTo(x + h.w / 2 + 8, top + 70);
  ctx.lineTo(x + h.w / 2 + 34, GROUND_Y);
  ctx.lineTo(x + h.w / 2 - 34, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawOven(ctx, x, h, time) {
  const top = GROUND_Y - h.h;
  // The dreaded oven: a big black range with a glowing door.
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x, top, h.w, h.h);
  ctx.fillStyle = '#3d3d47';
  ctx.fillRect(x + 6, top + 6, h.w - 12, 18);
  ctx.fillStyle = '#e8e8e8';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 18 + i * 20, top + 15, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing door with a turkey-shaped shadow inside — the fate to avoid.
  const flicker = 0.75 + Math.sin(time * 9 + x) * 0.15;
  ctx.fillStyle = `rgba(255, ${Math.floor(120 * flicker)}, 40, 0.9)`;
  ctx.fillRect(x + 12, top + 34, h.w - 24, 48);
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.ellipse(x + h.w / 2, top + 58, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + h.w / 2 + 10, top + 44, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 12, top + 34, h.w - 24, 48);
  // Chimney with puffs of smoke.
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x + h.w - 26, top - 22, 16, 22);
  ctx.fillStyle = 'rgba(220, 220, 220, 0.7)';
  const puff = (time * 30 + x) % 60;
  ctx.beginPath();
  ctx.arc(x + h.w - 18, top - 30 - puff, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawMud(ctx, x, h) {
  ctx.fillStyle = '#6b4f2c';
  ctx.beginPath();
  ctx.ellipse(x + h.w / 2, GROUND_Y - 4, h.w / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.ellipse(x + h.w / 2 - 20, GROUND_Y - 5, 16, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(x + h.w / 2 + 24, GROUND_Y - 5, 12, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawKnife(ctx, x, h) {
  if (h.falling) {
    // The falling blade, glinting.
    const bladeTop = h.y;
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(x + 4, bladeTop);
    ctx.lineTo(x + 22, bladeTop);
    ctx.lineTo(x + 13, bladeTop + 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2b33';
    ctx.fillRect(x + 7, bladeTop + 44, 12, 14);
    // Shadow telegraph on the ground, under the falling blade.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 13, GROUND_Y - 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stuck in the dirt, blade up: jump it.
    const top = GROUND_Y - h.h;
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(x + 4, top + 8);
    ctx.lineTo(x + 22, top + 8);
    ctx.lineTo(x + 13, top + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2b33';
    ctx.fillRect(x + 7, top, 12, 10);
    ctx.fillStyle = '#6b4f2c';
    ctx.beginPath();
    ctx.ellipse(x + 13, GROUND_Y - 2, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a corn cob pickup, bobbing gently. */
export function drawCorn(ctx, corn, camX, time) {
  const x = corn.x - camX;
  if (x < -40 || x > 1000) return;
  const bob = Math.sin(time * 3 + corn.bobPhase) * 4;
  const y = corn.y + bob;
  const golden = corn.kind === 'goldcorn';
  ctx.save();
  ctx.translate(x + 15, y + 15);
  // Husk leaves.
  ctx.fillStyle = '#5d7f43';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(-16, -6);
  ctx.lineTo(-6, 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 12);
  ctx.lineTo(16, -6);
  ctx.lineTo(6, 2);
  ctx.closePath();
  ctx.fill();
  // Cob.
  ctx.fillStyle = golden ? '#ffd76a' : '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = golden ? '#e8a33d' : '#d9a441';
  for (let row = -1; row <= 1; row += 1) {
    ctx.beginPath();
    ctx.ellipse(0, row * 7, 7, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (golden) {
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
