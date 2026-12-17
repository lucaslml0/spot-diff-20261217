// Procedural vector art for Twin Harbors. Every object in a picture is an
// "item" ({kind, x, y, s, ...params}) painted by one of the draw functions
// below onto a 600x500 panel. The left and right panels paint the same item
// list; the right one first applies the hidden-difference mutations, so any
// visible mismatch is exactly a planted difference. Animation time `t` is
// shared by both panels, so drifting clouds and bobbing boats never differ.

export const PANEL_W = 600;
export const PANEL_H = 500;

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const gg = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${gg},${b})`;
}

// ---------------------------------------------------------------- sky bits
function drawSun(g, it, t) {
  const r = 34 * it.s;
  const glow = g.createRadialGradient(it.x, it.y, r * 0.4, it.x, it.y, r * 3.1);
  glow.addColorStop(0, 'rgba(255,214,120,0.55)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  g.fillStyle = glow; circ(g, it.x, it.y, r * 3.1); g.fill();
  g.strokeStyle = 'rgba(255,196,86,0.8)'; g.lineWidth = 4 * it.s; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.03;
    const r1 = r * 1.28, r2 = r * (1.55 + 0.08 * Math.sin(t * 2 + i));
    g.beginPath();
    g.moveTo(it.x + Math.cos(a) * r1, it.y + Math.sin(a) * r1);
    g.lineTo(it.x + Math.cos(a) * r2, it.y + Math.sin(a) * r2);
    g.stroke();
  }
  g.fillStyle = it.color || '#ffd76e'; circ(g, it.x, it.y, r); g.fill();
  g.fillStyle = '#ffe9a8'; circ(g, it.x - r * 0.25, it.y - r * 0.25, r * 0.62); g.fill();
}

function drawMoon(g, it) {
  const r = 30 * it.s;
  const glow = g.createRadialGradient(it.x, it.y, r * 0.5, it.x, it.y, r * 3);
  glow.addColorStop(0, 'rgba(220,232,255,0.35)');
  glow.addColorStop(1, 'rgba(220,232,255,0)');
  g.fillStyle = glow; circ(g, it.x, it.y, r * 3); g.fill();
  g.fillStyle = '#f4ecd2'; circ(g, it.x, it.y, r); g.fill();
  g.fillStyle = 'rgba(190,178,140,0.55)';
  for (const [dx, dy, cr] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.05, -0.45, 0.14], [-0.15, 0.45, 0.16]]) {
    circ(g, it.x + dx * r, it.y + dy * r, cr * r); g.fill();
  }
  if (it.crescent) {
    g.fillStyle = it.sky || '#1b2a4a';
    circ(g, it.x + r * 0.55, it.y - r * 0.3, r * 0.85); g.fill();
  }
}

function drawCloud(g, it, t) {
  const drift = Math.sin(t * 0.11 + it.phase) * 7;
  const x = it.x + drift, y = it.y, s = it.s;
  g.fillStyle = it.color || 'rgba(255,255,255,0.92)';
  for (const [dx, dy, r] of [[0, 0, 26], [-30, 6, 19], [30, 7, 21], [-12, -11, 20], [16, -9, 18]]) {
    circ(g, x + dx * s, y + dy * s, r * s); g.fill();
  }
  g.fillStyle = 'rgba(160,180,210,0.35)';
  g.beginPath(); g.ellipse(x, y + 15 * s, 44 * s, 10 * s, 0, 0, Math.PI * 2); g.fill();
}

function drawBird(g, it, t) {
  const flap = Math.sin(t * 6 + it.phase) * 5 * it.s;
  const x = it.x + Math.sin(t * 0.4 + it.phase) * 4;
  const y = it.y + Math.cos(t * 0.9 + it.phase) * 2.5;
  g.strokeStyle = it.color || '#33506e';
  g.lineWidth = 3 * it.s; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 15 * it.s, y - flap);
  g.quadraticCurveTo(x - 6 * it.s, y + 4 * it.s, x, y);
  g.quadraticCurveTo(x + 6 * it.s, y + 4 * it.s, x + 15 * it.s, y - flap);
  g.stroke();
  if (it.body) { g.fillStyle = it.color || '#33506e'; circ(g, x, y + 1, 3.4 * it.s); g.fill(); }
}

function drawBalloon(g, it, t) {
  const y = it.y + Math.sin(t * 0.8 + it.phase) * 4;
  g.strokeStyle = 'rgba(70,60,50,0.7)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(it.x, y + 24 * it.s);
  g.quadraticCurveTo(it.x + 5, y + 44 * it.s, it.x - 2, y + 62 * it.s); g.stroke();
  g.fillStyle = it.color;
  g.beginPath(); g.ellipse(it.x, y, 19 * it.s, 24 * it.s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.beginPath(); g.ellipse(it.x - 7 * it.s, y - 9 * it.s, 6 * it.s, 10 * it.s, -0.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = shade(it.color, 0.75);
  poly(g, [[it.x - 4 * it.s, y + 22 * it.s], [it.x + 4 * it.s, y + 22 * it.s], [it.x, y + 30 * it.s]]); g.fill();
  if (it.stripe) {
    g.fillStyle = it.stripe;
    g.beginPath(); g.ellipse(it.x, y, 8 * it.s, 24 * it.s, 0, 0, Math.PI * 2); g.fill();
  }
}

// ------------------------------------------------------------ land & water
function drawMountain(g, it) {
  g.fillStyle = it.color;
  poly(g, [[it.x - it.w / 2, it.y], [it.x - it.w * 0.12, it.y - it.h], [it.x + it.w * 0.18, it.y - it.h * 0.72], [it.x + it.w / 2, it.y]]);
  g.fill();
  g.fillStyle = shade(it.color, 0.82);
  poly(g, [[it.x - it.w * 0.12, it.y - it.h], [it.x + it.w * 0.18, it.y - it.h * 0.72], [it.x + it.w / 2, it.y], [it.x + it.w * 0.05, it.y]]);
  g.fill();
  if (it.snow) {
    g.fillStyle = 'rgba(250,252,255,0.95)';
    poly(g, [[it.x - it.w * 0.12, it.y - it.h], [it.x - it.w * 0.2, it.y - it.h * 0.82],
             [it.x - it.w * 0.1, it.y - it.h * 0.88], [it.x, it.y - it.h * 0.8],
             [it.x + it.w * 0.06, it.y - it.h * 0.86]]);
    g.fill();
  }
}

function drawWave(g, it, t) {
  g.strokeStyle = it.color; g.lineWidth = 2.4; g.lineCap = 'round';
  const off = Math.sin(t * 1.4 + it.phase) * 3;
  g.beginPath();
  g.moveTo(it.x - it.w / 2 + off, it.y);
  g.quadraticCurveTo(it.x - it.w / 4 + off, it.y - 4, it.x + off, it.y);
  g.quadraticCurveTo(it.x + it.w / 4 + off, it.y + 4, it.x + it.w / 2 + off, it.y);
  g.stroke();
}

// --------------------------------------------------------------- buildings
function windowPane(g, x, y, w, h, lit, frame) {
  g.fillStyle = frame; rr(g, x - 2, y - 2, w + 4, h + 4, 3); g.fill();
  g.fillStyle = lit ? '#ffd97a' : '#9fc6dd';
  g.fillRect(x, y, w, h);
  if (lit) {
    const glow = g.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 1.5);
    glow.addColorStop(0, 'rgba(255,205,100,0.4)'); glow.addColorStop(1, 'rgba(255,205,100,0)');
    g.fillStyle = glow; circ(g, x + w / 2, y + h / 2, w * 1.5); g.fill();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.5)';
    poly(g, [[x + 2, y + h], [x + w * 0.55, y], [x + w * 0.8, y], [x + w * 0.3, y + h]]); g.fill();
  }
  g.strokeStyle = frame; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2);
  g.stroke();
}

function drawHouse(g, it, t) {
  const { x, y, w, h } = it; // y = ground line
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x + w / 2, y + 4, w * 0.58, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = it.wall; g.fillRect(x, y - h, w, h);
  g.fillStyle = shade(it.wall, 0.9); g.fillRect(x + w * 0.78, y - h, w * 0.22, h);
  // brick hints
  g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 1;
  for (let ry = y - h + 12; ry < y - 6; ry += 13) {
    g.beginPath(); g.moveTo(x + 3, ry); g.lineTo(x + w - 3, ry); g.stroke();
  }
  // roof
  const rh = it.roofH || h * 0.52;
  g.fillStyle = it.roof;
  poly(g, [[x - 8, y - h], [x + w / 2, y - h - rh], [x + w + 8, y - h]]); g.fill();
  g.fillStyle = shade(it.roof, 0.8);
  poly(g, [[x + w / 2, y - h - rh], [x + w + 8, y - h], [x + w / 2, y - h]]); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.6;
  for (let i = 1; i <= 3; i++) {
    const f = i / 4;
    g.beginPath();
    g.moveTo(x - 8 + (w / 2 + 8) * f, y - h - rh * f);
    g.lineTo(x + w + 8 - (w / 2 + 8) * f, y - h - rh * f);
    g.stroke();
  }
  // chimney + smoke
  if (it.chimney) {
    const cx = x + w * 0.72;
    g.fillStyle = '#9a5b4f'; g.fillRect(cx, y - h - rh * 0.78, 15, rh * 0.62);
    g.fillStyle = '#7c463c'; g.fillRect(cx - 2, y - h - rh * 0.78, 19, 6);
    if (it.smoke) {
      for (let i = 0; i < 4; i++) {
        const p = ((t * 0.16 + i / 4 + (it.phase || 0)) % 1);
        g.fillStyle = `rgba(240,244,248,${0.75 * (1 - p)})`;
        circ(g, cx + 7 + p * 22, y - h - rh * 0.82 - p * 46, 6 + p * 11); g.fill();
      }
    }
  }
  // door
  const dw = w * 0.24, dh = h * 0.46, dx = x + w * (it.doorAt ?? 0.38);
  g.fillStyle = shade(it.door, 0.8); rr(g, dx - 3, y - dh - 3, dw + 6, dh + 3, 6); g.fill();
  g.fillStyle = it.door; rr(g, dx, y - dh, dw, dh, 5); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1.6;
  rr(g, dx + 4, y - dh + 6, dw - 8, dh * 0.42, 3); g.stroke();
  rr(g, dx + 4, y - dh * 0.44, dw - 8, dh * 0.36, 3); g.stroke();
  g.fillStyle = '#f2c94c'; circ(g, dx + dw - 6, y - dh * 0.48, 3); g.fill();
  if (it.wreath) {
    g.strokeStyle = '#3f7d44'; g.lineWidth = 5;
    circ(g, dx + dw / 2, y - dh * 0.72, 8); g.stroke();
    g.fillStyle = '#d64550';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      circ(g, dx + dw / 2 + Math.cos(a) * 8, y - dh * 0.72 + Math.sin(a) * 8, 2.2); g.fill();
    }
  }
  // windows
  for (const win of it.windows || []) {
    windowPane(g, x + win.dx, y - h + win.dy, win.w || 24, win.h || 30, win.lit, '#5d4a38');
    if (win.box) { // flower box
      g.fillStyle = '#7a4a2b'; g.fillRect(x + win.dx - 3, y - h + win.dy + (win.h || 30) + 3, (win.w || 24) + 6, 8);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#e85d75', '#f2c94c', '#e85d75', '#ffffff', '#f2994a'][i];
        circ(g, x + win.dx + 3 + i * ((win.w || 24) / 4.4), y - h + win.dy + (win.h || 30) + 2, 3.6); g.fill();
      }
    }
  }
  if (it.number) { // house number plaque
    g.fillStyle = '#fdf6e3'; rr(g, dx + dw + 7, y - dh - 2, 22, 18, 3); g.fill();
    g.strokeStyle = '#8a6d3b'; g.lineWidth = 1.4; rr(g, dx + dw + 7, y - dh - 2, 22, 18, 3); g.stroke();
    g.fillStyle = '#5d4a38'; g.font = 'bold 13px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(it.number, dx + dw + 18, y - dh + 7.5);
  }
}

function drawLighthouse(g, it, t) {
  const { x, y, h } = it;
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.beginPath(); g.ellipse(x, y + 5, 46, 9, 0, 0, Math.PI * 2); g.fill();
  // rocks
  g.fillStyle = '#6b7280';
  poly(g, [[x - 48, y + 4], [x - 30, y - 16], [x - 8, y - 6], [x + 14, y - 20], [x + 40, y - 8], [x + 50, y + 4]]);
  g.fill();
  g.fillStyle = '#565d68';
  poly(g, [[x + 14, y - 20], [x + 40, y - 8], [x + 50, y + 4], [x + 10, y + 4]]); g.fill();
  // tapered striped tower
  const tw = 34, bw = 48;
  for (let i = 0; i < 5; i++) {
    const f0 = i / 5, f1 = (i + 1) / 5;
    const w0 = bw + (tw - bw) * f0, w1 = bw + (tw - bw) * f1;
    g.fillStyle = i % 2 === 0 ? it.stripe : '#f7f3e8';
    poly(g, [[x - w0 / 2, y - 8 - h * f0], [x + w0 / 2, y - 8 - h * f0],
             [x + w1 / 2, y - 8 - h * f1], [x - w1 / 2, y - 8 - h * f1]]);
    g.fill();
  }
  windowPane(g, x - 7, y - 8 - h * 0.55, 14, 20, it.lit, '#4a3b2c');
  // gallery + lamp room
  const gy = y - 8 - h;
  g.fillStyle = '#3c4656'; g.fillRect(x - 26, gy - 6, 52, 7);
  g.strokeStyle = '#3c4656'; g.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    g.beginPath(); g.moveTo(x + i * 6, gy - 6); g.lineTo(x + i * 6, gy - 18); g.stroke();
  }
  g.beginPath(); g.moveTo(x - 26, gy - 18); g.lineTo(x + 26, gy - 18); g.stroke();
  if (it.beam) {
    const sway = Math.sin(t * 0.5) * 0.12;
    const grad = g.createLinearGradient(x, gy - 30, x + 230, gy - 30 + Math.sin(sway) * 120);
    grad.addColorStop(0, 'rgba(255,230,150,0.5)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    g.fillStyle = grad;
    poly(g, [[x + 8, gy - 38], [x + 235, gy - 74 + Math.sin(sway) * 130], [x + 235, gy + 6 + Math.sin(sway) * 130], [x + 8, gy - 20]]);
    g.fill();
  }
  g.fillStyle = it.lampOn ? '#ffe08a' : '#b8c9d4';
  g.fillRect(x - 13, gy - 40, 26, 22);
  g.strokeStyle = '#3c4656'; g.lineWidth = 2.4; g.strokeRect(x - 13, gy - 40, 26, 22);
  g.beginPath(); g.moveTo(x, gy - 40); g.lineTo(x, gy - 18); g.stroke();
  g.fillStyle = it.roof;
  poly(g, [[x - 19, gy - 40], [x, gy - 62], [x + 19, gy - 40]]); g.fill();
  g.fillStyle = '#3c4656'; circ(g, x, gy - 64, 3.4); g.fill();
}

function drawClockTower(g, it) {
  const { x, y, w, h } = it;
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x + w / 2, y + 4, w * 0.62, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = it.wall; g.fillRect(x, y - h, w, h);
  g.fillStyle = shade(it.wall, 0.9); g.fillRect(x + w * 0.76, y - h, w * 0.24, h);
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1;
  for (let ry = y - h + 14; ry < y - 8; ry += 15) {
    g.beginPath(); g.moveTo(x + 3, ry); g.lineTo(x + w - 3, ry); g.stroke();
  }
  g.fillStyle = shade(it.wall, 0.82); g.fillRect(x - 5, y - h - 8, w + 10, 10);
  // spire
  g.fillStyle = it.roof;
  poly(g, [[x - 8, y - h - 8], [x + w / 2, y - h - 8 - it.spire], [x + w + 8, y - h - 8]]); g.fill();
  g.fillStyle = shade(it.roof, 0.8);
  poly(g, [[x + w / 2, y - h - 8 - it.spire], [x + w + 8, y - h - 8], [x + w / 2, y - h - 8]]); g.fill();
  // weathervane
  const vx = x + w / 2, vy = y - h - 8 - it.spire;
  g.strokeStyle = '#3c4656'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx, vy - 20); g.stroke();
  g.fillStyle = '#f2c94c';
  const dir = it.vaneDir || 1;
  poly(g, [[vx, vy - 20], [vx + 17 * dir, vy - 15], [vx, vy - 10]]); g.fill();
  circ(g, vx, vy - 23, 3); g.fill();
  // clock face
  const cx = x + w / 2, cy = y - h + 44, r = w * 0.36;
  g.fillStyle = '#fdf6e3'; circ(g, cx, cy, r); g.fill();
  g.strokeStyle = '#5d4a38'; g.lineWidth = 4; circ(g, cx, cy, r); g.stroke();
  g.fillStyle = '#5d4a38'; g.font = `bold ${Math.round(r * 0.42)}px Georgia, serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [n, a] of [['12', -Math.PI / 2], ['3', 0], ['6', Math.PI / 2], ['9', Math.PI]]) {
    g.fillText(n, cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72 + 1);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * r * 0.88);
    g.lineTo(cx + Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96);
    g.lineWidth = 2; g.stroke();
  }
  const hourA = ((it.hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = ((it.minute || 0) / 60) * Math.PI * 2 - Math.PI / 2;
  g.strokeStyle = '#33302a'; g.lineCap = 'round';
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hourA) * r * 0.52, cy + Math.sin(hourA) * r * 0.52); g.stroke();
  g.lineWidth = 3.4;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(minA) * r * 0.78, cy + Math.sin(minA) * r * 0.78); g.stroke();
  g.fillStyle = '#c0392b'; circ(g, cx, cy, 4); g.fill();
  // arched door + window
  g.fillStyle = it.door;
  g.beginPath();
  g.moveTo(x + w / 2 - 15, y); g.lineTo(x + w / 2 - 15, y - 44);
  g.arc(x + w / 2, y - 44, 15, Math.PI, 0);
  g.lineTo(x + w / 2 + 15, y); g.closePath(); g.fill();
  windowPane(g, cx - 10, y - h + 96, 20, 30, it.lit, '#5d4a38');
}

