// The three twin pictures of Twin Harbors. Each builder returns a scene:
// a painted backdrop, a list of items (see art.js) shared by both panels,
// and a pool of candidate differences. A level picks a spaced subset of the
// pool with the seeded RNG; the right panel is a deep copy of the items with
// those mutations applied, so every mismatch is exactly one planted change.

import { makeRng, pickSpaced, randRange } from './rng.js';
import { drawItem, circ, PANEL_W, PANEL_H } from './art.js';

function byId(items, id) { return items.find((i) => i.id === id); }
function remove(items, id) {
  const i = items.findIndex((it) => it.id === id);
  if (i >= 0) items.splice(i, 1);
}
function set(id, patch) {
  return (items) => { const it = byId(items, id); if (it) Object.assign(it, patch); };
}
function tweak(id, fn) {
  return (items) => { const it = byId(items, id); if (it) fn(it); };
}
function gone(id) { return (items) => remove(items, id); }

function flowerRow(rng, x0, x1, y, n, colors) {
  const flowers = [];
  for (let i = 0; i < n; i++) {
    flowers.push({
      x: x0 + ((x1 - x0) * (i + rng() * 0.8)) / n,
      y: y + randRange(rng, -3, 5),
      h: randRange(rng, 16, 30),
      color: colors[i % colors.length],
      phase: rng() * 6.28,
    });
  }
  return flowers;
}
function grassTufts(rng, x0, x1, y0, y1, n) {
  const tufts = [];
  for (let i = 0; i < n; i++) {
    tufts.push({ x: randRange(rng, x0, x1), y: randRange(rng, y0, y1), h: randRange(rng, 9, 17) });
  }
  return tufts;
}
function waveField(rng, y0, y1, n, color) {
  const waves = [];
  for (let i = 0; i < n; i++) {
    waves.push({
      id: `wave${i}`, kind: 'wave',
      x: randRange(rng, 30, PANEL_W - 30), y: randRange(rng, y0, y1),
      w: randRange(rng, 26, 58), color, phase: rng() * 6.28,
    });
  }
  return waves;
}
function starField(rng, n) {
  const stars = [];
  for (let i = 0; i < n; i++) {
    stars.push({
      x: randRange(rng, 6, PANEL_W - 6), y: randRange(rng, 8, 300),
      r: randRange(rng, 0.8, 2.1), phase: rng() * 6.28,
    });
  }
  return stars;
}

