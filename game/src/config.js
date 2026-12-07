// Golden Hour Derby — tuning, teams and pitch geometry. Every number the rest of
// the game reads lives here, so balancing the match means editing this one file.

// The canvas is a fixed 1280x720 stage; CSS scales it to the browser window.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The pitch: a dusty neighbourhood ground, fenced in, with stands top and bottom.
export const PITCH = { x: 92, y: 132, w: 1096, h: 456 };
export const PITCH_CENTER_X = PITCH.x + PITCH.w / 2;
export const PITCH_CENTER_Y = PITCH.y + PITCH.h / 2;
export const GOAL_MOUTH_HALF = 56; // goal mouth is 112px tall
export const GOAL_DEPTH = 26; // net sticks out this far behind each goal line
export const CROSSBAR_HEIGHT = 34; // ball z above this sails over the bar
export const PENALTY_BOX_DEPTH = 150;
export const PENALTY_BOX_HALF = 132;
export const SIX_YARD_DEPTH = 58;
export const SIX_YARD_HALF = 76;
export const PENALTY_SPOT = 108;
export const CENTER_CIRCLE_R = 72;
export const CORNER_ARC_R = 18;

// The low sun hangs on the left, so every shadow stretches long to the right.
export const SUN = { x: 150, y: 96, r: 44 };
export const SHADOW_DX = 26; // shadow offset per unit of height
export const SHADOW_DY = 7;

// Two neighbourhood sides. Home in terracotta, away in cream — readable at a glance.
export const HOME_TEAM = {
  id: 'home',
  name: 'Ember Row',
  short: 'EMB',
  shirt: '#c65d3b',
  shirtDark: '#a34a2c',
  shorts: '#f2e6c9',
  socks: '#c65d3b',
  skin: ['#8d5524', '#a0663a', '#6f4423', '#c68642', '#7a4a21'],
  attackDirection: 1, // kicks toward the right-hand goal first
};
export const AWAY_TEAM = {
  id: 'away',
  name: 'Dust Lane',
  short: 'DUS',
  shirt: '#f2e6c9',
  shirtDark: '#d9c49a',
  shorts: '#4a3226',
  socks: '#f2e6c9',
  skin: ['#8d5524', '#a0663a', '#6f4423', '#c68642', '#7a4a21'],
  attackDirection: -1,
};

// Match clock: one real second is this many match seconds, so a full 90-minute
// match plays in about three real minutes.
export const MATCH_SECONDS_PER_REAL_SECOND = 30;
export const HALF_TIME_MATCH_SECONDS = 45 * 60;
export const FULL_TIME_MATCH_SECONDS = 90 * 60;

// Movement and stamina. Sprinting drains the tank; jogging fills it back.
export const PLAYER_RADIUS = 11;
export const WALK_SPEED = 168;
export const SPRINT_SPEED = 232;
export const TIRED_SPEED = 122;
export const SPRINT_DRAIN_PER_SECOND = 26;
export const STAMINA_REGEN_PER_SECOND = 13;
export const TIRED_BELOW = 18;

// Ball physics. z is height above the ground; a shot's vz is what makes it rise.
export const BALL_RADIUS = 7;
export const BALL_GRAVITY = 1200;
export const BALL_BOUNCE = 0.42;
export const BALL_GROUND_FRICTION = 0.55; // per second while rolling
export const PASS_SPEED = 430;
export const THROUGH_BALL_SPEED = 545;
export const THROUGH_BALL_LIFT = 95;
export const SHOT_BASE_SPEED = 560;
export const SHOT_CHARGE_SPEED = 400;
export const SHOT_BASE_LIFT = 110;
export const SHOT_CHARGE_LIFT = 170;
export const CHARGE_SECONDS_TO_FULL = 0.9;
export const TACKLE_RANGE = 15;
export const POSSESSION_RANGE = 15;

// AI: how far a defender strays from its spot, how close a presser gets.
export const PRESS_RANGE = 210;
export const MARK_SPOT_PULL = 0.55;
export const GOALKEEPER_LINE = 26;
export const SAVE_REACH = 78;

// Crowd: how long the stands stay on their feet after a goal.
export const CHEER_SECONDS = 3.6;
export const GOAL_BANNER_SECONDS = 2.6;
export const HALF_TIME_BANNER_SECONDS = 2.8;