function drawObservatory(g, it, t) {
  const { x, y, w, h } = it;
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath(); g.ellipse(x + w / 2, y + 5, w * 0.6, 9, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = it.wall; g.fillRect(x, y - h, w, h);
  g.fillStyle = shade(it.wall, 0.85); g.fillRect(x + w * 0.78, y - h, w * 0.22, h);
  g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1;
  for (let ry = y - h + 14; ry < y - 8; ry += 15) {
    g.beginPath(); g.moveTo(x + 3, ry); g.lineTo(x + w - 3, ry); g.stroke();
  }
  // dome with slit
  const cx = x + w / 2, dy = y - h;
  g.fillStyle = it.dome;
  g.beginPath(); g.arc(cx, dy, w * 0.52, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = shade(it.dome, 0.78);
  g.beginPath(); g.arc(cx, dy, w * 0.52, -Math.PI / 2.6, 0); g.lineTo(cx, dy); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
  for (const f of [0.35, 0.65]) {
    g.beginPath(); g.arc(cx, dy, w * 0.52 * f, Math.PI, 0); g.stroke();
  }
  // telescope poking from the slit
  const ang = it.scopeAngle ?? -0.7;
  g.save();
  g.translate(cx + 6, dy - w * 0.34);
  g.rotate(ang);
  g.fillStyle = '#d9dee6'; rr(g, -8, -9, 86, 18, 8); g.fill();
  g.fillStyle = it.scope || '#c0392b'; rr(g, 52, -10.5, 26, 21, 7); g.fill();
  g.fillStyle = '#2c3542'; circ(g, 79, 0, 7); g.fill();
  g.fillStyle = '#9fd8ef'; circ(g, 79, 0, 4.4); g.fill();
  g.fillStyle = '#8a93a3'; rr(g, -20, -5, 14, 10, 4); g.fill();
  g.restore();
  g.fillStyle = '#2c3542';
  poly(g, [[cx - 4, dy - w * 0.52], [cx + 26, dy - w * 0.52], [cx + 30, dy], [cx + 2, dy]]); g.fill();
  // door + windows
  g.fillStyle = it.door; rr(g, x + w * 0.4, y - 58, 30, 58, 12); g.fill();
  g.fillStyle = '#f2c94c'; circ(g, x + w * 0.4 + 23, y - 28, 3); g.fill();
  for (const win of it.windows || []) {
    windowPane(g, x + win.dx, y - h + win.dy, win.w || 22, win.h || 28, win.lit, '#2c3542');
  }
  if (it.beacon) {
    const pulse = 0.55 + 0.45 * Math.sin(t * 3);
    g.fillStyle = `rgba(255,90,90,${pulse})`;
    circ(g, cx, dy - w * 0.52 - 7, 4.5); g.fill();
    g.strokeStyle = '#2c3542'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, dy - w * 0.52); g.lineTo(cx, dy - w * 0.52 - 4); g.stroke();
  }
}

function drawStall(g, it) {
  const { x, y, w } = it;
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x + w / 2, y + 4, w * 0.56, 7, 0, 0, Math.PI * 2); g.fill();
  // posts
  g.fillStyle = '#7a4a2b';
  g.fillRect(x + 4, y - 104, 7, 104);
  g.fillRect(x + w - 11, y - 104, 7, 104);
  // counter
  g.fillStyle = '#96603a'; g.fillRect(x, y - 46, w, 46);
  g.fillStyle = '#7a4a2b'; g.fillRect(x - 4, y - 54, w + 8, 10);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.6;
  for (let px = x + 14; px < x + w - 6; px += 18) {
    g.beginPath(); g.moveTo(px, y - 44); g.lineTo(px, y - 3); g.stroke();
  }
  // goods: rows of fruit / jars
  const rows = it.goods || [];
  rows.forEach((row, ri) => {
    const gy = y - 62 - ri * 17;
    for (let i = 0; i < row.count; i++) {
      const gx = x + 16 + i * ((w - 30) / Math.max(1, row.count - 1 || 1));
      if (row.kind === 'jar') {
        g.fillStyle = row.color; rr(g, gx - 6, gy - 11, 12, 15, 3); g.fill();
        g.fillStyle = shade(row.color, 0.7); g.fillRect(gx - 6, gy - 14, 12, 4);
      } else {
        g.fillStyle = row.color; circ(g, gx, gy, 7.5); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.4)'; circ(g, gx - 2.5, gy - 2.5, 2.4); g.fill();
        g.strokeStyle = '#4a6b35'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(gx, gy - 7); g.quadraticCurveTo(gx + 3, gy - 11, gx + 6, gy - 10); g.stroke();
      }
    }
  });
  // striped awning with scalloped edge
  const ay = y - 104;
  const stripes = it.stripes || 7;
  for (let i = 0; i < stripes; i++) {
    const sx = x - 8 + ((w + 16) / stripes) * i;
    g.fillStyle = i % 2 === 0 ? it.awning : '#fdf6e3';
    poly(g, [[sx, ay], [sx + (w + 16) / stripes, ay],
             [sx + (w + 16) / stripes + 5, ay - 30], [sx + 5, ay - 30]]);
    g.fill();
    circ(g, sx + (w + 16) / stripes / 2, ay + 1, (w + 16) / stripes / 2); g.fill();
  }
  if (it.sign) {
    g.fillStyle = '#fdf6e3'; rr(g, x + w / 2 - 34, ay - 52, 68, 20, 4); g.fill();
    g.strokeStyle = '#7a4a2b'; g.lineWidth = 2; rr(g, x + w / 2 - 34, ay - 52, 68, 20, 4); g.stroke();
    g.fillStyle = '#5d3a1e'; g.font = 'bold 13px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(it.sign, x + w / 2, ay - 41.5);
  }
}

