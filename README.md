# Twin Harbors — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/lucaslml0/spot-diff-20261217/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/lucaslml0/spot-diff-20261217/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Three pictures, each painted twice. The right-hand twin hides a handful of
changes — a roof repainted, a gull flown away, a sign that gained a letter,
a clock that jumped an hour. Find them all.

Every scene is drawn procedurally on a canvas (no image assets, no
libraries, no network requests): **Harbor Dawn** hides 5 differences,
**Market Square** hides 7, and **Observatory Night** hides 9. Which
differences are planted is chosen from a larger pool by a seeded RNG, so
`?seed=N` always deals the same game, and a fresh visit deals a new one.
Clouds drift, boats bob, cats blink and fireflies wander — identically in
both panels, so motion never gives the game away.

## How to play

- **Click** a difference in either picture to ring it on both panels.
  The counter at the top shows how many are left, with a dot per difference.
- **Wrong guesses** cost +5 seconds and 25 points, and break your combo.
- **Combos**: find differences in quick succession for bonus points.
- **Hints** (3 per picture, −50 points) pulse rings around one hiding place.
- Finish a picture quickly for a speed bonus; finish all three for a
  star rating based on mistakes and hints used.

## Controls

| Input | Action |
| --- | --- |
| Mouse click / tap | Mark a difference (either picture) |
| Arrow keys or WASD | Move the magnifier (Shift = faster) |
| Enter / Space | Mark at the magnifier |
| H | Spend a hint |
| P / Esc | Pause / resume |
| R | Restart the picture |
| M | Mute / unmute sound |

Sound effects (find chimes that climb with your combo, a wrong-guess buzz,
hint arpeggio, win fanfare) are synthesized with WebAudio — no audio files.

## Running it

The game is static files under `game/` with no build step. Serve the folder
with any static server and open `game/index.html` in a desktop browser; it
plays fully offline.

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot states for the entry are reproducible with
`?shot=cover|play|hint|end&seed=7`; `node take-shots.mjs shots` regenerates
the four JPEGs in `screenshots/`, and `node take-shots.mjs playtest` drives
a scripted playthrough in headless Chromium.

## Layout

- `game/index.html` — page shell and styles
- `game/src/art.js` — procedural vector art for every object in a picture
- `game/src/scenes.js` — the three scenes, backdrops and difference pools
- `game/src/main.js` — game state, HUD, input, overlays, screenshot states
- `game/src/audio.js` — WebAudio sound synthesis
- `game/src/rng.js` — seeded RNG helpers
- `main.ts` — hand-in step: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` (deterministic; see its header)

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=w8dfntsk&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
