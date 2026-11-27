// Gobble Dash — the entry point: the animation loop, the screen flow
// (title → play → paused → escaped / caught → play again) and the
// screenshot hook. Open game/index.html?shot=farm to render one staged
// scene instead of the title screen.
import { VIEW_H, VIEW_W } from './config.js';
import {
  caughtSound,
  clang,
  cornJingle,
  dashWhoosh,
  escapeFanfare,
  gobble,
  knifeWhistle,
  thud,
  toggleMute,
  unlockAudio,
} from './audio.js';
import { makeInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_CORN,
  EVENT_HIT,
  EVENT_OVER,
  SCREEN_CAUGHT,
  SCREEN_ESCAPED,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  makeWorld,
  startRun,
  stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '1');

const world = makeWorld(seedParam);
const input = makeInput();
let lastTime = performance.now();
let muted = false;

// Sound effects for the world's events.
world.onEvent = (name) => {
  switch (name) {
    case 'corn':
      cornJingle(false);
      break;
    case 'goldcorn':
      cornJingle(true);
      break;
    case 'clang':
      clang();
      break;
    case 'dash':
      dashWhoosh();
      break;
    case 'land':
      thud();
      break;
    case 'stage':
      gobble();
      break;
    default:
      break;
  }
};

function readAction() {
  return {
    jump: input.jumpPressed(),
    slideHeld: input.slideHeld(),
    dash: input.dashPressed(),
  };
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.mutePressed()) {
    muted = toggleMute();
    document.getElementById('status').textContent = muted ? 'Sound off' : 'Sound on';
  }

  switch (world.screen) {
    case SCREEN_TITLE: {
      if (input.jumpPressed() || input.restartPressed()) {
        unlockAudio();
        startRun(world);
        gobble();
      } else {
        stepWorld(world, dt, { jump: false, slideHeld: false, dash: false });
      }
      break;
    }
    case SCREEN_PLAY: {
      if (input.pausePressed()) {
        world.screen = SCREEN_PAUSED;
        break;
      }
      const act = readAction();
      if (act.jump) unlockAudio();
      const events = stepWorld(world, dt, act);
      if (events & EVENT_HIT) {
        // The farmer's hands close in — a thud and a squawk.
        thud();
      }
      if (events & EVENT_OVER) {
        if (world.screen === SCREEN_ESCAPED) escapeFanfare();
        if (world.screen === SCREEN_CAUGHT) caughtSound();
      }
      break;
    }
    case SCREEN_PAUSED: {
      if (input.pausePressed() || input.jumpPressed()) {
        world.screen = SCREEN_PLAY;
      }
      break;
    }
    case SCREEN_ESCAPED:
    case SCREEN_CAUGHT: {
      if (input.restartPressed() || input.jumpPressed()) {
        unlockAudio();
        startRun(world);
        gobble();
      }
      break;
    }
    default:
      break;
  }

  // A knife about to fall whistles a warning.
  for (const hazard of world.hazards) {
    if (hazard.kind === 'knife' && hazard.falling && hazard.fallT < 0.05) {
      knifeWhistle();
    }
  }

  render(ctx, world);
  document.getElementById('status').textContent =
    world.screen === SCREEN_PLAY
      ? `Score ${Math.floor(world.score)}, ${Math.floor(world.distance)} metres, ${world.lives} lives`
      : world.screen;
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage one scene, draw it once, and stop. The
  // ?shot= scenes are real runs of the game's own rules.
  const staged = stageShot(shotName, world);
  world.screen = staged.screen;
  world.best = staged.best;
  render(ctx, world);
  document.getElementById('status').textContent = `shot ${shotName}`;
  document.title = `Gobble Dash — ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
