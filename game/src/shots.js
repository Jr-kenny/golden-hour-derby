// Golden Hour Derby — the ball: passing, through-balls that split a high line,
// charged rising shots, tackles, and the flight itself. Goals are decided here.

import {
  PITCH, PITCH_CENTER_X, PITCH_CENTER_Y, GOAL_MOUTH_HALF, CROSSBAR_HEIGHT,
  BALL_GRAVITY, BALL_BOUNCE, BALL_GROUND_FRICTION,
  PASS_SPEED, THROUGH_BALL_SPEED, THROUGH_BALL_LIFT,
  SHOT_BASE_SPEED, SHOT_CHARGE_SPEED, SHOT_BASE_LIFT, SHOT_CHARGE_LIFT,
  TACKLE_RANGE, POSSESSION_RANGE,
} from './config.js';
import { allPlayers, teamPlayers, opponentPlayers } from './world.js';
import { playKick } from './audio.js';

function leadTarget(player, seconds) {
  return { x: player.x + player.vx * seconds, y: player.y + player.vy * seconds };
}

// Pick the pass: the teammate best aligned with where the carrier is facing
// (or where the mouse points), weighted forward. A runner in behind the line
// outranks a safe sideways option, which is what makes it a through-ball.
export function choosePassTarget(world, passer, aimX, aimY) {
  const mates = teamPlayers(world, passer.team).filter((m) => m !== passer);
  const aimDx = aimX - passer.x;
  const aimDy = aimY - passer.y;
  const aimLen = Math.hypot(aimDx, aimDy) || 1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 20) continue;
    const alignment = (dx * aimDx + dy * aimDy) / (dist * aimLen);
    const forward = (dx * passer.team.attackDirection) / dist;
    let score = alignment * 2 + forward * 1.2 - dist / 900;
    if (mate.runTarget) score += 0.9; // the runner in behind is the brave ball
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// A pass on the ground, or a through-ball when the target is running in behind.
export function playPass(world, passer, aimX, aimY, nowSeconds) {
  const target = choosePassTarget(world, passer, aimX, aimY);
  if (!target) return false;
  const ball = world.ball;
  const isThrough = !!target.runTarget;
  const lead = isThrough
    ? { x: target.runTarget.x, y: target.runTarget.y }
    : leadTarget(target, 0.35);
  const dx = lead.x - ball.x;
  const dy = lead.y - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = isThrough ? THROUGH_BALL_SPEED : PASS_SPEED;
  ball.owner = null;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = isThrough ? THROUGH_BALL_LIFT : 55;
  ball.lastTouch = passer;
  ball.lastAction = isThrough ? 'through' : 'pass';
  ball.actionLabelUntil = nowSeconds + 1.4;
  playKick(isThrough);
  return true;
}

// A shot, charged from 0 (a daisy-cutter) to 1 (a rising rocket at the top corner).
// The aim is the far side of the goal from the shooter's position, nudged by the
// mouse when the player is aiming with it.
export function takeChargedShot(world, shooter, charge, mouseAim, nowSeconds) {
  const ball = world.ball;
  const dir = shooter.team.attackDirection;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const goalCentreY = PITCH_CENTER_Y;
  // Aim at the far post by default; the mouse drags the aim up or down the goal.
  const farPost = shooter.y < goalCentreY ? goalCentreY + GOAL_MOUTH_HALF - 10 : goalCentreY - GOAL_MOUTH_HALF + 10;
  const aimY = mouseAim
    ? Math.max(goalCentreY - GOAL_MOUTH_HALF + 6, Math.min(goalCentreY + GOAL_MOUTH_HALF - 6, mouseAim.y))
    : farPost;
  const dx = goalX - ball.x;
  const dy = aimY - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = SHOT_BASE_SPEED + SHOT_CHARGE_SPEED * charge;
  ball.owner = null;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = SHOT_BASE_LIFT + SHOT_CHARGE_LIFT * charge;
  ball.lastTouch = shooter;
  ball.lastAction = 'shot';
  ball.actionLabelUntil = nowSeconds + 1.6;
  playKick(true);
}

