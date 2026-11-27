// Gobble Dash — the farmer: the chaser who never stops. He runs behind
// the turkey, closing in whenever the turkey stumbles and falling back
// when the turkey pulls away. If his gap reaches zero, the turkey is caught.
import { GROUND_Y } from './config.js';

export function makeFarmer() {
  return {
    // px behind the turkey's x. 0 means he has caught it.
    gap: 170,
    runPhase: 0,
    grabTimer: 0,
  };
}

export function resetFarmer(farmer) {
  Object.assign(farmer, makeFarmer());
}

/** Step the farmer's run cycle; the gap itself is driven by the world. */
export function stepFarmer(farmer, dt, speed) {
  farmer.runPhase += dt * (speed / 20);
  if (farmer.grabTimer > 0) farmer.grabTimer -= dt;
}

/** Draw the farmer at his gap behind the turkey, pitchfork in hand. */
export function drawFarmer(ctx, farmer, turkeyX, time) {
  const x = turkeyX - farmer.gap - 46;
  if (x < -90) return; // Still too far back to see.
  const y = GROUND_Y;
  const legSwing = Math.sin(farmer.runPhase) * 10;

  ctx.save();
  ctx.translate(x, y);

  // Legs in blue overalls, pumping.
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Overalls body.
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-12, -72, 30, 40);
  // Shirt.
  ctx.fillStyle = '#c94f43';
  ctx.fillRect(-12, -72, 30, 14);
  // Overall straps.
  ctx.fillStyle = '#2c4470';
  ctx.fillRect(-8, -72, 5, 16);
  ctx.fillRect(9, -72, 5, 16);

  // Arms reaching forward, toward the turkey.
  const reach = 6 + Math.sin(time * 6) * 3;
  ctx.strokeStyle = '#e8c39a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -64);
  ctx.lineTo(26 + reach, -52);
  ctx.moveTo(10, -64);
  ctx.lineTo(24 + reach, -66);
  ctx.stroke();

  // Pitchfork in the reaching hand.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(26 + reach, -78);
  ctx.lineTo(30 + reach, -40);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(26 + reach + i * 5, -78);
    ctx.lineTo(26 + reach + i * 5, -90);
    ctx.stroke();
  }

  // Head with a straw hat.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(6, -82, 11, 0, Math.PI * 2);
  ctx.fill();
  // Angry moustache.
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-2, -78, 16, 4);
  // Eyes, narrowed.
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(8, -86, 3, 2);
  ctx.fillRect(14, -86, 3, 2);
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(6, -90, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-5, -102, 22, 12);
  ctx.beginPath();
  ctx.ellipse(6, -102, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
