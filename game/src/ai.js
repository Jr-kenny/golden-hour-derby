// Golden Hour Derby — the brains off the ball: teammates spreading out and
// making forward runs, opponents pressing the carrier, and both keepers reading
// the play. The human's controlled player is never steered by this file.

import {
  PITCH, PITCH_CENTER_X, PITCH_CENTER_Y, WALK_SPEED, SPRINT_SPEED,
  PRESS_RANGE, MARK_SPOT_PULL, GOALKEEPER_LINE, SAVE_REACH,
} from './config.js';
import { allPlayers, teamPlayers, opponentPlayers } from './world.js';

function clampToPitch(player) {
  player.x = Math.max(PITCH.x + 12, Math.min(PITCH.x + PITCH.w - 12, player.x));
  player.y = Math.max(PITCH.y + 12, Math.min(PITCH.y + PITCH.h - 12, player.y));
}

function moveToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.facingX = dx / dist;
  player.facingY = dy / dist;
}

// Where a player stands when its team does not have the ball: its formation
// spot, pulled goal-side of the ball so the shape stays compact.
function defensiveSpot(player, ball) {
  const pull = MARK_SPOT_PULL;
  return {
    x: player.homeX + (ball.x - player.homeX) * pull * 0.45,
    y: player.homeY + (ball.y - player.homeY) * pull * 0.45,
  };
}

// Where a player stands when its team has the ball: its spot pushed up the
// pitch, widened so a pass always has somewhere to go.
function attackingSpot(player, ball, team) {
  const dir = team.attackDirection;
  return {
    x: player.homeX + dir * 70 + (ball.x - player.homeX) * 0.25,
    y: player.homeY + (ball.y - player.homeY) * 0.3,
  };
}

function steerKeeper(keeper, world, ball, dt) {
  const team = keeper.team;
  const dir = team.attackDirection;
  // The keeper lives on its own goal line, shuffling with the ball.
  const lineX = dir === 1
    ? PITCH.x + GOALKEEPER_LINE
    : PITCH.x + PITCH.w - GOALKEEPER_LINE;
  let targetY = PITCH_CENTER_Y + (ball.y - PITCH_CENTER_Y) * 0.42;
  targetY = Math.max(PITCH_CENTER_Y - 52, Math.min(PITCH_CENTER_Y + 52, targetY));
  let speed = WALK_SPEED * 0.9;
  // A shot is coming at this goal: dive for where the ball will cross the line.
  if (ball.lastAction === 'shot' && !ball.owner) {
    const goalX = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
    const towardGoal = (goalX - ball.x) * ball.vx > 0;
    if (towardGoal) {
      const timeToLine = Math.abs((goalX - ball.x) / (ball.vx || 1));
      const crossY = ball.y + ball.vy * timeToLine;
      if (Math.abs(crossY - PITCH_CENTER_Y) < SAVE_REACH + 30) {
        targetY = Math.max(PITCH_CENTER_Y - 56, Math.min(PITCH_CENTER_Y + 56, crossY));
        speed = SPRINT_SPEED;
      }
    }
  }
  moveToward(keeper, lineX, targetY, speed, dt);
  clampToPitch(keeper);
}

function steerOutfield(player, world, ball, controlled, dt) {
  const team = player.team;
  const mates = teamPlayers(world, team);
  const myTeamHasBall = ball.owner && ball.owner.team.id === team.id;
  const iAmCarrier = ball.owner === player;

  if (iAmCarrier || player === controlled) return; // human or carrier: not ours

  if (myTeamHasBall) {
    if (player.role === 'forward') {
      // The forward makes a run in behind the high line — the through-ball target.
      const dir = team.attackDirection;
      const carrier = ball.owner;
      const runX = carrier.x + dir * 260;
      const runY = PITCH_CENTER_Y + (player.homeY - PITCH_CENTER_Y) * 1.6;
      player.runTarget = { x: runX, y: runY };
      moveToward(player, runX, runY, SPRINT_SPEED * 0.85, dt);
    } else {
      player.runTarget = null;
      const spot = attackingSpot(player, ball, team);
      moveToward(player, spot.x, spot.y, WALK_SPEED * 0.85, dt);
    }
  } else {
    player.runTarget = null;
    // The two closest outfielders press the carrier; the rest hold their shape.
    const foes = mates.filter((m) => m.role !== 'keeper' && m !== controlled);
    const sorted = [...foes].sort((a, b) => {
      const da = Math.hypot(a.x - ball.x, a.y - ball.y);
      const db = Math.hypot(b.x - ball.x, b.y - ball.y);
      return da - db;
    });
    const pressing = sorted.slice(0, 2);
    if (pressing.includes(player) && ball.owner) {
      const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
      const speed = dist < PRESS_RANGE ? SPRINT_SPEED * 0.85 : WALK_SPEED;
      moveToward(player, ball.x, ball.y, speed, dt);
    } else {
      const spot = defensiveSpot(player, ball);
      moveToward(player, spot.x, spot.y, WALK_SPEED * 0.8, dt);
    }
  }
  clampToPitch(player);
}

// Steer every player the human is not controlling.
export function updateAI(world, controlled, dt) {
  for (const player of allPlayers(world)) {
    if (player === controlled) continue;
    if (player.role === 'keeper') steerKeeper(player, world, world.ball, dt);
    else steerOutfield(player, world, world.ball, controlled, dt);
  }
}

// The nearest player on a team to a point — how control switches hands.
export function nearestPlayerTo(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    const dist = Math.hypot(player.x - x, player.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

// Who should control the ball next: the carrier when we have it, otherwise the
// closest player to the ball.
export function pickControlledPlayer(world, team) {
  const ball = world.ball;
  if (ball.owner && ball.owner.team.id === team.id) return ball.owner;
  return nearestPlayerTo(teamPlayers(world, team), ball.x, ball.y);
}

export { opponentPlayers };
