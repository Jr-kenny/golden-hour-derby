// Golden Hour Derby — the match world: the two teams, the ball, kick-off
// positions and the score. This file owns state; the other files act on it.

import {
  PITCH, PITCH_CENTER_X, PITCH_CENTER_Y, PLAYER_RADIUS,
  HOME_TEAM, AWAY_TEAM,
} from './config.js';

let playerIdCounter = 0;

function makePlayer(team, role, homeX, homeY, number) {
  return {
    id: playerIdCounter++,
    team,
    role, // 'keeper' | 'defender' | 'midfield' | 'forward'
    number,
    x: homeX,
    y: homeY,
    homeX,
    homeY,
    vx: 0,
    vy: 0,
    facingX: team.attackDirection,
    facingY: 0,
    stamina: 100,
    sprinting: false,
    tackleCooldown: 0,
    tackleHold: 0, // seconds spent glued to the carrier: a tackle needs a wind-up
    runTarget: null, // a forward run a through-ball can find
    skin: team.skin[number % team.skin.length],
  };
}

// Formation spots, given as fractions across the pitch for the team attacking
// to the right (dir = 1). The away side mirrors them when it attacks left.
function formationSpots(team) {
  const dir = team.attackDirection;
  const cx = PITCH_CENTER_X;
  const cy = PITCH_CENTER_Y;
  const halfW = PITCH.w / 2;
  const halfH = PITCH.h / 2;
  const at = (fx, fy) => ({ x: cx + dir * fx * halfW, y: cy + fy * halfH });
  return [
    { role: 'keeper', ...at(-0.94, 0) },
    { role: 'defender', ...at(-0.52, -0.42) },
    { role: 'defender', ...at(-0.52, 0.42) },
    { role: 'midfield', ...at(-0.08, 0) },
    { role: 'forward', ...at(0.34, 0) },
  ];
}

export function createMatchWorld() {
  const world = {
    homePlayers: [],
    awayPlayers: [],
    ball: {
      x: PITCH_CENTER_X,
      y: PITCH_CENTER_Y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      owner: null, // the player dribbling it, or null when loose
      lastTouch: null,
      lastAction: null, // 'pass' | 'through' | 'shot' | null
      actionLabelUntil: 0,
      trail: [],
    },
    scoreHome: 0,
    scoreAway: 0,
    kickoffTeam: HOME_TEAM,
    protectUntil: 0, // tackles are off until this game-time: a new carrier gets a touch
    attackDirectionHome: 1,
  };
  const homeSpots = formationSpots(HOME_TEAM);
  const awaySpots = formationSpots(AWAY_TEAM);
  homeSpots.forEach((spot, i) => {
    world.homePlayers.push(makePlayer(HOME_TEAM, spot.role, spot.x, spot.y, i + 1));
  });
  awaySpots.forEach((spot, i) => {
    world.awayPlayers.push(makePlayer(AWAY_TEAM, spot.role, spot.x, spot.y, i + 1));
  });
  return world;
}

export function allPlayers(world) {
  return [...world.homePlayers, ...world.awayPlayers];
}

export function teamPlayers(world, team) {
  return team.id === 'home' ? world.homePlayers : world.awayPlayers;
}

export function opponentPlayers(world, team) {
  return team.id === 'home' ? world.awayPlayers : world.homePlayers;
}

// Put both teams on their spots and the ball on the centre spot, ready for the
// given team to kick off. The second half swaps which way each side attacks.
// The kicker gets a short shield after kick-off so the other side's forward
// cannot win it before the whistle has faded.
export function resetForKickoff(world, kickingTeam, nowSeconds = 0) {
  world.kickoffTeam = kickingTeam;
  world.protectUntil = nowSeconds + 1.5;
  const place = (players, team) => {
    const spots = formationSpots(team);
    players.forEach((player, i) => {
      player.x = spots[i].x;
      player.y = spots[i].y;
      player.homeX = spots[i].x;
      player.homeY = spots[i].y;
      player.vx = 0;
      player.vy = 0;
      player.facingX = team.attackDirection;
      player.facingY = 0;
      player.stamina = Math.max(player.stamina, 60);
      player.runTarget = null;
    });
  };
  place(world.homePlayers, HOME_TEAM);
  place(world.awayPlayers, AWAY_TEAM);
  const kicker = teamPlayers(world, kickingTeam).find((p) => p.role === 'forward');
  kicker.x = PITCH_CENTER_X - kickingTeam.attackDirection * 14;
  kicker.y = PITCH_CENTER_Y;
  world.ball.x = PITCH_CENTER_X;
  world.ball.y = PITCH_CENTER_Y;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = kicker;
  world.ball.lastTouch = kicker;
  world.ball.lastAction = null;
  world.ball.trail = [];
}

// A player is inside its own penalty box (used by the keeper's positioning).
export function insideOwnBox(player, team) {
  const dir = team.attackDirection;
  const boxFront = dir === 1
    ? PITCH.x + PITCH.w - 150
    : PITCH.x + 150;
  const inX = dir === 1 ? player.x > boxFront : player.x < boxFront;
  return inX && Math.abs(player.y - PITCH_CENTER_Y) < 132;
}

export { PLAYER_RADIUS };
