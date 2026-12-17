// Twin Harbors — a spot-the-difference game in three pictures.
// Two near-identical procedurally painted scenes sit side by side; the right
// one hides a handful of planted changes. Click (or magnifier + Enter) a
// change in either picture to ring it on both. Wrong guesses cost time and
// points, hints pulse around a hiding place, and finishing all three
// pictures earns a star rating. Everything is vanilla canvas + WebAudio:
// no libraries, no network, deterministic from ?seed=.

import { buildLevel, drawPanel } from './scenes.js';
import { PANEL_W, PANEL_H, rr, circ } from './art.js';
import * as sfx from './audio.js';

const W = 1280;
const H = 720;
const PANELS = [
  { x: 24, y: 108, label: 'ORIGINAL' },
  { x: 656, y: 108, label: 'THE TWIN' },
];
const HIT_SLACK = 8;

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = params.has('seed')
  ? Number(params.get('seed')) || 7
  : Math.floor(Math.random() * 100000) + 1;

// ------------------------------------------------------------------- state
const S = {
  mode: 'title', // title | playing | paused | levelComplete | gameComplete
  levelIndex: 0,
  level: null,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  scoreAtLevelStart: 0,
  levelTime: 0,
  totalTime: 0,
  mistakes: 0,
  levelMistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  combo: 0,
  lastFindAt: -99,
  hint: null, // {diff, until}
  wrongMarks: [], // {x, y, panel, at} in panel coords
  floaters: [], // {x, y, text, color, at} in screen coords
  particles: [],
  confetti: [],
  shakeUntil: 0,
  message: '',
  messageUntil: 0,
  cursor: { x: 330, y: 360, visible: false, keyboard: false },
  animT: 0,
  lastLevelBonus: 0,
  stars: 0,
};
let buttons = [];

function remaining() { return S.level.diffs.length - S.found.size; }
function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function say(text, dur = 3.2) {
  S.message = text;
  S.messageUntil = S.animT + dur;
}

function startLevel(index, keepScore = true) {
  S.levelIndex = index;
  S.level = buildLevel(index, seed);
  S.found = new Set();
  S.foundAt = new Map();
  S.levelTime = 0;
  S.levelMistakes = 0;
  S.hintsLeft = 3;
  S.combo = 0;
  S.hint = null;
  S.wrongMarks = [];
  S.floaters = [];
  S.particles = [];
  if (!keepScore) { S.score = 0; S.totalTime = 0; S.mistakes = 0; S.hintsUsed = 0; }
  S.scoreAtLevelStart = S.score;
  S.mode = 'playing';
  say(`${S.level.scene.name} — find ${S.level.diffs.length} differences!`, 4);
}

function startGame() {
  sfx.sfxClick();
  startLevel(0, false);
}

// -------------------------------------------------------------- gameplay
function burst(x, y, colors, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 130;
    S.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.9 + Math.random() * 0.5, at: S.animT,
      color: colors[i % colors.length], r: 2 + Math.random() * 3,
    });
  }
}

