// Gobble Dash — rendering: the autumn scenery, the HUD and every screen.
// The world scrolls past a fixed camera; backgrounds parallax at
// different rates so the farmyard feels deep.
import {
  GOAL_METRES,
  GROUND_Y,
  PLAYER_X,
  STAGE_BONUS,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { drawFarmer } from './farmer.js';
import { drawCorn, drawHazard } from './hazards.js';
import { drawTurkey } from './turkey.js';
import {
  SCREEN_CAUGHT,
  SCREEN_ESCAPED,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  currentStage,
} from './world.js';

function skyGradient(ctx, stage) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(1, stage.skyBottom);
  return g;
}

function drawSun(ctx, camX) {
  const x = 820 - (camX * 0.02) % 200;
  const y = 76;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, camX, time) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 260 - camX * 0.15 + time * 4) % 1150 + 1150) % 1150 - 100;
    const y = 46 + (i % 3) * 42;
    ctx.beginPath();
    ctx.ellipse(x, y, 46, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 26, y + 6, 32, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 28, y + 7, 28, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDistantFarm(ctx, camX, stageIndex) {
  // A barn silhouette and trees, drifting slowly behind the action.
  const base = 0.35;
  ctx.fillStyle = stageIndex === 2 ? '#7a4a2b' : '#a34d2d';
  const barnX = 300 - (camX * base) % 1400;
  ctx.fillRect(barnX, GROUND_Y - 150, 150, 150);
  ctx.beginPath();
  ctx.moveTo(barnX - 12, GROUND_Y - 150);
  ctx.lineTo(barnX + 75, GROUND_Y - 205);
  ctx.lineTo(barnX + 162, GROUND_Y - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = stageIndex === 2 ? '#5d3a22' : '#7a3520';
  ctx.fillRect(barnX + 58, GROUND_Y - 62, 34, 62);
  ctx.beginPath();
  ctx.moveTo(barnX + 58, GROUND_Y - 62);
  ctx.lineTo(barnX + 92, GROUND_Y - 62);
  ctx.lineTo(barnX + 75, GROUND_Y - 40);
  ctx.closePath();
  ctx.fill();

  // Autumn trees.
  for (let i = 0; i < 8; i += 1) {
    const x = ((i * 190 + 80 - camX * 0.5) % 1200 + 1200) % 1200 - 120;
    const colors = ['#c96f4a', '#d9a441', '#a34d2d'];
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 4, GROUND_Y - 70, 8, 70);
    ctx.fillStyle = colors[i % 3];
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 88, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 22, GROUND_Y - 70, 22, 0, Math.PI * 2);
    ctx.arc(x + 22, GROUND_Y - 70, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFenceLine(ctx, camX) {
  // A picket fence running along the back of the field.
  ctx.fillStyle = '#8a6d3b';
  const offset = camX % 64;
  for (let x = -offset; x < VIEW_W + 64; x += 64) {
    ctx.fillRect(x, GROUND_Y - 42, 8, 42);
  }
  ctx.fillStyle = '#a9834e';
  ctx.fillRect(0, GROUND_Y - 34, VIEW_W, 6);
  ctx.fillRect(0, GROUND_Y - 18, VIEW_W, 6);
}

function drawGround(ctx, stage, camX) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  const offset = camX % 90;
  for (let x = -offset; x < VIEW_W + 90; x += 90) {
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 46, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
}

function drawKitchenInterior(ctx, stage) {
  // In the kitchen the farmyard gives way to walls, a window and a
  // checkered floor.
  ctx.fillStyle = '#f2d8a7';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  ctx.fillStyle = '#e8c996';
  ctx.fillRect(0, GROUND_Y - 90, VIEW_W, 90);
  // Window with the night sky outside. Each star is its own path:
  // arcs in one path join with lines and fill as one shape.
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(120, 60, 170, 130);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(160, 96, 16, 0, Math.PI * 2);
  ctx.fill();
  for (const [sx, sy] of [[240, 130], [210, 84], [262, 104], [150, 160]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 8;
  ctx.strokeRect(120, 60, 170, 130);
  ctx.beginPath();
  ctx.moveTo(205, 60);
  ctx.lineTo(205, 190);
  ctx.moveTo(120, 125);
  ctx.lineTo(290, 125);
  ctx.stroke();
  // Hanging pans.
  for (let i = 0; i < 4; i += 1) {
    const x = 560 + i * 80;
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 44);
    ctx.stroke();
    ctx.fillStyle = '#4a4a52';
    ctx.beginPath();
    ctx.arc(x, 66, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b33';
    ctx.beginPath();
    ctx.arc(x, 66, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  // A wall clock, ticking toward dinner time.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(420, 110, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(420, 110, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(420, 110);
  ctx.lineTo(420, 90);
  ctx.moveTo(420, 110);
  ctx.lineTo(436, 116);
  ctx.stroke();
  // A framed autumn picture.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(880, 70, 60, 76);
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(886, 76, 48, 64);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(910, 100, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d7f43';
  ctx.fillRect(886, 124, 48, 16);
  // Checkered floor.
  for (let x = 0; x < VIEW_W; x += 48) {
    for (let y = GROUND_Y; y < VIEW_H; y += 24) {
      const odd = (x / 48 + y / 24) % 2 === 0;
      ctx.fillStyle = odd ? '#d9b98a' : '#b98a5a';
      ctx.fillRect(x, y, 48, 24);
    }
  }
}

function drawGoalGate(ctx, camX, distance) {
  // The forest gate at the end of the run, drawn when it comes in view.
  const gateWorldX = GOAL_METRES * 12;
  const x = gateWorldX - camX;
  if (x > VIEW_W + 200 || x < -200) return;
  ctx.fillStyle = '#5d7f43';
  ctx.fillRect(x - 8, GROUND_Y - 190, 16, 190);
  ctx.fillRect(x + 120, GROUND_Y - 190, 16, 190);
  ctx.fillStyle = '#7da05c';
  ctx.beginPath();
  ctx.arc(x + 58, GROUND_Y - 190, 74, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2c4a1e';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 58, GROUND_Y - 150);
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.arc(x + 30, GROUND_Y - 120, 16, 0, Math.PI * 2);
  ctx.arc(x + 86, GROUND_Y - 120, 16, 0, Math.PI * 2);
  ctx.fill();
}

function drawWorld(ctx, world) {
  const stage = currentStage(world);
  const camX = world.scrollPx;
  ctx.fillStyle = skyGradient(ctx, stage);
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  if (world.stageIndex === 2) {
    drawKitchenInterior(ctx, stage);
  } else {
    drawSun(ctx, camX);
    drawClouds(ctx, camX, world.time);
    drawDistantFarm(ctx, camX, world.stageIndex);
    drawFenceLine(ctx, camX);
    drawGround(ctx, stage, camX);
  }
  if (world.stageIndex === 2) {
    // Floor line under the kitchen checkers.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 4);
  }
  drawGoalGate(ctx, camX, world.distance);

  for (const corn of world.corns) {
    if (corn.active) drawCorn(ctx, corn, camX, world.time);
  }
  for (const hazard of world.hazards) {
    if (hazard.active) drawHazard(ctx, hazard, camX, world.time);
  }
  drawFarmer(ctx, world.farmer, PLAYER_X, world.time);
  drawTurkey(ctx, world.turkey, world.time, world.invulnTimer > 0);
}

function drawHearts(ctx, lives, x, y) {
  for (let i = 0; i < 3; i += 1) {
    const cx = x + i * 30;
    ctx.fillStyle = i < lives ? '#d9382b' : 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(cx, y + 8);
    ctx.bezierCurveTo(cx - 10, y - 4, cx - 4, y - 12, cx, y - 4);
    ctx.bezierCurveTo(cx + 4, y - 12, cx + 10, y - 4, cx, y + 8);
    ctx.fill();
  }
}

function drawHud(ctx, world) {
  const stage = currentStage(world);
  // Top bar.
  ctx.fillStyle = 'rgba(28, 20, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 16, 34);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`🌽 ${world.cornCollected}`, 200, 33);

  // Distance bar: the road to freedom.
  const barX = 300;
  const barW = 360;
  const progress = Math.min(1, world.distance / GOAL_METRES);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(barX, 20, barW, 14);
  ctx.fillStyle = '#7da05c';
  ctx.fillRect(barX, 20, barW * progress, 14);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, 20, barW, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(world.distance)} m / ${GOAL_METRES} m`, barX + barW / 2, 46);
  // Little turkey marker on the bar.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(barX + barW * progress, 27, 7, 0, Math.PI * 2);
  ctx.fill();

  // Stage label and hearts.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(stage.name, VIEW_W - 16, 22);
  drawHearts(ctx, world.lives, VIEW_W - 106, 30);

  // Dash cooldown pips.
  const dashReady = world.turkey.dashCooldown <= 0;
  ctx.fillStyle = dashReady ? '#ffd76a' : 'rgba(255, 255, 255, 0.35)';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(dashReady ? 'DASH READY [SHIFT]' : 'DASH …', 16, 74);
}

function drawStageBanner(ctx, world) {
  if (world.stageBanner <= 0) return;
  const stage = currentStage(world);
  const alpha = Math.min(1, world.stageBanner);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(28, 20, 16, 0.6)';
  ctx.fillRect(0, 200, VIEW_W, 90);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(stage.name, VIEW_W / 2, 245);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Stage ${world.stageIndex + 1} of 3 — the farmer is getting closer`, VIEW_W / 2, 274);
  ctx.restore();
}

function drawTitle(ctx, world) {
  drawWorld(ctx, world);
  ctx.fillStyle = 'rgba(28, 20, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GOBBLE DASH', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('The Great Turkey Escape', VIEW_W / 2, 192);
  ctx.font = '19px sans-serif';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW_W / 2, 232);
  ctx.fillText('Run 1,200 m from the farmyard, through the barn,', VIEW_W / 2, 262);
  ctx.fillText('past the oven — and out to the forest, free.', VIEW_W / 2, 288);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('SPACE / CLICK — jump      ↓ — slide      SHIFT — dash', VIEW_W / 2, 336);
  ctx.fillText('Grab corn for points. Dodge the knives. Don’t let the farmer catch you.', VIEW_W / 2, 364);
  const pulse = 0.7 + Math.sin(world.time * 4) * 0.3;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW_W / 2, 430);
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '15px sans-serif';
  ctx.fillText('P — pause      M — mute', VIEW_W / 2, 500);
}

function drawEnd(ctx, world, escaped) {
  drawWorld(ctx, world);
  ctx.fillStyle = escaped ? 'rgba(45, 90, 40, 0.55)' : 'rgba(60, 20, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#b6f09a' : '#ffb3a0';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  if (escaped) {
    ctx.fillText('You made it to the forest. No Thanksgiving dinner for you!', VIEW_W / 2, 196);
    ctx.fillText('The farmer is still looking for you. Gobble gobble.', VIEW_W / 2, 226);
  } else {
    ctx.fillText('The farmer got you. The oven was already warm…', VIEW_W / 2, 196);
    ctx.fillText(`You ran ${Math.floor(world.distance)} m of ${GOAL_METRES} m toward freedom.`, VIEW_W / 2, 226);
  }
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${Math.floor(world.score)}    🌽 ${world.cornCollected}    BEST ${Math.floor(world.best)}`, VIEW_W / 2, 290);
  const pulse = 0.7 + Math.sin(world.time * 4) * 0.3;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 350);
  ctx.restore();
}

function drawPaused(ctx, world) {
  drawWorld(ctx, world);
  drawHud(ctx, world);
  ctx.fillStyle = 'rgba(28, 20, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, 260);
  ctx.font = '19px sans-serif';
  ctx.fillText('Press P to keep running', VIEW_W / 2, 300);
}

/** Draw the whole frame for the world's current screen. */
export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  switch (world.screen) {
    case SCREEN_TITLE:
      drawTitle(ctx, world);
      break;
    case SCREEN_PLAY:
      drawWorld(ctx, world);
      drawHud(ctx, world);
      drawStageBanner(ctx, world);
      break;
    case SCREEN_PAUSED:
      drawPaused(ctx, world);
      break;
    case SCREEN_ESCAPED:
      drawEnd(ctx, world, true);
      break;
    case SCREEN_CAUGHT:
      drawEnd(ctx, world, false);
      break;
    default:
      drawWorld(ctx, world);
      break;
  }
}