// ----------------------------------------------------------------- nature
function drawTree(g, it, t) {
  const { x, y, s } = it;
  g.fillStyle = 'rgba(0,0,0,0.13)';
  g.beginPath(); g.ellipse(x, y + 3, 34 * s, 7 * s, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#6d4a2f'; g.lineCap = 'round';
  g.lineWidth = 11 * s;
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 * s, y - 34 * s, x - 2 * s, y - 58 * s); g.stroke();
  g.lineWidth = 6 * s;
  g.beginPath(); g.moveTo(x, y - 40 * s); g.quadraticCurveTo(x - 18 * s, y - 54 * s, x - 26 * s, y - 72 * s); g.stroke();
  g.beginPath(); g.moveTo(x + 1 * s, y - 46 * s); g.quadraticCurveTo(x + 16 * s, y - 58 * s, x + 24 * s, y - 76 * s); g.stroke();
  const sway = Math.sin(t * 0.9 + (it.phase || 0)) * 1.6;
  const blobs = [[0, -96, 40], [-34, -78, 29], [34, -80, 30], [-14, -116, 30], [18, -114, 28], [0, -74, 32]];
  for (const [dx, dy, r] of blobs) {
    g.fillStyle = it.leaf;
    circ(g, x + dx * s + sway, y + dy * s, r * s); g.fill();
  }
  for (const [dx, dy, r] of blobs.slice(0, 4)) {
    g.fillStyle = shade(it.leaf, 1.14);
    circ(g, x + (dx - 8) * s + sway, y + (dy - 9) * s, r * 0.55 * s); g.fill();
  }
  if (it.fruit) {
    g.fillStyle = it.fruit;
    const spots = [[-26, -88], [8, -104], [30, -72], [-6, -76], [20, -120], [-38, -66], [42, -94], [-16, -124]];
    const n = it.fruitCount ?? spots.length;
    for (let i = 0; i < Math.min(n, spots.length); i++) {
      circ(g, x + spots[i][0] * s + sway, y + spots[i][1] * s, 4.6 * s); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      circ(g, x + spots[i][0] * s - 1.4 * s + sway, y + spots[i][1] * s - 1.4 * s, 1.5 * s); g.fill();
      g.fillStyle = it.fruit;
    }
  }
  if (it.swing) {
    g.strokeStyle = '#8a6d3b'; g.lineWidth = 2;
    const sx = x + 30 * s + Math.sin(t * 1.1) * 5;
    g.beginPath(); g.moveTo(x + 24 * s, y - 76 * s); g.lineTo(sx - 9, y - 26 * s); g.stroke();
    g.beginPath(); g.moveTo(x + 24 * s, y - 76 * s); g.lineTo(sx + 9, y - 26 * s); g.stroke();
    g.fillStyle = '#96603a'; g.fillRect(sx - 13, y - 26 * s, 26, 5);
  }
}