function markAt(panelIndex, px, py) {
  if (S.mode !== 'playing') return;
  const diffs = S.level.diffs;
  // Already-found ring: gentle nudge, no penalty.
  for (const d of diffs) {
    if (S.found.has(d.id) && Math.hypot(px - d.cx, py - d.cy) <= d.r + HIT_SLACK) {
      say('Already ringed — keep looking!');
      return;
    }
  }
  let best = null;
  let bestDist = Infinity;
  for (const d of diffs) {
    if (S.found.has(d.id)) continue;
    const dist = Math.hypot(px - d.cx, py - d.cy);
    if (dist <= d.r + HIT_SLACK && dist < bestDist) { best = d; bestDist = dist; }
  }
  const panel = PANELS[panelIndex];
  if (best) {
    S.found.add(best.id);
    S.foundAt.set(best.id, S.animT);
    const chained = S.animT - S.lastFindAt < 9;
    S.combo = chained ? S.combo + 1 : 0;
    S.lastFindAt = S.animT;
    const gained = 100 + S.combo * 25;
    S.score += gained;
    if (S.hint && S.hint.diff.id === best.id) S.hint = null;
    sfx.sfxFound(S.combo);
    burst(panel.x + best.cx, panel.y + best.cy, ['#ffd76e', '#7be0a3', '#ffffff', '#f2a7b8']);
    S.floaters.push({
      x: panel.x + best.cx, y: panel.y + best.cy - 34,
      text: S.combo > 0 ? `+${gained}  combo x${S.combo + 1}` : `+${gained}`,
      color: '#ffe9a8', at: S.animT,
    });
    if (remaining() === 0) completeLevel();
    else say(`Found: ${best.label} — ${remaining()} to go.`);
  } else {
    S.mistakes += 1;
    S.levelMistakes += 1;
    S.combo = 0;
    S.score = Math.max(0, S.score - 25);
    S.levelTime += 5;
    S.shakeUntil = S.animT + 0.32;
    S.wrongMarks.push({ x: px, y: py, at: S.animT });
    S.floaters.push({
      x: panel.x + px, y: panel.y + py - 26,
      text: '+5s  −25', color: '#ff9d9d', at: S.animT,
    });
    sfx.sfxWrong();
    say('Not there — that costs 5 seconds.');
  }
}

function useHint() {
  if (S.mode !== 'playing') return;
  if (S.hintsLeft <= 0) { say('No hints left in this picture.'); sfx.sfxWrong(); return; }
  const unfound = S.level.diffs.filter((d) => !S.found.has(d.id));
  if (!unfound.length) return;
  const diff = unfound[Math.floor(Math.random() * unfound.length)];
  S.hintsLeft -= 1;
  S.hintsUsed += 1;
  S.score = Math.max(0, S.score - 50);
  S.hint = { diff, until: S.animT + 2.8 };
  sfx.sfxHint();
  say('The rings pulse around one hiding place… (−50)');
}

function completeLevel() {
  const bonus = Math.max(0, Math.round((S.level.scene.par - S.levelTime) * 2));
  S.lastLevelBonus = bonus;
  S.score += bonus;
  S.totalTime += S.levelTime;
  const last = S.levelIndex >= 2;
  if (last) {
    const flawless = S.mistakes === 0 && S.hintsUsed === 0;
    S.stars = flawless ? 3 : (S.mistakes <= 4 && S.hintsUsed <= 3 ? 2 : 1);
    if (S.score >= 2600 && S.stars < 3) S.stars = Math.min(3, S.stars + 1);
    S.mode = 'gameComplete';
    sfx.sfxWin(true);
    launchConfetti(160);
    say('All three pictures solved!');
  } else {
    S.mode = 'levelComplete';
    sfx.sfxWin(false);
    launchConfetti(80);
  }
}

function launchConfetti(n) {
  const colors = ['#ffd76e', '#e85d75', '#4a90b8', '#3f9d8c', '#b388eb', '#ffffff'];
  for (let i = 0; i < n; i++) {
    S.confetti.push({
      x: Math.random() * W, y: -20 - Math.random() * 240,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 7,
      color: colors[i % colors.length], at: S.animT,
    });
  }
}

function togglePause() {
  if (S.mode === 'playing') { S.mode = 'paused'; sfx.sfxClick(); }
  else if (S.mode === 'paused') { S.mode = 'playing'; sfx.sfxClick(); }
}
function restartLevel() {
  if (S.mode === 'title' || S.mode === 'gameComplete') { startGame(); return; }
  S.score = S.scoreAtLevelStart;
  const idx = S.levelIndex;
  startLevel(idx, true);
  S.score = S.scoreAtLevelStart;
  sfx.sfxClick();
  say('Picture reset — same hiding places, fresh clock.');
}
function toggleMute() {
  sfx.setMuted(!sfx.isMuted());
  say(sfx.isMuted() ? 'Sound off.' : 'Sound on.');
  if (!sfx.isMuted()) sfx.sfxClick();
}

// ---------------------------------------------------------------- drawing
function panelAt(x, y) {
  for (let i = 0; i < 2; i++) {
    const p = PANELS[i];
    if (x >= p.x && x < p.x + PANEL_W && y >= p.y && y < p.y + PANEL_H) return i;
  }
  return -1;
}