// ---------------------------------------------------------- 1. Harbor Dawn
function harborScene(seed) {
  const rng = makeRng(seed * 7919 + 11);
  const items = [
    { id: 'sun', kind: 'sun', x: 438, y: 84, s: 1 },
    { id: 'cloud1', kind: 'cloud', x: 104, y: 66, s: 1, phase: 0.4 },
    { id: 'cloud2', kind: 'cloud', x: 288, y: 44, s: 0.72, phase: 2.1 },
    { id: 'cloud3', kind: 'cloud', x: 520, y: 158, s: 0.6, phase: 4.0, color: 'rgba(255,238,224,0.9)' },
    { id: 'bird1', kind: 'bird', x: 196, y: 108, s: 1, phase: 0 },
    { id: 'bird2', kind: 'bird', x: 238, y: 88, s: 0.8, phase: 1.7 },
    { id: 'bird3', kind: 'bird', x: 352, y: 128, s: 0.9, phase: 3.1, body: true },
    { id: 'bird4', kind: 'bird', x: 86, y: 142, s: 0.75, phase: 5.0 },
    { id: 'mt1', kind: 'mountain', x: 90, y: 324, w: 300, h: 128, color: '#8fa8c8' },
    { id: 'mt2', kind: 'mountain', x: 430, y: 324, w: 340, h: 104, color: '#7d9bbd' },
    { id: 'house1', kind: 'house', x: 16, y: 326, w: 112, h: 104, wall: '#f6e3c5', roof: '#c65b4e', door: '#7a4a2b', doorAt: 0.4, chimney: true, smoke: true, phase: 0.2, number: '7',
      windows: [{ dx: 12, dy: 18, lit: true, box: true }, { dx: 72, dy: 18, lit: false, box: true }, { dx: 74, dy: 62, lit: true }] },
    { id: 'house2', kind: 'house', x: 142, y: 326, w: 98, h: 86, wall: '#dcebf2', roof: '#4a7d8c', door: '#33506e', doorAt: 0.12, chimney: true, smoke: false, number: '9',
      windows: [{ dx: 52, dy: 16, lit: false }, { dx: 54, dy: 52, lit: true, box: true }] },
    { id: 'tree1', kind: 'tree', x: 262, y: 330, s: 0.92, leaf: '#5d9c59', fruit: '#e85d75', fruitCount: 8, phase: 1.2 },
    { id: 'house3', kind: 'house', x: 292, y: 326, w: 116, h: 118, wall: '#f9dcc4', roof: '#8c5aa0', door: '#5d3a6e', doorAt: 0.38, chimney: true, smoke: true, phase: 0.65, wreath: true,
      windows: [{ dx: 12, dy: 20, lit: true, box: true }, { dx: 78, dy: 20, lit: true }, { dx: 14, dy: 68, lit: false }, { dx: 80, dy: 68, lit: true, box: true }] },
    { id: 'lighthouse', kind: 'lighthouse', x: 528, y: 332, h: 168, stripe: '#d64550', roof: '#33506e', lampOn: true, lit: true },
    { id: 'sign', kind: 'sign', x: 70, y: 492, text: 'HARBOR', w: 124 },
    { id: 'lamp1', kind: 'lamp', x: 196, y: 368, h: 78, on: true },
    { id: 'lamp2', kind: 'lamp', x: 446, y: 368, h: 78, on: true },
    { id: 'bench', kind: 'bench', x: 238, y: 372, w: 92, color: '#4a7d8c', book: '#c65b4e' },
    { id: 'cat', kind: 'cat', x: 372, y: 372, s: 0.9, color: '#e8a04c', stripes: true, collar: '#d64550', tailTip: '#fdf6e3', phase: 0.8 },
    { id: 'crate1', kind: 'crate', x: 492, y: 372, s: 0.9, fruit: '#f2994a' },
    { id: 'flowers1', kind: 'flowers', flowers: flowerRow(rng, 8, 592, 338, 26, ['#e85d75', '#f2c94c', '#ffffff', '#b388eb']) },
    { id: 'boat1', kind: 'boat', x: 172, y: 436, s: 1.02, hull: '#c65b4e', sail: '#fdf6e3', sailStripe: '#4a90b8', flag: '#d64550', phase: 0.3 },
    { id: 'boat2', kind: 'boat', x: 322, y: 404, s: 0.58, hull: '#4a7d8c', sail: '#fdf6e3', flag: '#f2c94c', phase: 2.4, flip: true },
    { id: 'boat3', kind: 'boat', x: 452, y: 458, s: 0.86, hull: '#33506e', sail: '#f6e3c5', sailStripe: '#e85d75', flag: '#3f9d8c', phase: 4.2, name: 'MIRA' },
    { id: 'buoy', kind: 'buoy', x: 556, y: 420, color: '#d64550', phase: 1.1 },
    ...waveField(rng, 386, 488, 26, 'rgba(255,255,255,0.35)'),
  ];
  const diffPool = [
    { id: 'd-roof', label: 'the blue roof turns green', cx: 191, cy: 222, r: 40, mutate: set('house2', { roof: '#3f9d6e' }) },
    { id: 'd-bird', label: 'a gull has flown away', cx: 352, cy: 128, r: 34, mutate: gone('bird3') },
    { id: 'd-flag', label: 'the big boat flies a teal flag', cx: 184, cy: 332, r: 34, mutate: set('boat1', { flag: '#2a9d8f' }) },
    { id: 'd-sign', label: 'the sign gained a letter', cx: 70, cy: 397, r: 44, mutate: set('sign', { text: 'HARBOUR' }) },
    { id: 'd-lamp', label: 'a quay lamp went out', cx: 446, cy: 278, r: 36, mutate: set('lamp2', { on: false }) },
    { id: 'd-window', label: 'a window went dark', cx: 382, cy: 244, r: 34, mutate: tweak('house3', (h) => { h.windows[1].lit = false; }) },
    { id: 'd-collar', label: 'the cat wears a blue collar', cx: 390, cy: 350, r: 36, mutate: set('cat', { collar: '#3a6ea5' }) },
    { id: 'd-stripe', label: 'a sail lost its stripe', cx: 452, cy: 414, r: 38, mutate: set('boat3', { sailStripe: null }) },
    { id: 'd-cloud', label: 'a small cloud drifted off', cx: 520, cy: 158, r: 40, mutate: gone('cloud3') },
    { id: 'd-number', label: 'house number 7 became 1', cx: 93, cy: 278, r: 32, mutate: set('house1', { number: '1' }) },
    { id: 'd-smoke', label: 'the chimney smoke stopped', cx: 386, cy: 168, r: 38, mutate: set('house3', { smoke: false }) },
    { id: 'd-buoy', label: 'the buoy turned yellow', cx: 556, cy: 414, r: 34, mutate: set('buoy', { color: '#f2c94c' }) },
    { id: 'd-fruit', label: 'the tree lost half its blossom', cx: 262, cy: 238, r: 42, mutate: set('tree1', { fruitCount: 3 }) },
    { id: 'd-wreath', label: 'the door wreath is gone', cx: 348, cy: 294, r: 34, mutate: set('house3', { wreath: false }) },
    { id: 'd-book', label: 'the book left the bench', cx: 300, cy: 338, r: 34, mutate: set('bench', { book: null }) },
    { id: 'd-name', label: 'the boat was renamed', cx: 452, cy: 470, r: 38, mutate: set('boat3', { name: 'NINA' }) },
  ];
  return {
    id: 'harbor', name: 'Harbor Dawn', sub: 'Find the differences between the twin harbors',
    diffs: 5, par: 90, backdrop: 'harbor', items, diffPool,
    sky: ['#7fb3dd', '#bcd9ee', '#fde8c8', '#ffd9a8'],
  };
}