function drawPine(g, it, t) {
  const { x, y, s } = it;
  g.fillStyle = 'rgba(0,0,0,0.2)';
  g.beginPath(); g.ellipse(x, y + 3, 26 * s, 6 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a4030'; g.fillRect(x - 4 * s, y - 18 * s, 8 * s, 18 * s);
  const sway = Math.sin(t * 0.7 + (it.phase || 0)) * 1.2;
  const tiers = [[46, -14], [38, -44], [29, -72], [19, -98]];
  tiers.forEach(([w, dy], i) => {
    g.fillStyle = i % 2 ? shade(it.leaf, 1.08) : it.leaf;
    poly(g, [[x - w * s, y + dy * s], [x + sway * (i + 1) * 0.4, y + (dy - 42) * s], [x + w * s, y + dy * s]]);
    g.fill();
    if (it.snow) {
      g.fillStyle = 'rgba(240,246,255,0.85)';
      poly(g, [[x - w * 0.42 * s, y + (dy - 24) * s], [x + sway * (i + 1) * 0.4, y + (dy - 42) * s], [x + w * 0.42 * s, y + (dy - 24) * s]]);
      g.fill();
    }
  });
  if (it.star) {
    g.fillStyle = '#f2c94c';
    const sx = x + sway * 1.6, sy = y - 146 * s;
    poly(g, [[sx, sy - 9], [sx + 2.6, sy - 2.6], [sx + 9, sy], [sx + 2.6, sy + 2.6],
             [sx, sy + 9], [sx - 2.6, sy + 2.6], [sx - 9, sy], [sx - 2.6, sy - 2.6]]);
    g.fill();
  }
}

function drawFlowerPatch(g, it, t) {
  for (const f of it.flowers) {
    const sway = Math.sin(t * 1.6 + f.phase) * 1.6;
    g.strokeStyle = '#3f7d44'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(f.x, f.y);
    g.quadraticCurveTo(f.x + sway * 0.5, f.y - f.h * 0.6, f.x + sway, f.y - f.h); g.stroke();
    g.fillStyle = '#4c9950';
    g.beginPath(); g.ellipse(f.x + 4, f.y - f.h * 0.45, 5, 2.4, -0.6, 0, Math.PI * 2); g.fill();
    const hx = f.x + sway, hy = f.y - f.h;
    g.fillStyle = f.color;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      circ(g, hx + Math.cos(a) * 4.6, hy + Math.sin(a) * 4.6, 3.8); g.fill();
    }
    g.fillStyle = '#f7d154'; circ(g, hx, hy, 3); g.fill();
  }
}

