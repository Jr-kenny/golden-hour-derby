// Golden Hour Derby — the loop: the match state machine (title, play, goal,
// half-time, full time), the human's controls, and the glue that runs the
// world, the AI, the ball and the clock together. Screenshot scenes live here
// too: ?shot=start|play|goal|shot|end stages a real moment of the game.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PITCH,
  HOME_TEAM, AWAY_TEAM,
  WALK_SPEED, SPRINT_SPEED, TIRED_SPEED,
  SPRINT_DRAIN_PER_SECOND, STAMINA_REGEN_PER_SECOND, TIRED_BELOW,
  CHARGE_SECONDS_TO_FULL, GOAL_BANNER_SECONDS, HALF_TIME_BANNER_SECONDS,
} from './config.js';
import { createMatchWorld, resetForKickoff, teamPlayers } from './world.js';
import { updateAI, pickControlledPlayer } from './ai.js';
import {
  playPass, takeChargedShot, updateBallPhysics,
  resolvePossession, resolveTackles, checkGoal,
} from './shots.js';
import { createCrowd, crowdCheer, updateCrowd } from './crowd.js';
import {
  createMatchClock, advanceMatchClock, resetMatchClock,
} from './match-clock.js';
import { renderGame } from './render.js';
import { input, attachInput, moveDirection, clearEdgeTriggers } from './input.js';
import { ensureAudio, playWhistle, playCrowdCheer, playClick } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
attachInput(canvas);

const game = {
  world: createMatchWorld(),
  crowd: createCrowd(),
  clock: createMatchClock(),
  phase: 'title', // 'title' | 'play' | 'goal' | 'halftime' | 'fulltime'
  banner: null,
  bannerUntil: 0,
  controlled: null,
  charge: 0,
  nowSeconds: 0,
  frozen: false, // a ?shot= scene holds its pose for the screenshot
};

resetForKickoff(game.world, HOME_TEAM, game.nowSeconds);
game.controlled = game.world.homePlayers.find((p) => p.role === 'forward');

// ---- the human's player -------------------------------------------------

function moveControlledPlayer(dt) {
  const player = game.controlled;
  const dir = moveDirection();
  const wantSprint = input.sprint && dir && player.stamina > 0;
  let speed = WALK_SPEED;
  if (wantSprint) {
    speed = SPRINT_SPEED;
    player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN_PER_SECOND * dt);
    player.sprinting = true;
  } else {
    player.sprinting = false;
    player.stamina = Math.min(100, player.stamina + STAMINA_REGEN_PER_SECOND * dt);
  }
  if (player.stamina < TIRED_BELOW) speed = TIRED_SPEED;
  if (dir) {
    player.x += dir.x * speed * dt;
    player.y += dir.y * speed * dt;
    player.facingX = dir.x;
    player.facingY = dir.y;
  }
  player.x = Math.max(PITCH.x + 12, Math.min(PITCH.x + PITCH.w - 12, player.x));
  player.y = Math.max(PITCH.y + 12, Math.min(PITCH.y + PITCH.h - 12, player.y));
}

function handlePlayerActions(dt) {
  const player = game.controlled;
  const ball = game.world.ball;
  const ownsBall = ball.owner === player;
  // Passing: Space / J passes where the player is running; a mouse click
  // passes toward the clicked spot on the pitch.
  if (input.mouseClicked && ownsBall) {
    playPass(game.world, player, input.mouseX, input.mouseY, game.nowSeconds);
  } else if (input.passPressed && ownsBall) {
    const dir = moveDirection();
    const aimX = player.x + (dir ? dir.x : player.facingX) * 200;
    const aimY = player.y + (dir ? dir.y : player.facingY) * 200;
    playPass(game.world, player, aimX, aimY, game.nowSeconds);
  }
  // Shooting: hold K / L to charge, let go to strike. A fuller charge rises.
  if (input.shootHeld && ownsBall) {
    game.charge = Math.min(1, game.charge + dt / CHARGE_SECONDS_TO_FULL);
  }
  if (input.shootReleased) {
    if (ownsBall && game.charge > 0.08) {
      takeChargedShot(game.world, player, game.charge, { x: input.mouseX, y: input.mouseY }, game.nowSeconds);
    }
    game.charge = 0;
  }
  // Tab cycles control to the next closest teammate to the ball.
  if (input.switchPressed) {
    const mates = teamPlayers(game.world, HOME_TEAM)
      .filter((m) => m !== player)
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    if (mates.length > 0) game.controlled = mates[0];
  }
}

// Keep control on the right shirt: the carrier when we have the ball,
// otherwise the closest player to it.
function refreshControl() {
  const wanted = pickControlledPlayer(game.world, HOME_TEAM);
  if (wanted && wanted !== game.controlled) game.controlled = wanted;
}