// -------------------------------------------------------- 2. Market Square
function marketScene(seed) {
  const rng = makeRng(seed * 104729 + 23);
  const items = [
    { id: 'sun', kind: 'sun', x: 82, y: 74, s: 0.9 },
    { id: 'cloud1', kind: 'cloud', x: 220, y: 58, s: 0.85, phase: 1.0 },
    { id: 'cloud2', kind: 'cloud', x: 486, y: 66, s: 1, phase: 3.3 },
    { id: 'bird1', kind: 'bird', x: 356, y: 96, s: 0.85, phase: 0.6, body: true },
    { id: 'bird2', kind: 'bird', x: 140, y: 128, s: 0.75, phase: 2.8 },
    { id: 'house1', kind: 'house', x: 8, y: 372, w: 118, h: 128, wall: '#f6e3c5', roof: '#c65b4e', door: '#7a4a2b', doorAt: 0.08, chimney: true, smoke: true, phase: 0.4, number: '3',
      windows: [{ dx: 66, dy: 20, lit: false, box: true }, { dx: 68, dy: 70, lit: true }] },
    { id: 'house2', kind: 'house', x: 474, y: 372, w: 118, h: 118, wall: '#dcebf2', roof: '#4a7d8c', door: '#33506e', doorAt: 0.66, chimney: true, smoke: false,
      windows: [{ dx: 14, dy: 18, lit: true, box: true }, { dx: 16, dy: 66, lit: false }] },
    { id: 'tower', kind: 'clocktower', x: 252, y: 372, w: 96, h: 216, spire: 66, wall: '#e8d5b5', roof: '#33506e', door: '#7a4a2b', hour: 10, minute: 10, vaneDir: 1, lit: false },
    { id: 'tree1', kind: 'tree', x: 168, y: 378, s: 0.98, leaf: '#4c9950', fruit: '#e8452c', fruitCount: 8, swing: true, phase: 0.5 },
    { id: 'tree2', kind: 'tree', x: 438, y: 378, s: 0.9, leaf: '#5d9c59', fruit: '#f2c94c', fruitCount: 7, phase: 2.6 },
    { id: 'bunting1', kind: 'bunting', x1: 262, y1: 196, x2: 128, y2: 232, sag: 26, flags: 7, colors: ['#e85d75', '#f2c94c', '#4a90b8', '#3f9d8c'], phase: 0 },
    { id: 'bunting2', kind: 'bunting', x1: 338, y1: 196, x2: 478, y2: 238, sag: 26, flags: 7, colors: ['#f2994a', '#b388eb', '#e85d75', '#4a90b8'], phase: 1.4 },
    { id: 'stall1', kind: 'stall', x: 30, y: 478, w: 158, awning: '#d64550', sign: 'APPLES',
      goods: [{ kind: 'fruit', color: '#e8452c', count: 6 }, { kind: 'fruit', color: '#f2c94c', count: 5 }] },
    { id: 'stall2', kind: 'stall', x: 412, y: 478, w: 158, awning: '#3f9d8c', sign: 'HONEY',
      goods: [{ kind: 'jar', color: '#f2a541', count: 6 }, { kind: 'jar', color: '#d64550', count: 5 }] },
    { id: 'sign', kind: 'sign', x: 300, y: 484, s: 0.85, text: 'MARKET', w: 128, arrow: 1 },
    { id: 'lamp1', kind: 'lamp', x: 214, y: 452, h: 84, on: false },
    { id: 'lamp2', kind: 'lamp', x: 392, y: 452, h: 84, on: false },
    { id: 'bench', kind: 'bench', x: 252, y: 486, w: 96, color: '#8c5aa0', book: '#3f9d8c' },
    { id: 'cat', kind: 'cat', x: 352, y: 488, s: 0.85, color: '#5a5a6e', stripes: true, collar: '#f2c94c', phase: 2.2 },
    { id: 'crate1', kind: 'crate', x: 196, y: 486, s: 0.85, fruit: '#e8452c' },
    { id: 'balloon1', kind: 'balloon', x: 204, y: 210, s: 0.9, color: '#e85d75', stripe: '#fdf6e3', phase: 0.9 },
    { id: 'balloon2', kind: 'balloon', x: 398, y: 212, s: 0.8, color: '#4a90b8', phase: 2.7 },
    { id: 'flowers1', kind: 'flowers', flowers: flowerRow(rng, 130, 470, 386, 18, ['#e85d75', '#f2994a', '#ffffff', '#f2c94c']) },
    { id: 'grass1', kind: 'grass', color: '#4c9950', tufts: grassTufts(rng, 10, 590, 380, 396, 26) },
  ];
  const diffPool = [
    { id: 'd-clock', label: 'the clock jumped an hour', cx: 300, cy: 200, r: 44, mutate: set('tower', { hour: 11 }) },
    { id: 'd-vane', label: 'the weathervane flipped', cx: 306, cy: 76, r: 34, mutate: set('tower', { vaneDir: -1 }) },
    { id: 'd-awning', label: 'the apple stall awning turned blue', cx: 109, cy: 360, r: 44, mutate: set('stall1', { awning: '#3a6ea5' }) },
    { id: 'd-stallsign', label: 'apples became pears', cx: 109, cy: 333, r: 38, mutate: set('stall1', { sign: 'PEARS' }) },
    { id: 'd-honey', label: 'the honey jars turned green', cx: 491, cy: 408, r: 40, mutate: tweak('stall2', (s) => { s.goods[0].color = '#7fb069'; }) },
    { id: 'd-balloon', label: 'a balloon floated away', cx: 398, cy: 212, r: 36, mutate: gone('balloon2') },
    { id: 'd-balloon2', label: 'the pink balloon lost its stripe', cx: 204, cy: 210, r: 36, mutate: set('balloon1', { stripe: null }) },
    { id: 'd-cat', label: 'the cat lost its stripes', cx: 352, cy: 470, r: 38, mutate: set('cat', { stripes: false }) },
    { id: 'd-bunting', label: 'the bunting colours rotated', cx: 195, cy: 238, r: 42, mutate: tweak('bunting1', (b) => { b.colors = ['#4a90b8', '#3f9d8c', '#e85d75', '#f2c94c']; }) },
    { id: 'd-fruit', label: 'the apple tree was picked', cx: 168, cy: 284, r: 44, mutate: set('tree1', { fruitCount: 2 }) },
    { id: 'd-swing', label: 'the tree swing is gone', cx: 198, cy: 352, r: 36, mutate: set('tree1', { swing: false }) },
    { id: 'd-number', label: 'house number 3 became 8', cx: 70, cy: 318, r: 32, mutate: set('house1', { number: '8' }) },
    { id: 'd-sign', label: 'the market arrow points the other way', cx: 342, cy: 408, r: 36, mutate: set('sign', { arrow: -1 }) },
    { id: 'd-cloud', label: 'a cloud drifted off', cx: 486, cy: 66, r: 42, mutate: gone('cloud2') },
    { id: 'd-bird', label: 'a bird has flown away', cx: 356, cy: 96, r: 34, mutate: gone('bird1') },
    { id: 'd-crate', label: 'the crate holds oranges now', cx: 216, cy: 448, r: 36, mutate: set('crate1', { fruit: '#f2994a' }) },
    { id: 'd-book', label: 'the book left the bench', cx: 320, cy: 452, r: 34, mutate: set('bench', { book: null }) },
    { id: 'd-window', label: 'a window lit up', cx: 500, cy: 330, r: 34, mutate: tweak('house2', (h) => { h.windows[1].lit = true; }) },
  ];
  return {
    id: 'market', name: 'Market Square', sub: 'Noon at the market — seven changes hide here',
    diffs: 7, par: 150, backdrop: 'market', items, diffPool,
    sky: ['#5aa7dd', '#9fd0ee', '#d8eef7'],
  };
}