function drawGrass(g, it) {
  g.strokeStyle = it.color; g.lineWidth = 2; g.lineCap = 'round';
  for (const tuft of it.tufts) {
    for (const lean of [-4, 0, 4]) {
      g.beginPath();
      g.moveTo(tuft.x, tuft.y);
      g.quadraticCurveTo(tuft.x + lean * 0.5, tuft.y - tuft.h * 0.6, tuft.x + lean, tuft.y - tuft.h);
      g.stroke();
    }
  }
}

// ------------------------------------------------------------- street life
function drawLamp(g, it, t) {
  const { x, y, h } = it;
  g.fillStyle = 'rgba(0,0,0,0.15)';
  g.beginPath(); g.ellipse(x, y + 3, 16, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2f3a47'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
  g.fillStyle = '#2f3a47';
  poly(g, [[x - 9, y], [x + 9, y], [x + 5, y - 12], [x - 5, y - 12]]); g.fill();
  if (it.on) {
    const flicker = 0.9 + 0.1 * Math.sin(t * 7 + x);
    const glow = g.createRadialGradient(x, y - h - 12, 3, x, y - h - 12, 52 * flicker);
    glow.addColorStop(0, 'rgba(255,214,120,0.65)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = glow; circ(g, x, y - h - 12, 52 * flicker); g.fill();
  }
  g.fillStyle = it.on ? '#ffe6a3' : '#c7d3dd';
  poly(g, [[x - 10, y - h], [x + 10, y - h], [x + 7, y - h - 24], [x - 7, y - h - 24]]); g.fill();
  g.strokeStyle = '#2f3a47'; g.lineWidth = 2.4;
  poly(g, [[x - 10, y - h], [x + 10, y - h], [x + 7, y - h - 24], [x - 7, y - h - 24]]); g.stroke();
  g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y - h - 24); g.stroke();
  g.fillStyle = '#2f3a47';
  poly(g, [[x - 13, y - h - 24], [x, y - h - 38], [x + 13, y - h - 24]]); g.fill();
  circ(g, x, y - h - 40, 3); g.fill();
}

function drawSign(g, it) {
  const { x, y } = it;
  if (it.s && it.s !== 1) {
    g.save(); g.translate(x, y); g.scale(it.s, it.s); g.translate(-x, -y);
    drawSign(g, { ...it, s: 1 });
    g.restore(); return;
  }
  g.fillStyle = '#6d4a2f'; g.fillRect(x - 3.5, y - 74, 7, 74);
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x, y + 3, 20, 4.5, 0, 0, Math.PI * 2); g.fill();
  const w = it.w || 118;
  g.fillStyle = it.board || '#8a5a33';
  rr(g, x - w / 2, y - 116, w, 42, 6); g.fill();
  g.strokeStyle = shade(it.board || '#8a5a33', 0.65); g.lineWidth = 3;
  rr(g, x - w / 2, y - 116, w, 42, 6); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(x - w / 2 + 5, y - 95); g.lineTo(x + w / 2 - 5, y - 95); g.stroke();
  g.fillStyle = it.ink || '#fdf6e3';
  g.font = `bold ${it.fontSize || 19}px Georgia, serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(it.text, x, y - 94);
  if (it.arrow) {
    const dir = it.arrow;
    g.fillStyle = it.ink || '#fdf6e3';
    poly(g, [[x + dir * (w / 2 - 22), y - 84], [x + dir * (w / 2 - 8), y - 79], [x + dir * (w / 2 - 22), y - 74]]);
    g.fill();
  }
}

function drawBench(g, it) {
  const { x, y, w } = it;
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x + w / 2, y + 3, w * 0.55, 5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a4030';
  g.fillRect(x + 6, y - 24, 6, 24); g.fillRect(x + w - 12, y - 24, 6, 24);
  g.fillStyle = it.color;
  for (let i = 0; i < 3; i++) g.fillRect(x, y - 62 + i * 11, w, 7);
  g.fillRect(x + 2, y - 70, 6, 44); g.fillRect(x + w - 8, y - 70, 6, 44);
  g.fillStyle = shade(it.color, 1.1);
  g.fillRect(x - 3, y - 30, w + 6, 8);
  if (it.book) {
    g.fillStyle = it.book; rr(g, x + w * 0.58, y - 38, 24, 8, 2); g.fill();
    g.fillStyle = '#fdf6e3'; g.fillRect(x + w * 0.58 + 2, y - 36.5, 20, 3);
  }
}

function drawCat(g, it, t) {
  const { x, y, s } = it;
  const tailWag = Math.sin(t * 2.2 + (it.phase || 0)) * 6 * s;
  g.fillStyle = 'rgba(0,0,0,0.15)';
  g.beginPath(); g.ellipse(x, y + 2, 26 * s, 5 * s, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = it.color; g.lineWidth = 6 * s; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 20 * s, y - 8 * s);
  g.quadraticCurveTo(x - 36 * s, y - 22 * s, x - 30 * s + tailWag, y - 42 * s);
  g.stroke();
  if (it.tailTip) {
    g.strokeStyle = it.tailTip;
    g.beginPath();
    g.moveTo(x - 32 * s + tailWag * 0.8, y - 34 * s);
    g.quadraticCurveTo(x - 33 * s + tailWag, y - 40 * s, x - 30 * s + tailWag, y - 42 * s);
    g.stroke();
  }
  g.fillStyle = it.color;
  g.beginPath(); g.ellipse(x, y - 14 * s, 24 * s, 15 * s, 0, 0, Math.PI * 2); g.fill();
  circ(g, x + 22 * s, y - 26 * s, 13 * s); g.fill();
  // ears
  poly(g, [[x + 12 * s, y - 34 * s], [x + 15 * s, y - 47 * s], [x + 21 * s, y - 37 * s]]); g.fill();
  poly(g, [[x + 24 * s, y - 38 * s], [x + 31 * s, y - 47 * s], [x + 33 * s, y - 34 * s]]); g.fill();
  g.fillStyle = '#f2a7b8';
  poly(g, [[x + 14.5 * s, y - 36 * s], [x + 16 * s, y - 43 * s], [x + 19.5 * s, y - 37 * s]]); g.fill();
  poly(g, [[x + 26.5 * s, y - 37.5 * s], [x + 30.5 * s, y - 43 * s], [x + 31.5 * s, y - 35.5 * s]]); g.fill();
  if (it.stripes) {
    g.strokeStyle = shade(it.color, 0.72); g.lineWidth = 3.4 * s;
    for (const dx of [-12, -2, 8]) {
      g.beginPath();
      g.moveTo(x + dx * s, y - 27 * s);
      g.quadraticCurveTo(x + (dx + 2) * s, y - 16 * s, x + dx * s, y - 6 * s);
      g.stroke();
    }
  }
  // face
  const blink = (t + (it.phase || 0)) % 4.2 > 4.02;
  g.fillStyle = '#26303c';
  if (blink) {
    g.strokeStyle = '#26303c'; g.lineWidth = 1.8 * s;
    for (const dx of [17, 27]) {
      g.beginPath(); g.moveTo(x + (dx - 3) * s, y - 27 * s); g.lineTo(x + (dx + 3) * s, y - 27 * s); g.stroke();
    }
  } else {
    circ(g, x + 17 * s, y - 27 * s, 2.2 * s); g.fill();
    circ(g, x + 27 * s, y - 27 * s, 2.2 * s); g.fill();
  }
  g.fillStyle = '#e26d8d';
  poly(g, [[x + 20.4 * s, y - 21 * s], [x + 23.6 * s, y - 21 * s], [x + 22 * s, y - 18.6 * s]]); g.fill();
  g.strokeStyle = 'rgba(38,48,60,0.55)'; g.lineWidth = 1.2 * s;
  for (const dy of [-22, -19.5]) {
    g.beginPath(); g.moveTo(x + 30 * s, y + dy * s); g.lineTo(x + 40 * s, y + (dy - 1) * s); g.stroke();
    g.beginPath(); g.moveTo(x + 14 * s, y + dy * s); g.lineTo(x + 4 * s, y + (dy - 1) * s); g.stroke();
  }
  if (it.collar) {
    g.strokeStyle = it.collar; g.lineWidth = 4 * s;
    g.beginPath(); g.arc(x + 20 * s, y - 18 * s, 11 * s, 0.35, Math.PI - 0.5); g.stroke();
    g.fillStyle = '#f2c94c'; circ(g, x + 21 * s, y - 8 * s, 3 * s); g.fill();
  }
  // paws
  g.fillStyle = shade(it.color, 0.92);
  g.beginPath(); g.ellipse(x + 14 * s, y - 3 * s, 8 * s, 4.4 * s, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(x - 12 * s, y - 3 * s, 8 * s, 4.4 * s, 0, 0, Math.PI * 2); g.fill();
}

function drawOwl(g, it, t) {
  const { x, y, s } = it;
  const headTilt = Math.sin(t * 0.6 + (it.phase || 0)) * 0.08;
  g.strokeStyle = '#5a4030'; g.lineWidth = 6 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 34 * s, y + 4 * s); g.quadraticCurveTo(x, y - 2 * s, x + 36 * s, y - 6 * s); g.stroke();
  g.fillStyle = it.color;
  g.beginPath(); g.ellipse(x, y - 24 * s, 17 * s, 23 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = shade(it.color, 1.25);
  g.beginPath(); g.ellipse(x, y - 16 * s, 11 * s, 15 * s, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = shade(it.color, 0.8); g.lineWidth = 1.6 * s;
  for (let r = 0; r < 3; r++) {
    g.beginPath(); g.arc(x, y - (24 - r * 7) * s, (8 - r) * s, 0.25, Math.PI - 0.25); g.stroke();
  }
  g.save();
  g.translate(x, y - 46 * s); g.rotate(headTilt);
  g.fillStyle = it.color; circ(g, 0, 0, 15 * s); g.fill();
  poly(g, [[-13 * s, -8 * s], [-15 * s, -20 * s], [-5 * s, -13 * s]]); g.fill();
  poly(g, [[13 * s, -8 * s], [15 * s, -20 * s], [5 * s, -13 * s]]); g.fill();
  g.fillStyle = '#f4ecd2';
  circ(g, -6 * s, -1 * s, 6.4 * s); g.fill();
  circ(g, 6 * s, -1 * s, 6.4 * s); g.fill();
  const blink = (t + (it.phase || 0)) % 5 > 4.85;
  g.fillStyle = '#26303c';
  if (!blink) { circ(g, -6 * s, -1 * s, 3 * s); g.fill(); circ(g, 6 * s, -1 * s, 3 * s); g.fill(); }
  g.fillStyle = '#f2994a';
  poly(g, [[-3 * s, 4 * s], [3 * s, 4 * s], [0, 9 * s]]); g.fill();
  g.restore();
  g.strokeStyle = '#f2994a'; g.lineWidth = 2.4 * s;
  for (const dx of [-7, 7]) {
    g.beginPath(); g.moveTo(x + dx * s, y - 4 * s); g.lineTo(x + dx * s, y + 1 * s); g.stroke();
  }
}

function drawCrate(g, it) {
  const { x, y, s } = it;
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x + 22 * s, y + 3, 28 * s, 5 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#a8743f'; g.fillRect(x, y - 40 * s, 46 * s, 40 * s);
  g.strokeStyle = '#7a4a2b'; g.lineWidth = 3 * s;
  g.strokeRect(x + 2, y - 38 * s, 42 * s, 36 * s);
  g.beginPath();
  g.moveTo(x, y - 40 * s); g.lineTo(x + 46 * s, y);
  g.moveTo(x + 46 * s, y - 40 * s); g.lineTo(x, y);
  g.stroke();
  if (it.fruit) {
    for (const [dx, dy] of [[9, -44], [23, -48], [37, -44], [16, -52], [30, -52]]) {
      g.fillStyle = it.fruit; circ(g, x + dx * s, y + dy * s, 7 * s); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.4)'; circ(g, x + (dx - 2) * s, y + (dy - 2) * s, 2 * s); g.fill();
    }
  }
}

function drawFence(g, it) {
  const { x, y, w } = it;
  g.fillStyle = it.color;
  g.fillRect(x, y - 34, w, 6);
  g.fillRect(x, y - 16, w, 6);
  for (let px = x + 4; px < x + w - 4; px += 26) {
    poly(g, [[px, y], [px, y - 46], [px + 5, y - 53], [px + 10, y - 46], [px + 10, y]]);
    g.fill();
  }
}

function drawBunting(g, it, t) {
  const { x1, y1, x2, y2 } = it;
  const sag = it.sag || 34;
  g.strokeStyle = 'rgba(70,60,50,0.75)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x1, y1);
  g.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2); g.stroke();
  const n = it.flags || 9;
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const px = (1 - f) * (1 - f) * x1 + 2 * (1 - f) * f * ((x1 + x2) / 2) + f * f * x2;
    const py = (1 - f) * (1 - f) * y1 + 2 * (1 - f) * f * (Math.max(y1, y2) + sag * 2) + f * f * y2;
    const sway = Math.sin(t * 2 + i * 0.9 + (it.phase || 0)) * 2.4;
    g.fillStyle = it.colors[i % it.colors.length];
    poly(g, [[px - 11, py], [px + 11, py], [px + sway, py + 24]]);
    g.fill();
  }
}

function drawBoat(g, it, t) {
  const bob = Math.sin(t * 1.3 + it.phase) * 3;
  const tilt = Math.sin(t * 1.1 + it.phase) * 0.022;
  g.save();
  g.translate(it.x, it.y + bob);
  g.rotate(tilt);
  g.scale(it.s * (it.flip ? -1 : 1), it.s);
  // reflection
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath(); g.ellipse(0, 26, 52, 7, 0, 0, Math.PI * 2); g.fill();
  // hull
  g.fillStyle = it.hull;
  poly(g, [[-56, 0], [56, 0], [40, 24], [-38, 24]]); g.fill();
  g.fillStyle = shade(it.hull, 0.78);
  poly(g, [[-56, 0], [56, 0], [50, 9], [-50, 9]]); g.fill();
  g.fillStyle = '#fdf6e3'; g.fillRect(-56, -4, 112, 5);
  for (const px of [-32, -11, 11, 32]) {
    g.fillStyle = '#fdf6e3'; circ(g, px, 13, 4.6); g.fill();
    g.fillStyle = '#7fb3c8'; circ(g, px, 13, 3); g.fill();
  }
  if (it.name) {
    g.fillStyle = '#fdf6e3'; g.font = 'bold 11px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(it.name, 0, 13);
  }
  // mast + sails
  g.strokeStyle = '#6d4a2f'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -104); g.stroke();
  g.fillStyle = it.sail;
  poly(g, [[4, -100], [4, -12], [46, -12]]); g.fill();
  g.fillStyle = shade(it.sail, 0.9);
  poly(g, [[-4, -92], [-4, -12], [-38, -12]]); g.fill();
  if (it.sailStripe) {
    g.fillStyle = it.sailStripe;
    poly(g, [[4, -58], [4, -40], [27, -40], [19, -58]]); g.fill();
  }
  g.strokeStyle = 'rgba(90,70,50,0.55)'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(0, -104); g.lineTo(54, -2); g.stroke();
  g.beginPath(); g.moveTo(0, -104); g.lineTo(-54, -2); g.stroke();
  // flag
  const wave = Math.sin(t * 5 + it.phase) * 3;
  g.fillStyle = it.flag;
  poly(g, [[0, -104], [24, -98 + wave], [0, -90]]); g.fill();
  g.restore();
}

function drawBuoy(g, it, t) {
  const bob = Math.sin(t * 1.6 + it.phase) * 3.4;
  g.fillStyle = 'rgba(255,255,255,0.2)';
  g.beginPath(); g.ellipse(it.x, it.y + 14, 22, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = it.color;
  poly(g, [[it.x - 15, it.y + bob], [it.x + 15, it.y + bob], [it.x + 9, it.y + 14 + bob], [it.x - 9, it.y + 14 + bob]]);
  g.fill();
  g.fillStyle = '#fdf6e3'; g.fillRect(it.x - 13.4, it.y + 5 + bob, 26.8, 5);
  g.strokeStyle = '#5a4030'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(it.x, it.y + bob); g.lineTo(it.x, it.y - 16 + bob); g.stroke();
  g.fillStyle = it.color; circ(g, it.x, it.y - 20 + bob, 5.5); g.fill();
}

const DRAWERS = {
  sun: drawSun, moon: drawMoon, cloud: drawCloud, bird: drawBird,
  balloon: drawBalloon, mountain: drawMountain, wave: drawWave,
  house: drawHouse, lighthouse: drawLighthouse, clocktower: drawClockTower,
  observatory: drawObservatory, stall: drawStall, tree: drawTree,
  pine: drawPine, flowers: drawFlowerPatch, grass: drawGrass,
  lamp: drawLamp, sign: drawSign, bench: drawBench, cat: drawCat,
  owl: drawOwl, crate: drawCrate, fence: drawFence, bunting: drawBunting,
  boat: drawBoat, buoy: drawBuoy,
};

export function drawItem(g, item, t) {
  const fn = DRAWERS[item.kind];
  if (fn) fn(g, item, t);
}

export { rr, circ, poly, shade };
