# Gobble Dash — The Great Turkey Escape

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/udgraphiccs/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/udgraphiccs/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Thanksgiving is coming, and one turkey refuses to be dinner. **Gobble Dash** is a
side-scrolling escape game: run 1,200 metres from the farmyard, through the barn
and past the kitchen oven, out to the forest — while the farmer chases you with
his pitchfork and carving knives rain from the sky.

An entry in the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step — the whole game is static
files under `game/`.

- **Space / ↑ / W / click** — jump
- **↓ / S (hold)** — slide under low branches and heat lamps
- **Shift / X** — dash away from the farmer (4 s cooldown)
- **P** — pause, **M** — mute, **R** — restart

Jump fences, hay bales, crates and the oven. Slide under branches and heat
lamps. Grab corn for points (golden corn is worth triple). Every stumble lets
the farmer gain on you — if he catches you, or your three hearts run out,
you're caught. Reach the forest gate at 1,200 m and you're free.

## Layout

- `game/` — the game itself: `index.html` plus `src/` modules, one job each
  (`config`, `random`, `input`, `audio`, `turkey`, `farmer`, `hazards`,
  `world`, `render`, `shots`, `main`). All art is drawn in code and all
  sound is synthesized with WebAudio — no assets to load.
- `screenshots/` — four renders of the game itself: title, farmyard run,
  kitchen run, escaped.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local playtesting.

## License

MIT — see [LICENSE](LICENSE).
