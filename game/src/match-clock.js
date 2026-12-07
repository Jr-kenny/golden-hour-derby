// Golden Hour Derby — the match clock: 90 minutes of golden-hour football,
// a half-time breather at 45:00, and a full-time whistle the match cannot pass.

import {
  MATCH_SECONDS_PER_REAL_SECOND,
  HALF_TIME_MATCH_SECONDS,
  FULL_TIME_MATCH_SECONDS,
} from './config.js';

export function createMatchClock() {
  return {
    matchSeconds: 0,
    half: 1,
    halfTimeShown: false,
    fullTime: false,
  };
}

// Advance the clock by real time. Returns 'half-time' once at 45:00 and
// 'full-time' once at 90:00, so the main loop can stage those moments.
export function advanceMatchClock(clock, dtSeconds) {
  if (clock.fullTime) return null;
  clock.matchSeconds += dtSeconds * MATCH_SECONDS_PER_REAL_SECOND;
  if (clock.matchSeconds >= FULL_TIME_MATCH_SECONDS) {
    clock.matchSeconds = FULL_TIME_MATCH_SECONDS;
    clock.fullTime = true;
    return 'full-time';
  }
  if (!clock.halfTimeShown && clock.matchSeconds >= HALF_TIME_MATCH_SECONDS) {
    clock.halfTimeShown = true;
    clock.half = 2;
    return 'half-time';
  }
  return null;
}

// "67:24" — minutes and seconds of the match so far.
export function formatMatchClock(clock) {
  const total = Math.floor(clock.matchSeconds);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function halfLabel(clock) {
  if (clock.fullTime) return 'FULL TIME';
  return clock.half === 1 ? '1st HALF' : '2nd HALF';
}

// A fresh match: the clock, the halves and the whistle all reset.
export function resetMatchClock(clock) {
  clock.matchSeconds = 0;
  clock.half = 1;
  clock.halfTimeShown = false;
  clock.fullTime = false;
}
