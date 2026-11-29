# Ember Clash — a two-player 3D fighting game

[![make.fun best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) [![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alifah2130/best-two-player-fighting-game-20261129-1200-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) [![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alifah2130/best-two-player-fighting-game-20261129-1200-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Two original fighters, one keyboard, one ember-lit arena. Best of three
rounds, 60-second timer, health and meter bars, blocking, and distinct
moves with different reach and recovery.

- **Kestrel, the Ember Hawk** — fast, long reach. Special: Ember Rush, a
  dashing strike that trails fire.
- **Boulder, the Mountain** — slow, heavy hits. Special: Quake Slam, a
  shockwave slam that shakes the arena.

## Controls

| | Player 1 (Kestrel) | Player 2 (Boulder) |
|---|---|---|
| Move | A / D | Arrow Left / Right |
| Jump | W | Arrow Up |
| Block | S | Arrow Down |
| Jab | F | Numpad 1 (or ,) |
| Heavy | G | Numpad 2 (or .) |
| Special | H | Numpad 3 (or /) |

Enter starts a match and rematches. P pauses, M mutes. Landing hits
fills your meter; a half-full meter unleashes your special.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and DOM HUD (health, meter, timer, banners)
- `game/src/config.js` — all tuning numbers (moves, speeds, keys)
- `game/src/rules.js` — pure combat math, tested in Node (`node --test tests/`)
- `game/src/fighter.js` — fighter state machine and procedural 3D body
- `game/src/arena.js` — the stage, lights, braziers, ember drift, camera
- `game/src/effects.js` — sparks, dust, shockwaves, screen shake, hit-stop
- `game/src/hud.js` — DOM health/meter/timer/banner/panel updates
- `game/src/audio.js` — synthesized WebAudio sound effects, no audio files
- `game/src/input.js` — two-player keyboard state on one keyboard
- `game/src/shots.js` — staged scenes for the entry screenshots (`?shot=`)
- `game/src/game.js` — the match: rounds, timer, hit detection, banners
- `game/src/main.js` — bootstrap and fixed-step loop
- `game/vendor/three.module.min.js` — vendored Three.js r160 (MIT)
- `screenshots/` — 1-cover, 2-special, 3-title, 4-ko
- `main.ts` — copies game/ + screenshots/ and writes dossier.json
