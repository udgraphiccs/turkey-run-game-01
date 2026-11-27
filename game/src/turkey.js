// Gobble Dash — the turkey: its physics (run, jump, slide, dash) and its
// drawing. All art is drawn in code: a plump brown bird with a tail fan,
// a red wattle and legs that pump as it runs.
import {
  GRAVITY,
  GROUND_Y,
  JUMP_VELOCITY,
  PLAYER_H,
  PLAYER_SLIDE_H,
  PLAYER_W,
  PLAYER_X,
  SLIDE_TIME,
} from './config.js';

export function makeTurkey() {
  return {
    x: PLAYER_X,
    y: GROUND_Y - PLAYER_H,
    w: PLAYER_W,
    h: PLAYER_H,
    vy: 0,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    runPhase: 0,
    // True on the frame the turkey touches down after a jump.
    justLanded: false,
  };
}

export function resetTurkey(turkey) {
  Object.assign(turkey, makeTurkey());
}

/**
 * Step the turkey for one frame. `act` carries the player's intent for
 * this frame: { jump, slideHeld, dash }. Returns nothing; the turkey's
 * fields are updated in place.
 */
export function stepTurkey(turkey, dt, act, speed) {
  turkey.justLanded = false;
  turkey.runPhase += dt * (speed / 22);

  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.dashTimer > 0) turkey.dashTimer -= dt;

  if (act.dash && turkey.dashCooldown <= 0 && turkey.onGround) {
    turkey.dashTimer = 0.32;
    turkey.dashCooldown = 4.0;
    turkey.sliding = false;
  }

  // Jump: only from the ground, and not while sliding.
  if (act.jump && turkey.onGround && !turkey.sliding) {
    turkey.vy = JUMP_VELOCITY;
    turkey.onGround = false;
  }

  // Slide: hold to duck under low branches and lamps.
  if (turkey.onGround && act.slideHeld && turkey.dashTimer <= 0) {
    turkey.sliding = true;
    turkey.slideTimer = SLIDE_TIME;
    turkey.h = PLAYER_SLIDE_H;
    turkey.y = GROUND_Y - PLAYER_SLIDE_H;
  } else if (turkey.sliding) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0 || !turkey.onGround) {
      turkey.sliding = false;
      turkey.h = PLAYER_H;
      turkey.y = GROUND_Y - PLAYER_H;
    }
  }

  // Gravity and landing.
  if (!turkey.onGround) {
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - turkey.h) {
      turkey.y = GROUND_Y - turkey.h;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.justLanded = true;
    }
  }
}

/** The turkey's collision box, forgiving by a few px on each side. */
export function turkeyBox(turkey) {
  const padX = 10;
  const padTop = turkey.sliding ? 4 : 8;
  return {
    x: turkey.x + padX,
    y: turkey.y + padTop,
    w: turkey.w - padX * 2,
    h: turkey.h - padTop - 2,
  };
}

/** Draw the turkey at its current pose. `blink` hides it while invulnerable. */
export function drawTurkey(ctx, turkey, time, blink) {
  if (blink && Math.floor(time * 14) % 2 === 0) return;
  const x = turkey.x;
  const y = turkey.y;
  const sliding = turkey.sliding;
  const legSwing = Math.sin(turkey.runPhase) * (turkey.onGround ? 9 : 3);

  ctx.save();
  ctx.translate(x + PLAYER_W / 2, y + PLAYER_H);
  if (sliding) ctx.scale(1.25, 0.72);

  // Tail fan: five brown feathers fanning out behind.
  ctx.fillStyle = '#6b4423';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-16, -46, 7, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#8a5a2b' : '#6b4423';
    ctx.beginPath();
    ctx.ellipse(-16, -46, 4, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs, pumping as it runs.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Body: a plump brown ellipse.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -30, 26, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly patch.
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.ellipse(4, -24, 17, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(-2, -30, 15, 11, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(20, -56, 8, 12, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(24, -66, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(32, -68);
  ctx.lineTo(42, -64);
  ctx.lineTo(32, -60);
  ctx.closePath();
  ctx.fill();
  // Wattle, bright red.
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.ellipse(30, -58, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(27, -68, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(28, -69, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