// The ball's flight: gravity pulls z down, the ground bounces it, rolling
// friction slows it, and the trail remembers where it has been.
export function updateBallPhysics(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner's feet.
    const owner = ball.owner;
    ball.x = owner.x + owner.facingX * 15;
    ball.y = owner.y + owner.facingY * 15;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.trail.length = 0;
    return;
  }
  ball.vz -= BALL_GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = -ball.vz * BALL_BOUNCE;
    if (Math.abs(ball.vz) < 40) ball.vz = 0;
  }
  if (ball.z === 0) {
    const drag = Math.max(0, 1 - BALL_GROUND_FRICTION * dt);
    ball.vx *= drag;
    ball.vy *= drag;
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 7) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }
  // The ball never leaves the neighbourhood: the fence bounces it back.
  if (ball.x < PITCH.x - 8) { ball.x = PITCH.x - 8; ball.vx = Math.abs(ball.vx) * 0.6; }
  if (ball.x > PITCH.x + PITCH.w + 8) { ball.x = PITCH.x + PITCH.w + 8; ball.vx = -Math.abs(ball.vx) * 0.6; }
  if (ball.y < PITCH.y - 8) { ball.y = PITCH.y - 8; ball.vy = Math.abs(ball.vy) * 0.6; }
  if (ball.y > PITCH.y + PITCH.h + 8) { ball.y = PITCH.y + PITCH.h + 8; ball.vy = -Math.abs(ball.vy) * 0.6; }
}

// A loose ball is claimed by the first player close enough to reach it.
// Whoever wins it gets a touch of protection, so the ball is not instantly
// won straight back.
export function resolvePossession(world, nowSeconds) {
  const ball = world.ball;
  if (ball.owner) return;
  if (Math.hypot(ball.vx, ball.vy) > 700) return; // too hot to trap
  for (const player of allPlayers(world)) {
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (dist < POSSESSION_RANGE && ball.z < 26) {
      ball.owner = player;
      ball.lastTouch = player;
      ball.trail.length = 0;
      world.protectUntil = nowSeconds + 1.2;
      return;
    }
  }
}

// A defender close behind the carrier can win it with a tackle, then needs a
// breath before the next one. No tackles while the carrier is protected, and a
// tackle needs a short wind-up glued to the carrier, so a dribbler always has
// a beat to pass or sprint away.
export function resolveTackles(world, dt, nowSeconds) {
  const ball = world.ball;
  if (!ball.owner) return null;
  const carrier = ball.owner;
  const foes = opponentPlayers(world, carrier.team);
  if (nowSeconds < world.protectUntil) {
    for (const foe of foes) foe.tackleHold = 0;
    return null;
  }
  for (const foe of foes) {
    foe.tackleCooldown = Math.max(0, foe.tackleCooldown - dt);
    const dist = Math.hypot(foe.x - ball.x, foe.y - ball.y);
    if (dist < TACKLE_RANGE) foe.tackleHold += dt;
    else foe.tackleHold = 0;
    if (foe.tackleCooldown > 0 || foe.tackleHold < 0.3) continue;
    ball.owner = foe;
    ball.lastTouch = foe;
    foe.tackleCooldown = 1.2;
    foe.tackleHold = 0;
    world.protectUntil = nowSeconds + 1.2;
    playKick(false);
    return foe;
  }
  return null;
}

// Has the ball crossed a goal line inside the posts and under the bar?
// Returns 'home' | 'away' | null for who scored.
export function checkGoal(world) {
  const ball = world.ball;
  if (ball.owner || ball.z > CROSSBAR_HEIGHT) return null;
  if (ball.x <= PITCH.x - 4 && Math.abs(ball.y - PITCH_CENTER_Y) < GOAL_MOUTH_HALF) return 'away';
  if (ball.x >= PITCH.x + PITCH.w + 4 && Math.abs(ball.y - PITCH_CENTER_Y) < GOAL_MOUTH_HALF) return 'home';
  return null;
}
