// Deterministic seeded RNG (mulberry32) plus small helpers. Every scene is
// built from a seed, so a given ?seed= always paints the same twin pictures
// and hides the same differences — screenshots and replays are reproducible.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pick `count` entries from a pool whose centres stay at least `minDist`
// apart, so two differences never hide on top of each other.
export function pickSpaced(rng, pool, count, minDist) {
  const order = shuffle(rng, pool);
  const chosen = [];
  for (const cand of order) {
    if (chosen.length >= count) break;
    if (chosen.every((c) => Math.hypot(c.cx - cand.cx, c.cy - cand.cy) >= minDist)) {
      chosen.push(cand);
    }
  }
  // Relax the spacing rather than ever returning fewer than asked.
  for (const cand of order) {
    if (chosen.length >= count) break;
    if (!chosen.includes(cand)) chosen.push(cand);
  }
  return chosen;
}
