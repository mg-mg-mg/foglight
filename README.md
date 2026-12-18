[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/mg-mg-mg/foglight/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mg-mg-mg/foglight/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# FOGLIGHT — a duel of lamplighters

A two-player card duel played on a foggy harbour pier, written as plain static files: HTML, ES
modules, Canvas 2D and WebAudio, with no library, no build step and no network request.

Two lamplighters fight over three lamp posts. Each post is bound to a Wick and worth Glow
(I · TIDE · 1, II · THORN · 2, III · EMBER · 3). Play one card a turn onto an empty seat; the
higher power takes the post and its Glow. Its own Wick adds 2, FLARE adds 3, ECHO adds 2 per
other card of that Wick you played this round, SNUFF blanks the rival's card, CHOKE drains 2 Oil
from whoever loses the post, KINDLE returns 2 Oil. First to 12 Light wins the pier; lose all
20 Oil and your lamp goes out. Both hands are open — you can read every card the Snuffer holds,
and its readied card is shown before you commit.

Play it: serve `game/` from any static server and open `game/index.html` in desktop Chrome
(`node serve.ts`, then http://localhost:8080).

- `game/index.html` — the page
- `game/src/` — one module per job: `cards`, `rules`, `state`, `ai`, `theme`, `rng`, `input`,
  `audio`, `scene-title`, `scene-table`, `scene-result`, `shots`, and `draw/` for card, board,
  HUD, scenery and effects
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`, writes `dossier.json`
- `shots.json` — the query each screenshot was taken with

Entry for make.fun's [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) bounty (best-card-game-20261218-0000). MIT licensed.