// ---- match events ---------------------------------------------------------

function onGoal(scoringTeamId) {
  const team = scoringTeamId === 'home' ? HOME_TEAM : AWAY_TEAM;
  if (scoringTeamId === 'home') game.world.scoreHome += 1;
  else game.world.scoreAway += 1;
  crowdCheer(game.crowd, scoringTeamId, game.nowSeconds);
  playCrowdCheer(true);
  game.banner = { title: 'GOAL!', subtitle: `${team.name} find the net — the street erupts`, colour: '#ffdf9e' };
  game.bannerUntil = game.nowSeconds + GOAL_BANNER_SECONDS;
  game.phase = 'goal';
  game.charge = 0;
}

function startSecondHalf() {
  // Both sides swap ends, as a real match does at half-time.
  HOME_TEAM.attackDirection = -1;
  AWAY_TEAM.attackDirection = 1;
  resetForKickoff(game.world, AWAY_TEAM, game.nowSeconds);
  game.controlled = game.world.homePlayers.find((p) => p.role === 'forward');
  game.banner = null;
  game.phase = 'play';
}

function startMatch() {
  HOME_TEAM.attackDirection = 1;
  AWAY_TEAM.attackDirection = -1;
  game.world.scoreHome = 0;
  game.world.scoreAway = 0;
  resetMatchClock(game.clock);
  resetForKickoff(game.world, HOME_TEAM, game.nowSeconds);
  game.controlled = game.world.homePlayers.find((p) => p.role === 'forward');
  game.banner = null;
  game.charge = 0;
  game.phase = 'play';
  playWhistle(2);
}

// ---- the frame ------------------------------------------------------------

function update(dt) {
  if (game.frozen) return;
  if (game.phase === 'title') {
    if (input.confirmPressed) {
      ensureAudio();
      playClick();
      startMatch();
    }
    return;
  }
  if (game.phase === 'fulltime') {
    if (input.confirmPressed) {
      ensureAudio();
      playClick();
      startMatch();
    }
    return;
  }
  if (game.phase === 'goal' || game.phase === 'halftime') {
    updateBallPhysics(game.world, dt);
    updateCrowd(game.crowd, game.nowSeconds);
    if (game.nowSeconds >= game.bannerUntil) {
      if (game.phase === 'goal') {
        // The side that conceded kicks off again.
        const lastScorerHome = game.banner.subtitle.includes(HOME_TEAM.name);
        resetForKickoff(game.world, lastScorerHome ? AWAY_TEAM : HOME_TEAM, game.nowSeconds);
        game.controlled = game.world.homePlayers.find((p) => p.role === 'forward');
        game.banner = null;
        game.phase = 'play';
      } else {
        startSecondHalf();
      }
    }
    return;
  }

  // Phase 'play': the match is live.
  const clockEvent = advanceMatchClock(game.clock, dt);
  if (clockEvent === 'full-time') {
    playWhistle(3);
    game.phase = 'fulltime';
    game.charge = 0;
    return;
  }
  if (clockEvent === 'half-time') {
    playWhistle(2);
    game.banner = { title: 'HALF TIME', subtitle: 'Ember Row and Dust Lane swap ends', colour: '#ffdf9e' };
    game.bannerUntil = game.nowSeconds + HALF_TIME_BANNER_SECONDS;
    game.phase = 'halftime';
    game.charge = 0;
    return;
  }

  moveControlledPlayer(dt);
  handlePlayerActions(dt);
  updateAI(game.world, game.controlled, dt);
  updateBallPhysics(game.world, dt);
  resolvePossession(game.world, game.nowSeconds);
  resolveTackles(game.world, dt, game.nowSeconds);
  refreshControl();
  updateCrowd(game.crowd, game.nowSeconds);

  const scorer = checkGoal(game.world);
  if (scorer) onGoal(scorer);
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0);
  lastTimestamp = timestamp;
  game.nowSeconds += dt;
  update(dt);
  renderGame(ctx, game);
  clearEdgeTriggers();
  requestAnimationFrame(frame);
}

// ---- screenshot scenes ----------------------------------------------------
// ?shot= stages a real moment of the game and holds it still, the way the
// kit's starter does, so the screenshots are renders of the running game.