// ---------------------------------------------------- 3. Observatory Night
function observatoryScene(seed) {
  const rng = makeRng(seed * 15485863 + 37);
  const items = [
    { id: 'stars', kind: 'stars', stars: starField(rng, 110) },
    { id: 'moon', kind: 'moon', x: 508, y: 78, s: 1, sky: '#1e3054' },
    { id: 'cloud1', kind: 'cloud', x: 150, y: 70, s: 0.8, phase: 0.7, color: 'rgba(120,140,180,0.5)' },
    { id: 'cloud2', kind: 'cloud', x: 368, y: 110, s: 0.62, phase: 2.9, color: 'rgba(120,140,180,0.45)' },
    { id: 'mt1', kind: 'mountain', x: 110, y: 396, w: 340, h: 150, color: '#33456b', snow: true },
    { id: 'mt2', kind: 'mountain', x: 500, y: 396, w: 320, h: 118, color: '#2b3d61', snow: true },
    { id: 'pine1', kind: 'pine', x: 52, y: 420, s: 1.05, leaf: '#26503e', snow: true, phase: 0.3 },
    { id: 'pine2', kind: 'pine', x: 116, y: 432, s: 0.82, leaf: '#2d5c46', snow: true, star: true, phase: 1.8 },
    { id: 'pine3', kind: 'pine', x: 548, y: 424, s: 1.1, leaf: '#26503e', snow: true, phase: 3.4 },
    { id: 'pine4', kind: 'pine', x: 486, y: 438, s: 0.78, leaf: '#2d5c46', snow: false, phase: 5.1 },
    { id: 'owl', kind: 'owl', x: 84, y: 330, s: 0.95, color: '#8a6a4a', phase: 1.1 },
    { id: 'house1', kind: 'house', x: 128, y: 440, w: 104, h: 92, wall: '#cdb9a0', roof: '#7a3b3b', door: '#4a3428', doorAt: 0.36, chimney: true, smoke: true, phase: 0.9, wreath: true, number: '5',
      windows: [{ dx: 10, dy: 16, lit: true, box: true }, { dx: 70, dy: 16, lit: true }, { dx: 72, dy: 56, lit: false }] },
    { id: 'observatory', kind: 'observatory', x: 262, y: 444, w: 158, h: 126, wall: '#a8b4c4', dome: '#5a7d9c', door: '#33506e', scope: '#c0392b', scopeAngle: -0.72, beacon: true,
      windows: [{ dx: 14, dy: 24, lit: true }, { dx: 118, dy: 24, lit: true }, { dx: 16, dy: 70, lit: false }] },
    { id: 'house2', kind: 'house', x: 446, y: 444, w: 92, h: 78, wall: '#b9c4a8', roof: '#3f5a6e', door: '#33506e', doorAt: 0.14, chimney: true, smoke: false,
      windows: [{ dx: 52, dy: 14, lit: true, box: true }, { dx: 54, dy: 48, lit: true }] },
    { id: 'sign', kind: 'sign', x: 58, y: 496, s: 0.85, text: 'STAR HILL', w: 132, board: '#4a3a5e', fontSize: 18 },
    { id: 'lamp1', kind: 'lamp', x: 116, y: 488, h: 82, on: true },
    { id: 'lamp2', kind: 'lamp', x: 440, y: 486, h: 82, on: true },
    { id: 'bench', kind: 'bench', x: 286, y: 490, w: 94, color: '#5a7d9c', book: '#f2c94c' },
    { id: 'cat', kind: 'cat', x: 512, y: 490, s: 0.85, color: '#3c3c4c', stripes: false, collar: '#e85d75', phase: 4.0 },
    { id: 'fence1', kind: 'fence', x: 8, y: 472, w: 150, color: '#6d5a44' },
    { id: 'flowers1', kind: 'flowers', flowers: flowerRow(rng, 240, 440, 458, 14, ['#b388eb', '#ffffff', '#e85d75']) },
    { id: 'fireflies', kind: 'fireflies', flies: Array.from({ length: 16 }, () => ({
      x: randRange(rng, 20, 580), y: randRange(rng, 360, 470), phase: rng() * 6.28,
    })) },
    { id: 'grass1', kind: 'grass', color: '#2d5c46', tufts: grassTufts(rng, 8, 592, 452, 494, 34) },
  ];
  const diffPool = [
    { id: 'd-moon', label: 'the moon became a crescent', cx: 508, cy: 78, r: 42, mutate: set('moon', { crescent: true }) },
    { id: 'd-scope', label: 'the telescope turned teal', cx: 385, cy: 238, r: 42, mutate: set('observatory', { scope: '#2a9d8f' }) },
    { id: 'd-window', label: 'an observatory window went dark', cx: 392, cy: 356, r: 36, mutate: tweak('observatory', (o) => { o.windows[1].lit = false; }) },
    { id: 'd-lamp', label: 'a lamp went out', cx: 440, cy: 392, r: 38, mutate: set('lamp2', { on: false }) },
    { id: 'd-owl', label: 'the owl flew off', cx: 84, cy: 306, r: 38, mutate: gone('owl') },
    { id: 'd-star', label: 'the pine lost its star', cx: 116, cy: 312, r: 34, mutate: set('pine2', { star: false }) },
    { id: 'd-sign', label: 'Star Hill became Star Hall', cx: 58, cy: 406, r: 46, mutate: set('sign', { text: 'STAR HALL' }) },
    { id: 'd-roof', label: 'the cottage roof turned blue', cx: 180, cy: 326, r: 42, mutate: set('house1', { roof: '#3a6ea5' }) },
    { id: 'd-collar', label: 'the cat wears a gold collar', cx: 530, cy: 472, r: 36, mutate: set('cat', { collar: '#f2c94c' }) },
    { id: 'd-smoke', label: 'the chimney smoke stopped', cx: 210, cy: 306, r: 38, mutate: set('house1', { smoke: false }) },
    { id: 'd-wreath', label: 'the door wreath is gone', cx: 178, cy: 406, r: 34, mutate: set('house1', { wreath: false }) },
    { id: 'd-number', label: 'house number 5 became 6', cx: 205, cy: 402, r: 32, mutate: set('house1', { number: '6' }) },
    { id: 'd-snow', label: 'a pine lost its snow', cx: 548, cy: 330, r: 44, mutate: set('pine3', { snow: false }) },
    { id: 'd-cloud', label: 'a night cloud drifted off', cx: 150, cy: 70, r: 42, mutate: gone('cloud1') },
    { id: 'd-beacon', label: 'the dome beacon went out', cx: 341, cy: 228, r: 34, mutate: set('observatory', { beacon: false }) },
    { id: 'd-book', label: 'the book left the bench', cx: 352, cy: 456, r: 34, mutate: set('bench', { book: null }) },
    { id: 'd-window2', label: 'a cottage window lit up', cx: 212, cy: 416, r: 34, mutate: tweak('house1', (h) => { h.windows[2].lit = true; }) },
    { id: 'd-dome', label: 'the dome turned violet', cx: 300, cy: 282, r: 44, mutate: set('observatory', { dome: '#7a5aa0' }) },
  ];
  return {
    id: 'observatory', name: 'Observatory Night', sub: 'Nine changes under the stars — the final picture',
    diffs: 9, par: 240, backdrop: 'night', items, diffPool,
    sky: ['#101c38', '#1d2f56', '#33507e', '#4a6a96'],
  };
}

