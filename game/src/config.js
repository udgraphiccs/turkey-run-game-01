// Gobble Dash — tuning constants. One place for every number the game
// balances on, so the feel can be tuned without touching the logic.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 462;

// The turkey runs at a fixed screen x; the world scrolls past it.
export const PLAYER_X = 220;
export const PLAYER_W = 54;
export const PLAYER_H = 64;
export const PLAYER_SLIDE_H = 34;

// Jump physics: gravity pulls down, jump velocity throws up. Tuned so a
// jump clears the tallest oven (92 px) with room to spare: the turkey
// stays above 92 px for ~0.75 s of its 1.0 s airtime, and the overlap
// window with an 84 px oven is ~0.44 s, so jumping anywhere in an
// ~80 px band before the obstacle clears it.
export const GRAVITY = 2000;
export const JUMP_VELOCITY = -1000;
export const SLIDE_TIME = 0.55;

// Scroll speed in px/s; it grows with the stage and with distance.
export const BASE_SPEED = 255;
export const SPEED_PER_STAGE = 28;
export const SPEED_PER_METRE = 0.045;
export const MAX_SPEED = 430;

// 12 scrolled px = 1 metre. The forest gate — freedom — is at 1200 m.
export const PX_PER_METRE = 12;
export const GOAL_METRES = 1200;

// The farmer chases from behind. `gap` is the px between the turkey and
// the farmer's reaching hands; 0 means caught.
export const FARMER_START_GAP = 170;
export const FARMER_MAX_GAP = 230;
export const FARMER_VISIBLE_GAP = 190;
export const FARMER_HIT_GAIN = 46;
export const FARMER_MUD_GAIN = 18;
export const FARMER_DASH_GAIN = 30;
export const FARMER_RECOVER_PER_SEC = 5;

// Lives and scoring.
export const START_LIVES = 3;
export const INVULN_SECONDS = 1.2;
export const SCORE_PER_METRE = 10;
export const CORN_SCORE = 50;
export const GOLD_CORN_SCORE = 150;
export const STAGE_BONUS = 500;
export const ESCAPE_BONUS = 2000;

// Dash: a short burst of speed with a cooldown.
export const DASH_SPEED = 620;
export const DASH_TIME = 0.32;
export const DASH_COOLDOWN = 4.0;

// Stages: farmyard, barn, kitchen. Each names its palette, its scenery
// and which hazards it throws at the turkey.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    skyTop: '#ffe3a3',
    skyBottom: '#ff9e57',
    ground: '#7da05c',
    groundDark: '#5d7f43',
    hazards: ['fence', 'hay', 'branch', 'mud'],
    knifeEvery: 9999,
    spawnMin: 300,
    spawnMax: 560,
  },
  {
    name: 'THE BARN',
    from: 400,
    skyTop: '#f7b267',
    skyBottom: '#c96f4a',
    ground: '#8a6b3f',
    groundDark: '#6b4f2c',
    hazards: ['hay', 'crate', 'branch', 'fence', 'mud'],
    knifeEvery: 3,
    spawnMin: 270,
    spawnMax: 500,
  },
  {
    name: 'THE KITCHEN',
    from: 800,
    skyTop: '#f2d8a7',
    skyBottom: '#e8a56b',
    ground: '#b98a5a',
    groundDark: '#96683d',
    hazards: ['oven', 'lamp', 'crate', 'hay'],
    knifeEvery: 2,
    spawnMin: 250,
    spawnMax: 470,
  },
];

// Hazard shapes, in world px. `h` is measured up from the ground.
export const HAZARDS = {
  fence: { w: 30, h: 74, jump: true },
  hay: { w: 78, h: 58, jump: true },
  crate: { w: 62, h: 62, jump: true },
  branch: { w: 70, h: 118, slide: true, clearance: 46 },
  lamp: { w: 64, h: 124, slide: true, clearance: 44 },
  oven: { w: 84, h: 92, jump: true },
  mud: { w: 120, h: 10, slow: true },
  knife: { w: 26, h: 52, jump: true },
};

// Corn pickups: low ones are grabbed by running through, high ones by jumping.
export const CORN_LOW_Y = GROUND_Y - 34;
export const CORN_HIGH_Y = GROUND_Y - 150;
