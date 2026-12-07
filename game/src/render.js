// Golden Hour Derby — everything the eye sees, drawn on one canvas: the
// golden-hour sky and the neighbourhood beyond the fence, the dusty ochre
// pitch with its chalk lines, the two goals, the crowd, the players and the
// ball, and the scoreboard, stamina bar and banners over the top.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PITCH, PITCH_CENTER_X, PITCH_CENTER_Y,
  GOAL_MOUTH_HALF, GOAL_DEPTH, SUN, SHADOW_DX, SHADOW_DY,
  HOME_TEAM, AWAY_TEAM, BALL_RADIUS,
} from './config.js';
import { formatMatchClock, halfLabel } from './match-clock.js';
import { fanBounce } from './crowd.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndStreet(ctx, nowSeconds) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#f7b267');
  sky.addColorStop(0.55, '#ee9a5f');
  sky.addColorStop(1, '#d97b4f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 300);
  // The low sun, hazed and huge, hanging over the left-hand houses.
  const glow = ctx.createRadialGradient(SUN.x, SUN.y, 6, SUN.x, SUN.y, 130);
  glow.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 205, 120, 0.55)');
  glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 420, 280);
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.r, 0, Math.PI * 2);
  ctx.fill();
  // Rooftops, water tanks and a mango tree along the top of the ground.
  ctx.fillStyle = '#8a5a3b';
  const roofs = [[60, 92, 150, 34], [250, 84, 120, 42], [420, 96, 170, 30], [640, 88, 140, 38], [830, 94, 160, 32], [1030, 86, 150, 40]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + w / 2, y - 18);
    ctx.lineTo(x + w + 8, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#6f4a2f';
  ctx.fillRect(1090, 62, 34, 24);
  ctx.fillStyle = '#5d7a3a';
  ctx.beginPath();
  ctx.arc(1180, 84, 30, 0, Math.PI * 2);
  ctx.arc(1140, 96, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f4a2f';
  ctx.fillRect(1158, 96, 8, 30);
  // The ground beyond the pitch: dry grass the match has worn bare.
  ctx.fillStyle = '#b98a52';
  ctx.fillRect(0, 122, CANVAS_WIDTH, CANVAS_HEIGHT - 122);
  ctx.fillStyle = '#a87c48';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % CANVAS_WIDTH;
    const y = 620 + ((i * 97) % 90);
    ctx.beginPath();
    ctx.ellipse(x, y, 60 + (i % 5) * 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  // Dusty ochre ground, striped by the mower, worn where the game lives.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c99a5e' : '#bd8f52';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.fillStyle = 'rgba(160, 120, 70, 0.25)';
  const patches = [[300, 300, 90, 26], [700, 420, 110, 30], [950, 240, 80, 24], [520, 480, 70, 20], [180, 420, 76, 22]];
  for (const [x, y, rx, ry] of patches) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Chalk lines: boundary, halfway, centre circle, boxes, spots, corners.
  ctx.strokeStyle = 'rgba(250, 240, 220, 0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH_CENTER_X, PITCH.y);
  ctx.lineTo(PITCH_CENTER_X, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(250, 240, 220, 0.92)';
  ctx.beginPath();
  ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
  ctx.fill();
  const box = (left) => {
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, PITCH_CENTER_Y - 132, 150, 264);
    const sx = left ? PITCH.x : PITCH.x + PITCH.w - 58;
    ctx.strokeRect(sx, PITCH_CENTER_Y - 76, 58, 152);
    const px = left ? PITCH.x + 108 : PITCH.x + PITCH.w - 108;
    ctx.beginPath();
    ctx.arc(px, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cyTop = PITCH.y;
    const cyBottom = PITCH.y + PITCH.h;
    ctx.beginPath();
    ctx.arc(left ? PITCH.x : PITCH.x + PITCH.w, cyTop, 18, left ? 0 : Math.PI / 2, left ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(left ? PITCH.x : PITCH.x + PITCH.w, cyBottom, 18, left ? -Math.PI / 2 : Math.PI, left ? 0 : Math.PI * 1.5);
    ctx.stroke();
  };
  box(true);
  box(false);
}

function drawGoal(ctx, left) {
  const lineX = left ? PITCH.x : PITCH.x + PITCH.w;
  const dir = left ? -1 : 1;
  const top = PITCH_CENTER_Y - GOAL_MOUTH_HALF;
  const bottom = PITCH_CENTER_Y + GOAL_MOUTH_HALF;
  // Net, sagging slightly, drawn behind the posts.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.16)';
  ctx.fillRect(Math.min(lineX, lineX + dir * GOAL_DEPTH), top, GOAL_DEPTH, GOAL_MOUTH_HALF * 2);
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(lineX + dir * (GOAL_DEPTH * i) / 4, top);
    ctx.lineTo(lineX + dir * (GOAL_DEPTH * i) / 4, bottom);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(lineX, top + (GOAL_MOUTH_HALF * 2 * i) / 5);
    ctx.lineTo(lineX + dir * GOAL_DEPTH, top + (GOAL_MOUTH_HALF * 2 * i) / 5);
    ctx.stroke();
  }
  // Posts and crossbar, bright white against the dust.
  ctx.strokeStyle = '#fdf6e3';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lineX, top - 6);
  ctx.lineTo(lineX, bottom + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lineX, top - 6);
  ctx.lineTo(lineX + dir * GOAL_DEPTH, top - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lineX, bottom + 6);
  ctx.lineTo(lineX + dir * GOAL_DEPTH, bottom + 6);
  ctx.stroke();
}

function drawFence(ctx) {
  ctx.strokeStyle = 'rgba(90, 60, 35, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PITCH.x - 14, PITCH.y - 14);
  ctx.lineTo(PITCH.x + PITCH.w + 14, PITCH.y - 14);
  ctx.moveTo(PITCH.x - 14, PITCH.y + PITCH.h + 14);
  ctx.lineTo(PITCH.x + PITCH.w + 14, PITCH.y + PITCH.h + 14);
  ctx.stroke();
  for (let x = PITCH.x - 14; x <= PITCH.x + PITCH.w + 14; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, PITCH.y - 14);
    ctx.lineTo(x, PITCH.y - 22);
    ctx.moveTo(x, PITCH.y + PITCH.h + 14);
    ctx.lineTo(x, PITCH.y + PITCH.h + 22);
    ctx.stroke();
  }
}

function drawCrowd(ctx, crowd, nowSeconds) {
  for (const fan of crowd.fans) {
    const bounce = fanBounce(fan, crowd, nowSeconds);
    const y = fan.y - bounce;
    // Long evening shadow.
    ctx.fillStyle = 'rgba(60, 35, 15, 0.18)';
    ctx.beginPath();
    ctx.ellipse(fan.x + 10, fan.y + 6, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body and head; standing fans throw both arms up.
    ctx.fillStyle = fan.colour;
    ctx.beginPath();
    ctx.arc(fan.x, y - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(fan.x - 5, y - 3, 10, fan.height);
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(fan.x, y - 11, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (fan.standing) {
      ctx.strokeStyle = fan.colour;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fan.x - 5, y - 2);
      ctx.lineTo(fan.x - 11, y - 16);
      ctx.moveTo(fan.x + 5, y - 2);
      ctx.lineTo(fan.x + 11, y - 16);
      ctx.stroke();
    }
  }
}

function drawLongShadow(ctx, x, y, z, radius) {
  const stretch = 1 + z * 0.02;
  ctx.fillStyle = 'rgba(70, 40, 15, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + SHADOW_DX * stretch, y + SHADOW_DY * stretch + 4, radius * 1.9, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, controlled, nowSeconds) {
  drawLongShadow(ctx, player.x, player.y, 0, 11);
  if (player === controlled) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    // Marker above the controlled player.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 30);
    ctx.lineTo(player.x - 6, player.y - 40);
    ctx.lineTo(player.x + 6, player.y - 40);
    ctx.closePath();
    ctx.fill();
    // Stamina bar above the controlled player's head.
    const w = 34;
    const ratio = Math.max(0, player.stamina / 100);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    roundRect(ctx, player.x - w / 2, player.y - 50, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = ratio > 0.4 ? '#7fc96b' : ratio > 0.18 ? '#e8b93c' : '#d95f43';
    roundRect(ctx, player.x - w / 2, player.y - 50, w * ratio, 5, 2.5);
    ctx.fill();
  }
  // Legs and boots, mid-stride.
  const stride = Math.sin(nowSeconds * 10 + player.id * 2.1) * 3;
  ctx.strokeStyle = '#2e2016';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(player.x - 3, player.y + 6);
  ctx.lineTo(player.x - 5 + stride, player.y + 13);
  ctx.moveTo(player.x + 3, player.y + 6);
  ctx.lineTo(player.x + 5 - stride, player.y + 13);
  ctx.stroke();
  // Shirt, shorts, head and number.
  ctx.fillStyle = player.team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + 7, 7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.team.id === 'home' ? '#f2e6c9' : '#4a3226';
  ctx.font = 'bold 10px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  // Facing tick, so a pass reads as aimed.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x + player.facingX * 12, player.y + player.facingY * 12);
  ctx.lineTo(player.x + player.facingX * 17, player.y + player.facingY * 17);
  ctx.stroke();
}

function drawBall(ctx, ball) {
  // Motion trail when it is travelling.
  for (let i = 0; i < ball.trail.length; i++) {
    const point = ball.trail[i];
    ctx.fillStyle = `rgba(255, 250, 235, ${0.12 + (i / ball.trail.length) * 0.25})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y - 4, BALL_RADIUS * (0.5 + (i / ball.trail.length) * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  const drawY = ball.y - ball.z;
  drawLongShadow(ctx, ball.x, ball.y, ball.z, BALL_RADIUS);
  ctx.fillStyle = '#fdf8ea';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(ball.x - 2, drawY - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3.5, drawY + 2.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 1, drawY - 4.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, world, clock) {
  const w = 430;
  const h = 52;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 10;
  ctx.fillStyle = 'rgba(28, 16, 8, 0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2e6c9';
  ctx.font = 'bold 21px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`${HOME_TEAM.short}  ${world.scoreHome} — ${world.scoreAway}  ${AWAY_TEAM.short}`, CANVAS_WIDTH / 2, y + 17);
  ctx.font = '15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#ffdf9e';
  ctx.fillText(`${formatMatchClock(clock)}   ·   ${halfLabel(clock)}`, CANVAS_WIDTH / 2, y + 39);
  // Team colour chips on the scoreboard ends.
  ctx.fillStyle = HOME_TEAM.shirt;
  roundRect(ctx, x + 10, y + 12, 16, 10, 3);
  ctx.fill();
  ctx.fillStyle = AWAY_TEAM.shirt;
  roundRect(ctx, x + w - 26, y + 12, 16, 10, 3);
  ctx.fill();
  ctx.strokeStyle = '#4a3226';
  ctx.lineWidth = 1;
  roundRect(ctx, x + w - 26, y + 12, 16, 10, 3);
  ctx.stroke();
}

function drawHud(ctx, controlled, charge, world) {
  // Stamina bar, bottom left, for the player in control.
  const x = 24;
  const y = CANVAS_HEIGHT - 58;
  ctx.fillStyle = 'rgba(28, 16, 8, 0.75)';
  roundRect(ctx, x, y, 220, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#f2e6c9';
  ctx.font = 'bold 11px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA', x + 12, y + 10);
  const ratio = Math.max(0, controlled.stamina / 100);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x + 12, y + 20, 196, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = ratio > 0.4 ? '#7fc96b' : ratio > 0.18 ? '#e8b93c' : '#d95f43';
  roundRect(ctx, x + 12, y + 20, 196 * ratio, 7, 3.5);
  ctx.fill();
  // Charged shot power, bottom centre, only while the shot is winding up.
  if (charge > 0) {
    const w = 260;
    const bx = (CANVAS_WIDTH - w) / 2;
    const by = CANVAS_HEIGHT - 52;
    ctx.fillStyle = 'rgba(28, 16, 8, 0.8)';
    roundRect(ctx, bx, by, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#f2e6c9';
    ctx.font = 'bold 11px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER', CANVAS_WIDTH / 2, by + 9);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, bx + 12, by + 17, w - 24, 7, 3.5);
    ctx.fill();
    const gradient = ctx.createLinearGradient(bx + 12, 0, bx + w - 12, 0);
    gradient.addColorStop(0, '#e8b93c');
    gradient.addColorStop(1, '#d95f43');
    ctx.fillStyle = gradient;
    roundRect(ctx, bx + 12, by + 17, (w - 24) * Math.min(1, charge), 7, 3.5);
    ctx.fill();
  }
  // Controls, bottom right.
  ctx.fillStyle = 'rgba(28, 16, 8, 0.6)';
  roundRect(ctx, CANVAS_WIDTH - 400, CANVAS_HEIGHT - 40, 376, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f2e6c9';
  ctx.font = '11px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · Shift sprint · Space pass · K shoot · click to pass', CANVAS_WIDTH - 212, CANVAS_HEIGHT - 27);
}

function drawActionLabel(ctx, ball, nowSeconds) {
  if (!ball.lastAction || nowSeconds > ball.actionLabelUntil) return;
  const labels = {
    through: 'THROUGH BALL!',
    shot: 'RISING SHOT!',
    pass: 'PASS',
  };
  const text = labels[ball.lastAction];
  if (!text) return;
  const y = ball.y - ball.z - 34;
  ctx.font = 'bold 17px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width + 22;
  ctx.fillStyle = ball.lastAction === 'shot' ? 'rgba(217, 95, 67, 0.92)' : 'rgba(28, 16, 8, 0.85)';
  roundRect(ctx, ball.x - width / 2, y - 13, width, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#fff6df';
  ctx.fillText(text, ball.x, y + 1);
}

function drawBanner(ctx, title, subtitle, colour) {
  ctx.fillStyle = 'rgba(28, 16, 8, 0.55)';
  ctx.fillRect(0, 250, CANVAS_WIDTH, 150);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.font = 'bold 64px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(title, CANVAS_WIDTH / 2, 305);
  ctx.fillStyle = '#f2e6c9';
  ctx.font = '20px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(subtitle, CANVAS_WIDTH / 2, 355);
}

function drawTitleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(28, 16, 8, 0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffdf9e';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('A NEIGHBOURHOOD GAME AT DUSK', CANVAS_WIDTH / 2, 168);
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 72px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('GOLDEN HOUR DERBY', CANVAS_WIDTH / 2, 228);
  ctx.font = '24px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#f2e6c9';
  ctx.fillText(`${HOME_TEAM.name}  vs  ${AWAY_TEAM.name}`, CANVAS_WIDTH / 2, 282);
  ctx.font = '16px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('5-a-side · 90 minutes · first to the final whistle wins the street', CANVAS_WIDTH / 2, 316);
  ctx.fillStyle = '#c65d3b';
  roundRect(ctx, CANVAS_WIDTH / 2 - 150, 350, 300, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('KICK OFF', CANVAS_WIDTH / 2, 377);
  ctx.fillStyle = '#f2e6c9';
  ctx.font = '15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('WASD / arrows to move · Shift to sprint · Space to pass · hold K to charge a shot · click the pitch to pass there', CANVAS_WIDTH / 2, 432);
  ctx.fillText('Stamina runs out if you sprint everywhere — shape the move, then strike.', CANVAS_WIDTH / 2, 458);
}

function drawFullTimeScreen(ctx, world, clock) {
  ctx.fillStyle = 'rgba(28, 16, 8, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffdf9e';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('THE WHISTLE GOES AT 90:00', CANVAS_WIDTH / 2, 200);
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 68px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 258);
  ctx.font = 'bold 40px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#f2e6c9';
  ctx.fillText(`${HOME_TEAM.name} ${world.scoreHome} — ${world.scoreAway} ${AWAY_TEAM.name}`, CANVAS_WIDTH / 2, 322);
  const winner = world.scoreHome > world.scoreAway
    ? `${HOME_TEAM.name} take the street!`
    : world.scoreAway > world.scoreHome
      ? `${AWAY_TEAM.name} take the street!`
      : 'Dead level — the street keeps its bragging rights.';
  ctx.font = '20px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#ffdf9e';
  ctx.fillText(winner, CANVAS_WIDTH / 2, 368);
  ctx.fillStyle = '#c65d3b';
  roundRect(ctx, CANVAS_WIDTH / 2 - 170, 400, 340, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#fff6df';
  ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('PLAY AGAIN  (R)', CANVAS_WIDTH / 2, 426);
}

// The whole frame, in draw order: sky, pitch, goals, crowd, players, ball,
// then the scoreboard, the HUD and whatever banner the moment needs.
export function renderGame(ctx, game) {
  const { world, crowd, clock, controlled, charge, phase, banner, nowSeconds } = game;
  drawSkyAndStreet(ctx, nowSeconds);
  drawPitch(ctx);
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  drawFence(ctx);
  drawCrowd(ctx, crowd, nowSeconds);
  const players = [...world.homePlayers, ...world.awayPlayers].sort((a, b) => a.y - b.y);
  for (const player of players) drawPlayer(ctx, player, controlled, nowSeconds);
  drawBall(ctx, world.ball);
  drawActionLabel(ctx, world.ball, nowSeconds);
  drawScoreboard(ctx, world, clock);
  if (phase === 'play' || phase === 'goal') drawHud(ctx, controlled, charge, world);
  if (phase === 'title') drawTitleScreen(ctx, world);
  else if (phase === 'fulltime') drawFullTimeScreen(ctx, world, clock);
  else if (banner) drawBanner(ctx, banner.title, banner.subtitle, banner.colour);
}