export const SCENE_BUILDERS = [harborScene, marketScene, observatoryScene];

// Build one level: scene + the chosen differences + both item lists.
export function buildLevel(index, seed) {
  const scene = SCENE_BUILDERS[index](seed + index * 101);
  const rng = makeRng(seed * 31 + index * 977 + 7);
  const chosen = pickSpaced(rng, scene.diffPool, scene.diffs, 74);
  const rightItems = structuredClone(scene.items);
  for (const diff of chosen) diff.mutate(rightItems);
  return { scene, diffs: chosen, leftItems: scene.items, rightItems };
}

// --------------------------------------------------------------- backdrops
function paintSky(g, scene) {
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  scene.sky.forEach((c, i) => grad.addColorStop(i / (scene.sky.length - 1), c));
  g.fillStyle = grad;
  g.fillRect(0, 0, PANEL_W, PANEL_H);
}

function paintHarbor(g, t) {
  // distant headland
  g.fillStyle = 'rgba(110,140,175,0.55)';
  g.beginPath();
  g.moveTo(0, 324); g.quadraticCurveTo(180, 292, 360, 318);
  g.quadraticCurveTo(500, 336, 600, 322); g.lineTo(600, 340); g.lineTo(0, 340);
  g.closePath(); g.fill();
  // quay
  g.fillStyle = '#b8a88e'; g.fillRect(0, 326, PANEL_W, 48);
  g.fillStyle = '#a08e72'; g.fillRect(0, 326, PANEL_W, 7);
  g.strokeStyle = 'rgba(90,74,52,0.35)'; g.lineWidth = 1.6;
  for (let x = 24; x < PANEL_W; x += 48) {
    g.beginPath(); g.moveTo(x, 334); g.lineTo(x - 8, 372); g.stroke();
  }
  g.beginPath(); g.moveTo(0, 352); g.lineTo(PANEL_W, 352); g.stroke();
  // water
  const water = g.createLinearGradient(0, 374, 0, PANEL_H);
  water.addColorStop(0, '#5d9db8');
  water.addColorStop(0.35, '#3f7fa3');
  water.addColorStop(1, '#2c5f84');
  g.fillStyle = water; g.fillRect(0, 374, PANEL_W, PANEL_H - 374);
  // sun glitter path
  g.fillStyle = 'rgba(255,220,150,0.28)';
  for (let i = 0; i < 22; i++) {
    const y = 384 + i * 5.4;
    const w = 26 + i * 4.4 + Math.sin(t * 2 + i * 1.7) * 9;
    g.beginPath(); g.ellipse(438 + Math.sin(i * 2.3) * 12, y, w / 2, 2.1, 0, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.fillRect(0, 372, PANEL_W, 2.6);
}

function paintMarket(g) {
  // rooftops silhouette behind the square
  g.fillStyle = 'rgba(120,150,185,0.4)';
  g.beginPath();
  g.moveTo(0, 372);
  for (const [x, h] of [[0, 300], [70, 268], [140, 306], [215, 282], [360, 290], [440, 264], [520, 302], [600, 284]]) {
    g.lineTo(x, h); g.lineTo(x + 36, h + 18);
  }
  g.lineTo(600, 372); g.closePath(); g.fill();
  // plaza
  const plaza = g.createLinearGradient(0, 368, 0, PANEL_H);
  plaza.addColorStop(0, '#d9c49a');
  plaza.addColorStop(1, '#b89a6e');
  g.fillStyle = plaza; g.fillRect(0, 368, PANEL_W, PANEL_H - 368);
  // cobble arcs
  g.strokeStyle = 'rgba(120,94,58,0.4)'; g.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = 392 + row * 26;
    for (let x = -20 + (row % 2) * 26; x < PANEL_W + 20; x += 52) {
      g.beginPath(); g.arc(x, y, 25, 0.15, Math.PI - 0.15); g.stroke();
    }
  }
  // central medallion
  g.strokeStyle = 'rgba(160,90,60,0.55)'; g.lineWidth = 4;
  circ(g, 300, 452, 44); g.stroke();
  g.lineWidth = 2.4; circ(g, 300, 452, 32); g.stroke();
  g.fillStyle = 'rgba(160,90,60,0.5)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    circ(g, 300 + Math.cos(a) * 38, 452 + Math.sin(a) * 38, 3.4); g.fill();
  }
  // grass verge
  g.fillStyle = '#6fae5f'; g.fillRect(0, 366, PANEL_W, 16);
  g.fillStyle = '#5d9c50'; g.fillRect(0, 378, PANEL_W, 4);
}

