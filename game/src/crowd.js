// Golden Hour Derby — the crowd on the touchlines: neighbours on benches and
// crates who sway with the play, leap up when a goal goes in, and slump when
// their side concedes. The render file draws them; this file owns their mood.

import { PITCH, CHEER_SECONDS } from './config.js';

const CROWD_COLOURS = [
  '#e8b4a0', '#f2e6c9', '#c65d3b', '#7a9e7e', '#d9a441',
  '#8a6f4d', '#b5533c', '#e8dcc0', '#5d7a8a', '#d97b4f',
];

function makeFan(x, y, row) {
  return {
    x,
    y,
    row, // 'top' | 'bottom'
    colour: CROWD_COLOURS[Math.floor(Math.random() * CROWD_COLOURS.length)],
    height: 15 + Math.random() * 7,
    phase: Math.random() * Math.PI * 2, // idle sway offset
    excite: 0.4 + Math.random() * 0.6, // how wildly this fan celebrates
    standing: false,
  };
}

export function createCrowd() {
  const crowd = { fans: [], cheerUntil: 0, lastGoalTeam: null };
  const topY = 58;
  const bottomY = 668;
  for (let x = 130; x < 1160; x += 21) {
    crowd.fans.push(makeFan(x + (Math.random() * 8 - 4), topY + (Math.random() * 10 - 5), 'top'));
    crowd.fans.push(makeFan(x + (Math.random() * 8 - 4), topY + 26 + (Math.random() * 8 - 4), 'top'));
    crowd.fans.push(makeFan(x + (Math.random() * 8 - 4), bottomY + (Math.random() * 10 - 5), 'bottom'));
    crowd.fans.push(makeFan(x + (Math.random() * 8 - 4), bottomY - 26 + (Math.random() * 8 - 4), 'bottom'));
  }
  // A few fans lean on the fence at either end, behind the goals.
  for (let y = 210; y < 520; y += 26) {
    crowd.fans.push(makeFan(38 + (Math.random() * 6 - 3), y, 'left'));
    crowd.fans.push(makeFan(1242 + (Math.random() * 6 - 3), y, 'right'));
  }
  return crowd;
}

// A goal: the whole ground is on its feet until cheerUntil passes.
export function crowdCheer(crowd, teamId, nowSeconds) {
  crowd.cheerUntil = nowSeconds + CHEER_SECONDS;
  crowd.lastGoalTeam = teamId;
  for (const fan of crowd.fans) fan.standing = true;
}

// Each frame: settle the fans back down once the cheer has run its course.
export function updateCrowd(crowd, nowSeconds) {
  if (nowSeconds >= crowd.cheerUntil) {
    for (const fan of crowd.fans) fan.standing = false;
  }
}

// How high this fan is bouncing right now (0 when calm, up to ~10 when roaring).
export function fanBounce(fan, crowd, nowSeconds) {
  if (!fan.standing) return Math.sin(nowSeconds * 1.6 + fan.phase) * 1.2;
  const remaining = crowd.cheerUntil - nowSeconds;
  const energy = Math.max(0, remaining / CHEER_SECONDS);
  return Math.abs(Math.sin(nowSeconds * 9 + fan.phase)) * 9 * fan.excite * (0.4 + energy);
}