function drawMarkers(panel) {
  for (const d of S.level.diffs) {
    if (!S.found.has(d.id)) continue;
    const age = S.animT - (S.foundAt.get(d.id) ?? -10);
    const pop = age < 0.35 ? 1 + Math.sin((age / 0.35) * Math.PI) * 0.35 : 1;
    const r = Math.max(25, d.r * 0.74) * pop;
    g.save();
    g.translate(panel.x + d.cx, panel.y + d.cy);
    g.strokeStyle = 'rgba(20,60,40,0.55)';
    g.lineWidth = 7;
    circ(g, 0, 1.5, r); g.stroke();
    g.strokeStyle = '#2ee59d';
    g.lineWidth = 4.4;
    circ(g, 0, 0, r); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.8;
    circ(g, 0, 0, r - 4.4); g.stroke();
    // check badge
    const bx = r * 0.72, by = -r * 0.72;
    g.fillStyle = '#1d9d74';
    circ(g, bx, by, 12); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 2.4; circ(g, bx, by, 12); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(bx - 5.5, by + 0.5); g.lineTo(bx - 1.5, by + 4.5); g.lineTo(bx + 6, by - 4.5);
    g.stroke();
    g.restore();
  }
  // hint pulse on both panels
  if (S.hint && S.animT < S.hint.until) {
    const d = S.hint.diff;
    const phase = shotMode ? 0.45 : (S.animT * 0.9) % 1;
    for (const rr2 of [46 + phase * 30, 46 + ((phase + 0.5) % 1) * 30]) {
      g.strokeStyle = `rgba(255,205,80,${0.95 - (rr2 - 46) / 34})`;
      g.lineWidth = 4.5;
      circ(g, panel.x + d.cx, panel.y + d.cy, rr2); g.stroke();
    }
    g.strokeStyle = '#ffcd50'; g.lineWidth = 3;
    circ(g, panel.x + d.cx, panel.y + d.cy, 42); g.stroke();
    g.fillStyle = '#ffcd50';
    g.font = 'bold 24px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', panel.x + d.cx, panel.y + d.cy - 58);
  }
  // wrong-guess X marks, mirrored on both panels
  S.wrongMarks = S.wrongMarks.filter((m) => S.animT - m.at < 0.75);
  for (const m of S.wrongMarks) {
    const age = S.animT - m.at;
    const a = 1 - age / 0.75;
    const r = 15 + age * 10;
    g.strokeStyle = `rgba(230,60,70,${a})`;
    g.lineWidth = 5.5; g.lineCap = 'round';
    const cx = panel.x + m.x, cy = panel.y + m.y;
    g.beginPath();
    g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r);
    g.moveTo(cx + r, cy - r); g.lineTo(cx - r, cy + r);
    g.stroke();
    g.strokeStyle = `rgba(230,60,70,${a * 0.6})`; g.lineWidth = 3;
    circ(g, cx, cy, r + 9); g.stroke();
  }
}

function drawPanelFrame(panel, items, shakeX) {
  const x = panel.x + shakeX, y = panel.y;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.5)';
  g.shadowBlur = 22;
  g.shadowOffsetY = 8;
  g.fillStyle = '#0d1526';
  rr(g, x - 5, y - 5, PANEL_W + 10, PANEL_H + 10, 16); g.fill();
  g.restore();
  g.save();
  rr(g, x, y, PANEL_W, PANEL_H, 11); g.clip();
  g.translate(x, y);
  drawPanel(g, S.level, items, S.animT);
  g.restore();
  g.save();
  rr(g, x, y, PANEL_W, PANEL_H, 11); g.clip();
  drawMarkers({ x, y });
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 2;
  rr(g, x, y, PANEL_W, PANEL_H, 11); g.stroke();
  // label chip
  g.font = 'bold 12.5px "Segoe UI", Arial, sans-serif';
  const tw = g.measureText(panel.label).width + 22;
  g.fillStyle = 'rgba(13,21,38,0.78)';
  rr(g, x + 12, y + 12, tw, 24, 12); g.fill();
  g.strokeStyle = 'rgba(255,215,110,0.65)'; g.lineWidth = 1.4;
  rr(g, x + 12, y + 12, tw, 24, 12); g.stroke();
  g.fillStyle = '#ffe9a8';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(panel.label, x + 12 + tw / 2, y + 24.5);
}