function paintNight(g) {
  // rolling hills
  g.fillStyle = '#24404a';
  g.beginPath();
  g.moveTo(0, 430); g.quadraticCurveTo(160, 384, 330, 420);
  g.quadraticCurveTo(480, 450, 600, 424); g.lineTo(600, 500); g.lineTo(0, 500);
  g.closePath(); g.fill();
  const ground = g.createLinearGradient(0, 420, 0, PANEL_H);
  ground.addColorStop(0, '#2c5240');
  ground.addColorStop(1, '#1d3a2c');
  g.fillStyle = ground;
  g.beginPath();
  g.moveTo(0, 452); g.quadraticCurveTo(220, 424, 420, 448);
  g.quadraticCurveTo(530, 460, 600, 450); g.lineTo(600, 500); g.lineTo(0, 500);
  g.closePath(); g.fill();
  // moonlit path
  g.fillStyle = 'rgba(220,214,190,0.5)';
  g.beginPath();
  g.moveTo(322, 446); g.lineTo(362, 446); g.lineTo(398, 500); g.lineTo(286, 500);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(160,150,120,0.55)';
  for (const [x, y, w] of [[338, 458, 30], [334, 474, 40], [330, 490, 50]]) {
    g.beginPath(); g.ellipse(x, y, w / 2, 4, 0, 0, Math.PI * 2); g.fill();
  }
}