function stageShotScene(name) {
  const world = game.world;
  const ball = world.ball;
  const setClock = (minutes, seconds) => {
    game.clock.matchSeconds = minutes * 60 + seconds;
  };
  if (name === 'start') {
    game.phase = 'title';
    game.frozen = true;
    return;
  }
  if (name === 'play') {
    // A through-ball splitting the high line, mid-flight.
    game.phase = 'play';
    game.frozen = true;
    world.scoreHome = 1;
    world.scoreAway = 0;
    setClock(67, 24);
    game.clock.half = 2;
    resetForKickoff(world, HOME_TEAM);
    const carrier = world.homePlayers.find((p) => p.role === 'midfield');
    const runner = world.homePlayers.find((p) => p.role === 'forward');
    runner.x = 880;
    runner.y = 300;
    runner.runTarget = { x: 1010, y: 285 };
    carrier.x = 640;
    carrier.y = 400;
    ball.owner = null;
    ball.x = 800;
    ball.y = 335;
    ball.z = 14;
    ball.vx = 380;
    ball.vy = -40;
    ball.vz = 40;
    ball.lastTouch = carrier;
    ball.lastAction = 'through';
    ball.actionLabelUntil = 99999;
    ball.trail = [
      { x: 700, y: 360 }, { x: 725, y: 353 }, { x: 750, y: 347 },
      { x: 770, y: 342 }, { x: 785, y: 338 },
    ];
    const awayBack = world.awayPlayers.find((p) => p.role === 'defender');
    awayBack.x = 940;
    awayBack.y = 330;
    game.controlled = runner;
    return;
  }
  if (name === 'goal') {
    // The ball has just crossed the line; the crowd is on its feet.
    game.phase = 'goal';
    game.frozen = true;
    world.scoreHome = 2;
    world.scoreAway = 1;
    setClock(78, 41);
    game.clock.half = 2;
    resetForKickoff(world, HOME_TEAM);
    const scorer = world.homePlayers.find((p) => p.role === 'forward');
    scorer.x = 1085;
    scorer.y = 340;
    ball.owner = null;
    ball.x = PITCH.x + PITCH.w + 12;
    ball.y = 348;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.lastAction = null;
    const keeper = world.awayPlayers.find((p) => p.role === 'keeper');
    keeper.x = PITCH.x + PITCH.w - 40;
    keeper.y = 420;
    crowdCheer(game.crowd, 'home', game.nowSeconds);
    game.banner = { title: 'GOAL!', subtitle: 'Ember Row find the net — the street erupts', colour: '#ffdf9e' };
    game.controlled = scorer;
    return;
  }
  if (name === 'shot') {
    // A charged shot rising toward the top corner, power meter still glowing.
    game.phase = 'play';
    game.frozen = true;
    world.scoreHome = 0;
    world.scoreAway = 0;
    setClock(54, 10);
    game.clock.half = 2;
    resetForKickoff(world, HOME_TEAM);
    const shooter = world.homePlayers.find((p) => p.role === 'forward');
    shooter.x = 950;
    shooter.y = 430;
    shooter.facingX = 1;
    shooter.facingY = -0.4;
    const keeper = world.awayPlayers.find((p) => p.role === 'keeper');
    keeper.x = PITCH.x + PITCH.w - 30;
    keeper.y = 330;
    ball.owner = null;
    ball.x = 1060;
    ball.y = 330;
    ball.z = 42;
    ball.vx = 620;
    ball.vy = -160;
    ball.vz = 260;
    ball.lastTouch = shooter;
    ball.lastAction = 'shot';
    ball.actionLabelUntil = 99999;
    ball.trail = [
      { x: 990, y: 385 }, { x: 1010, y: 370 }, { x: 1030, y: 355 },
      { x: 1045, y: 342 },
    ];
    game.charge = 0.85;
    game.controlled = shooter;
    return;
  }
  if (name === 'end') {
    // The final whistle has gone: 90:00 on the clock, full-time on screen.
    game.phase = 'fulltime';
    game.frozen = true;
    world.scoreHome = 2;
    world.scoreAway = 1;
    game.clock.matchSeconds = 90 * 60;
    game.clock.half = 2;
    game.clock.fullTime = true;
    return;
  }
}

// ---- debug hook (for headless play-testing only) --------------------------
window.__ghd = {
  get state() {
    return {
      phase: game.phase,
      scoreHome: game.world.scoreHome,
      scoreAway: game.world.scoreAway,
      clockSeconds: Math.floor(game.clock.matchSeconds),
      fullTime: game.clock.fullTime,
      ball: { x: Math.round(game.world.ball.x), y: Math.round(game.world.ball.y), z: Math.round(game.world.ball.z), owner: game.world.ball.owner ? game.world.ball.owner.team.id : null },
      controlled: game.controlled ? game.controlled.role : null,
      charge: game.charge,
    };
  },
  startMatch,
  setClockSeconds(seconds) { game.clock.matchSeconds = seconds; },
  goalFor(teamId) { onGoal(teamId); },
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShotScene(shot);
requestAnimationFrame(frame);