function drawButton(x, y, w, h, label, action, opts = {}) {
  const hover = S.cursor.visible
    && S.cursor.x >= x && S.cursor.x <= x + w
    && S.cursor.y >= y && S.cursor.y <= y + h;
  g.save();
  if (opts.primary) {
    const grad = g.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, hover ? '#ffd76e' : '#f2c94c');
    grad.addColorStop(1, hover ? '#f2b63c' : '#e0a52e');
    g.fillStyle = grad;
  } else {
    g.fillStyle = opts.disabled ? 'rgba(38,52,80,0.55)' : (hover ? '#31456e' : '#24365c');
  }
  rr(g, x, y, w, h, 11); g.fill();
  g.strokeStyle = opts.primary ? 'rgba(120,80,10,0.6)' : 'rgba(255,255,255,0.22)';
  g.lineWidth = 1.6;
  rr(g, x, y, w, h, 11); g.stroke();
  g.fillStyle = opts.primary ? '#4a3205' : (opts.disabled ? '#7d8fae' : '#eef2f8');
  g.font = `bold ${opts.fontSize || 16.5}px "Segoe UI", Arial, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, x + w / 2, y + h / 2 + 1);
  g.restore();
  if (!opts.disabled) buttons.push({ x, y, w, h, action });
}

function statBlock(x, label, value, align = 'right') {
  g.textAlign = align; g.textBaseline = 'alphabetic';
  g.fillStyle = '#8fa5c4';
  g.font = 'bold 11.5px "Segoe UI", Arial, sans-serif';
  g.fillText(label, x, 34);
  g.fillStyle = '#f4f7fc';
  g.font = 'bold 27px "Segoe UI", Arial, sans-serif';
  g.fillText(value, x, 66);
}

function drawHud() {
  const grad = g.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, '#1c2c4e');
  grad.addColorStop(1, '#141f38');
  g.fillStyle = grad; g.fillRect(0, 0, W, 96);
  g.fillStyle = 'rgba(255,215,110,0.5)'; g.fillRect(0, 95, W, 1.6);

  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 25px Georgia, serif';
  g.fillText('Twin Harbors', 26, 42);
  g.fillStyle = '#aebfd9';
  g.font = '15px "Segoe UI", Arial, sans-serif';
  g.fillText(
    `Picture ${S.levelIndex + 1} of 3 · ${S.level.scene.name}`,
    26, 68,
  );

  // remaining counter — the heart of the HUD
  const rem = remaining();
  const total = S.level.diffs.length;
  const pillW = 300, pillX = W / 2 - pillW / 2;
  g.fillStyle = 'rgba(10,17,32,0.72)';
  rr(g, pillX, 14, pillW, 68, 16); g.fill();
  g.strokeStyle = rem === 0 ? '#2ee59d' : 'rgba(255,215,110,0.75)';
  g.lineWidth = 2;
  rr(g, pillX, 14, pillW, 68, 16); g.stroke();
  g.textAlign = 'center';
  g.fillStyle = rem === 0 ? '#2ee59d' : '#ffd76e';
  g.font = 'bold 31px "Segoe UI", Arial, sans-serif';
  g.fillText(
    rem === 0 ? 'All found!' : `${rem} difference${rem === 1 ? '' : 's'} left`,
    W / 2, 50,
  );
  // found dots
  const dotGap = 24;
  const dotsX = W / 2 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    const dx = dotsX + i * dotGap;
    if (i < S.found.size) {
      g.fillStyle = '#2ee59d'; circ(g, dx, 68, 6.5); g.fill();
      g.strokeStyle = '#0d2b1e'; g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(dx - 3, 68); g.lineTo(dx - 0.8, 70.4); g.lineTo(dx + 3.4, 65.4);
      g.stroke();
    } else {
      g.strokeStyle = '#7d8fae'; g.lineWidth = 2;
      circ(g, dx, 68, 6.5); g.stroke();
    }
  }

  statBlock(1010, 'SCORE', String(S.score));
  statBlock(1136, 'TIME', fmtTime(S.levelTime));
  statBlock(1254, 'MISTAKES', String(S.levelMistakes));
}

function drawBottomBar() {
  const y = 624;
  const hintLabel = `Hint (H) · ${S.hintsLeft} left`;
  drawButton(24, y, 172, 46, hintLabel, useHint, { disabled: S.hintsLeft <= 0 || S.mode !== 'playing' });
  drawButton(208, y, 128, 46, S.mode === 'paused' ? 'Resume (P)' : 'Pause (P)', togglePause);
  drawButton(348, y, 140, 46, 'Restart (R)', restartLevel);
  drawButton(500, y, 118, 46, sfx.isMuted() ? 'Sound: off' : 'Sound: on', toggleMute);

  // message / feedback line
  g.textAlign = 'left'; g.textBaseline = 'middle';
  if (S.message && S.animT < S.messageUntil) {
    g.fillStyle = '#d7e3f5';
    g.font = '600 17px "Segoe UI", Arial, sans-serif';
    g.fillText(S.message, 642, y + 16);
  }
  g.fillStyle = '#8fa5c4';
  g.font = '14px "Segoe UI", Arial, sans-serif';
  g.fillText(
    S.combo > 0 ? `Combo x${S.combo + 1} — keep the streak!` : 'Click a change in either picture. Wrong guesses cost +5s.',
    642, y + 40,
  );
}

function drawMagnifier() {
  if (!S.cursor.visible || S.mode !== 'playing') return;
  const { x, y } = S.cursor;
  if (panelAt(x, y) < 0) return;
  g.save();
  g.strokeStyle = 'rgba(10,17,32,0.65)';
  g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + 19, y + 19); g.lineTo(x + 38, y + 38); g.stroke();
  g.strokeStyle = '#8a5a33'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(x + 19, y + 19); g.lineTo(x + 38, y + 38); g.stroke();
  g.fillStyle = 'rgba(200,230,255,0.14)';
  circ(g, x, y, 27); g.fill();
  g.strokeStyle = '#ffd76e'; g.lineWidth = 4;
  circ(g, x, y, 27); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.8;
  circ(g, x, y, 23.5); g.stroke();
  g.strokeStyle = 'rgba(255,215,110,0.95)'; g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(x - 9, y); g.lineTo(x - 3, y);
  g.moveTo(x + 3, y); g.lineTo(x + 9, y);
  g.moveTo(x, y - 9); g.lineTo(x, y - 3);
  g.moveTo(x, y + 3); g.lineTo(x, y + 9);
  g.stroke();
  g.fillStyle = '#ffd76e'; circ(g, x, y, 2); g.fill();
  g.restore();
}

function drawFloatersAndParticles(dt) {
  S.floaters = S.floaters.filter((f) => S.animT - f.at < 1.25);
  for (const f of S.floaters) {
    const age = S.animT - f.at;
    g.globalAlpha = Math.max(0, 1 - age / 1.25);
    g.fillStyle = f.color;
    g.font = 'bold 21px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeStyle = 'rgba(10,17,32,0.75)'; g.lineWidth = 4;
    const y = f.y - age * 44;
    g.strokeText(f.text, f.x, y);
    g.fillText(f.text, f.x, y);
  }
  g.globalAlpha = 1;
  S.particles = S.particles.filter((p) => S.animT - p.at < p.life);
  for (const p of S.particles) {
    const age = S.animT - p.at;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 190 * age * age;
    g.globalAlpha = Math.max(0, 1 - age / p.life);
    g.fillStyle = p.color;
    circ(g, x, y, p.r); g.fill();
  }
  g.globalAlpha = 1;
  // confetti
  S.confetti = S.confetti.filter((c) => c.y < H + 30);
  for (const c of S.confetti) {
    if (!shotMode) {
      c.x += c.vx * dt + Math.sin(S.animT * 3 + c.rot) * 0.7;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    }
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.rot);
    g.fillStyle = c.color;
    g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    g.restore();
  }
}

function overlayCard(w, h) {
  g.fillStyle = 'rgba(8,13,26,0.62)';
  g.fillRect(0, 96, W, H - 96);
  const x = W / 2 - w / 2, y = 108 + (PANEL_H - h) / 2;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 34; g.shadowOffsetY = 12;
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#22355c');
  grad.addColorStop(1, '#16233f');
  g.fillStyle = grad;
  rr(g, x, y, w, h, 20); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(255,215,110,0.7)'; g.lineWidth = 2;
  rr(g, x, y, w, h, 20); g.stroke();
  return { x, y, w, h };
}

function drawTitle() {
  const card = overlayCard(640, 424);
  const cx = W / 2;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 54px Georgia, serif';
  g.fillText('Twin Harbors', cx, card.y + 74);
  g.fillStyle = '#aebfd9';
  g.font = 'italic 18px Georgia, serif';
  g.fillText('three pictures · two of each · spot what changed', cx, card.y + 104);
  g.fillStyle = '#e8eff9';
  g.font = '17.5px "Segoe UI", Arial, sans-serif';
  const lines = [
    'Each picture is painted twice — but the twin hides changes:',
    'a roof repainted, a gull gone, a sign with an extra letter…',
    'Click a difference in either picture to ring it on both.',
    'Wrong guesses cost +5 seconds and 25 points. Hints pulse',
    'around a hiding place. Finish all three pictures for stars!',
  ];
  lines.forEach((line, i) => g.fillText(line, cx, card.y + 146 + i * 27));
  g.fillStyle = '#8fa5c4';
  g.font = '15px "Segoe UI", Arial, sans-serif';
  g.fillText('Harbor Dawn · 5      Market Square · 7      Observatory Night · 9', cx, card.y + 306);
  drawButton(cx - 130, card.y + 330, 260, 56, 'Start playing', startGame, { primary: true, fontSize: 20 });
  g.fillStyle = '#7d8fae';
  g.font = '13.5px "Segoe UI", Arial, sans-serif';
  g.fillText('Mouse, or arrow keys + Enter · H hint · P pause · R restart · M mute', cx, card.y + 410);
}

function drawPaused() {
  const card = overlayCard(440, 250);
  const cx = W / 2;
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 40px Georgia, serif';
  g.fillText('Paused', cx, card.y + 70);
  g.fillStyle = '#aebfd9';
  g.font = '16.5px "Segoe UI", Arial, sans-serif';
  g.fillText(`${remaining()} differences still hiding in ${S.level.scene.name}.`, cx, card.y + 106);
  drawButton(cx - 110, card.y + 132, 220, 52, 'Resume', togglePause, { primary: true, fontSize: 19 });
  drawButton(cx - 110, card.y + 196, 220, 44, 'Restart picture', restartLevel);
}

function drawLevelComplete() {
  const card = overlayCard(560, 330);
  const cx = W / 2;
  g.textAlign = 'center';
  g.fillStyle = '#2ee59d';
  g.font = 'bold 42px Georgia, serif';
  g.fillText(`${S.level.scene.name} solved!`, cx, card.y + 68);
  g.fillStyle = '#e8eff9';
  g.font = '18px "Segoe UI", Arial, sans-serif';
  g.fillText(`Time ${fmtTime(S.levelTime)}   ·   Mistakes ${S.levelMistakes}   ·   Speed bonus +${S.lastLevelBonus}`, cx, card.y + 112);
  g.fillStyle = '#aebfd9';
  g.font = '16.5px "Segoe UI", Arial, sans-serif';
  const next = ['Market Square', 'Observatory Night'][S.levelIndex];
  g.fillText(`Next: ${next} hides ${S.levelIndex === 0 ? 7 : 9} differences.`, cx, card.y + 148);
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  g.fillText(`Score ${S.score}`, cx, card.y + 192);
  drawButton(cx - 130, card.y + 222, 260, 56, 'Next picture', () => {
    sfx.sfxClick();
    startLevel(S.levelIndex + 1, true);
  }, { primary: true, fontSize: 20 });
}

function drawGameComplete() {
  const card = overlayCard(620, 408);
  const cx = W / 2;
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 46px Georgia, serif';
  g.fillText('All twins solved!', cx, card.y + 70);
  // stars
  for (let i = 0; i < 3; i++) {
    const sx = cx + (i - 1) * 86, sy = card.y + 128;
    const earned = i < S.stars;
    g.fillStyle = earned ? '#ffd76e' : 'rgba(125,143,174,0.35)';
    g.strokeStyle = earned ? '#b8860b' : 'rgba(125,143,174,0.5)';
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 === 0 ? 34 : 14.5;
      const px = sx + Math.cos(a) * r, py = sy + Math.sin(a) * r;
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = '#e8eff9';
  g.font = '19px "Segoe UI", Arial, sans-serif';
  g.fillText(`Final score  ${S.score}`, cx, card.y + 208);
  g.fillStyle = '#aebfd9';
  g.font = '17px "Segoe UI", Arial, sans-serif';
  g.fillText(
    `Total time ${fmtTime(S.totalTime)}   ·   Mistakes ${S.mistakes}   ·   Hints used ${S.hintsUsed}`,
    cx, card.y + 242,
  );
  g.font = 'italic 16px Georgia, serif';
  g.fillText(
    S.stars === 3 ? 'A flawless eye — the cartographer salutes you.'
      : S.stars === 2 ? 'Sharp eyes! Fewer mistakes earns the third star.'
        : 'Every difference found. A cleaner run earns more stars.',
    cx, card.y + 276,
  );
  drawButton(cx - 140, card.y + 300, 280, 56, 'Play again', startGame, { primary: true, fontSize: 20 });
}

function render(dt) {
  buttons = [];
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#182238');
  bg.addColorStop(1, '#101623');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const shaking = S.animT < S.shakeUntil;
  const shakeX = shaking ? Math.sin(S.animT * 90) * 5 : 0;

  drawHud();
  drawPanelFrame(PANELS[0], S.level.leftItems, shakeX);
  drawPanelFrame(PANELS[1], S.level.rightItems, shakeX);
  drawBottomBar();
  drawFloatersAndParticles(dt);

  if (S.mode === 'title') drawTitle();
  else if (S.mode === 'paused') drawPaused();
  else if (S.mode === 'levelComplete') drawLevelComplete();
  else if (S.mode === 'gameComplete') drawGameComplete();

  drawMagnifier();
}

// ------------------------------------------------------------------- input
function toCanvas(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (evt) => {
  const p = toCanvas(evt);
  S.cursor.x = p.x; S.cursor.y = p.y;
  S.cursor.visible = true; S.cursor.keyboard = false;
});
canvas.addEventListener('pointerleave', () => { S.cursor.visible = false; });
canvas.addEventListener('pointerdown', (evt) => {
  canvas.focus();
  const p = toCanvas(evt);
  S.cursor.x = p.x; S.cursor.y = p.y; S.cursor.visible = true;
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  const panel = panelAt(p.x, p.y);
  if (panel >= 0) markAt(panel, p.x - PANELS[panel].x, p.y - PANELS[panel].y);
});

canvas.addEventListener('keydown', (evt) => {
  const key = evt.key;
  const step = evt.shiftKey ? 38 : 15;
  const move = (dx, dy) => {
    S.cursor.visible = true; S.cursor.keyboard = true;
    S.cursor.x = Math.min(W - 30, Math.max(30, S.cursor.x + dx));
    S.cursor.y = Math.min(PANELS[0].y + PANEL_H - 8, Math.max(PANELS[0].y + 8, S.cursor.y + dy));
  };
  switch (key) {
    case 'ArrowLeft': case 'a': case 'A': move(-step, 0); evt.preventDefault(); break;
    case 'ArrowRight': case 'd': case 'D': move(step, 0); evt.preventDefault(); break;
    case 'ArrowUp': case 'w': case 'W': move(0, -step); evt.preventDefault(); break;
    case 'ArrowDown': case 's': case 'S': move(0, step); evt.preventDefault(); break;
    case 'Enter': case ' ':
      evt.preventDefault();
      if (S.mode === 'title' || S.mode === 'gameComplete') startGame();
      else if (S.mode === 'levelComplete') { sfx.sfxClick(); startLevel(S.levelIndex + 1, true); }
      else if (S.mode === 'paused') togglePause();
      else {
        const panel = panelAt(S.cursor.x, S.cursor.y);
        if (panel >= 0) markAt(panel, S.cursor.x - PANELS[panel].x, S.cursor.y - PANELS[panel].y);
      }
      break;
    case 'h': case 'H': useHint(); break;
    case 'p': case 'P': case 'Escape': togglePause(); break;
    case 'r': case 'R': restartLevel(); break;
    case 'm': case 'M': toggleMute(); break;
    default: break;
  }
});

// ------------------------------------------------------- screenshot states
function setupShot(name) {
  S.animT = 2.35;
  const preset = (levelIndex, foundCount, time, score, mistakes, hintsLeft, message) => {
    S.levelIndex = levelIndex;
    S.level = buildLevel(levelIndex, seed);
    S.mode = 'playing';
    S.found = new Set(S.level.diffs.slice(0, foundCount).map((d) => d.id));
    S.foundAt = new Map([...S.found].map((id) => [id, -10]));
    S.levelTime = time;
    S.score = score;
    S.scoreAtLevelStart = 0;
    S.levelMistakes = mistakes;
    S.mistakes = mistakes;
    S.hintsLeft = hintsLeft;
    S.cursor.visible = false;
    say(message, 9999);
  };
  if (name === 'cover') {
    preset(0, 2, 47, 225, 1, 3, 'Two ringed already — 3 differences to go.');
    S.cursor = { x: 1006, y: 300, visible: true, keyboard: false };
  } else if (name === 'play') {
    preset(1, 3, 96, 640, 2, 2, 'Three ringed — 4 differences still hiding.');
    S.cursor = { x: 330, y: 430, visible: true, keyboard: false };
  } else if (name === 'hint') {
    preset(2, 4, 143, 1180, 1, 2, 'The rings pulse around one hiding place… (−50)');
    const unfound = S.level.diffs.find((d) => !S.found.has(d.id));
    S.hint = { diff: unfound, until: S.animT + 99 };
  } else if (name === 'end') {
    preset(2, 9, 212, 2475, 3, 1, 'All three pictures solved!');
    S.totalTime = 402;
    S.hintsUsed = 2;
    S.stars = 2;
    S.mode = 'gameComplete';
    // deterministic confetti frozen mid-fall
    const colors = ['#ffd76e', '#e85d75', '#4a90b8', '#3f9d8c', '#b388eb', '#ffffff'];
    for (let i = 0; i < 90; i++) {
      S.confetti.push({
        x: (i * 137.5) % W, y: 110 + ((i * 89.3) % 480),
        vx: 0, vy: 0, w: 7 + (i % 5), h: 5 + (i % 4),
        rot: (i * 0.7) % Math.PI, vr: 0,
        color: colors[i % colors.length], at: 0,
      });
    }
  } else if (name === 'title') {
    S.level = buildLevel(0, seed);
    S.mode = 'title';
  }
}

// -------------------------------------------------------------------- loop
S.level = buildLevel(0, seed);
if (shotMode) setupShot(shotMode);

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!shotMode) {
    S.animT += dt;
    if (S.mode === 'playing') S.levelTime += dt;
  }
  render(dt);
  if (shotMode && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus();

// Small introspection surface for automated playtests.
window.__game = {
  summary() {
    return {
      mode: S.mode,
      level: S.levelIndex,
      scene: S.level.scene.id,
      diffs: S.level.diffs.length,
      found: S.found.size,
      remaining: remaining(),
      score: S.score,
      mistakes: S.mistakes,
      hintsLeft: S.hintsLeft,
      diffIds: S.level.diffs.map((d) => d.id),
    };
  },
  markDiff(i) {
    const d = S.level.diffs[i];
    if (d) markAt(0, d.cx, d.cy);
    return this.summary();
  },
  markWrong() { markAt(0, 300, 60); return this.summary(); },
};