// Draw one whole panel: backdrop, then items in list order.
export function drawPanel(g, level, items, t) {
  paintSky(g, level.scene);
  if (level.scene.backdrop === 'harbor') paintHarbor(g, t);
  else if (level.scene.backdrop === 'market') paintMarket(g);
  else paintNight(g);
  for (const item of items) {
    if (item.kind === 'stars') {
      for (const s of item.stars) {
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.phase));
        g.fillStyle = `rgba(240,246,255,${tw})`;
        circ(g, s.x, s.y, s.r); g.fill();
        if (s.r > 1.7) {
          g.strokeStyle = `rgba(240,246,255,${tw * 0.6})`; g.lineWidth = 1;
          g.beginPath();
          g.moveTo(s.x - 5, s.y); g.lineTo(s.x + 5, s.y);
          g.moveTo(s.x, s.y - 5); g.lineTo(s.x, s.y + 5);
          g.stroke();
        }
      }
    } else if (item.kind === 'fireflies') {
      for (const f of item.flies) {
        const fx = f.x + Math.sin(t * 0.7 + f.phase) * 12;
        const fy = f.y + Math.cos(t * 0.9 + f.phase * 1.3) * 8;
        const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.4 + f.phase * 3));
        const grad = g.createRadialGradient(fx, fy, 0, fx, fy, 11);
        grad.addColorStop(0, `rgba(255,240,150,${0.85 * glow})`);
        grad.addColorStop(1, 'rgba(255,240,150,0)');
        g.fillStyle = grad; circ(g, fx, fy, 11); g.fill();
        g.fillStyle = `rgba(255,250,200,${glow})`; circ(g, fx, fy, 1.9); g.fill();
      }
    } else {
      drawItem(g, item, t);
    }
  }
  // soft vignette so panels read as framed pictures
  const vig = g.createRadialGradient(300, 250, 260, 300, 250, 470);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,16,30,0.18)');
  g.fillStyle = vig; g.fillRect(0, 0, PANEL_W, PANEL_H);
}
