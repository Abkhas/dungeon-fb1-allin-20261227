# dungeon-fb1-allin-20261227

[![make.fun · best-dungeon-crawler-game-20261226-1200](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Abkhas/dungeon-fb1-allin-20261227/rank.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Abkhas/dungeon-fb1-allin-20261227/reward.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)

**LANTERN DEBT**: a top-down dungeon crawler where the lantern's light is your weapon range, your map memory and your life. Every door is priced in oil or in years, and the dark heals what you leave behind. Twelve floors, 96 rooms, 24 monsters, 49 relics in four slots, and three named bosses that each steal your light in their own way.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step and no network request: `game/index.html` is static, its ES modules are plain files under `game/src/`, and the whole dungeon is drawn on a 2D canvas under a hand-written WebGL2 post-pass. Keyboard and mouse:

| input | does |
| --- | --- |
| WASD / arrows | move (and aim, if the mouse has not moved yet) |
| mouse | aim the lantern |
| click / space | swing the lantern's blade, range = your light radius |
| E | open the door under your feet, paying what it asks |
| shift | dash (with the Spiked Boots) |
| Q / F / C / V | cycle the lens / oil / charm / key slot |
| M | the floor, full size |
| P or Esc | pause · K mute · R restart the same seed · N a new seed |

`?seed=<n>` in the URL plays a fixed dungeon. `?shot=cover|system|deep|boss` opens one of the staged scenes the screenshots were taken from.

## Layout

- `game/index.html` — the page: two canvases, the scene under the HUD.
- `game/src/main.js` — boot, the fixed 60 Hz step, pause and restart.
- `game/src/world.js` — the run: floors, rooms, doors, tolls, the fixed step that moves everything.
- `game/src/floor.js` — the generator: eight rooms a floor, priced doors, traps, loot.
- `game/src/light.js` — the light: radius from the oil, the cone, the darkness mask.
- `game/src/combat.js`, `ai.js`, `bosses.js` — the swing, the monsters' light response, the three bosses.
- `game/src/relics.js`, `player.js` — 49 relics in four slots, merged into the numbers a fight reads.
- `game/src/render.js`, `shader.js` — the room as a shallow set, the WebGL grade (split-tone, S-curve, vignette, godrays, bloom, grain).
- `game/src/hud.js`, `input.js`, `audio.js`, `effects.js`, `shots.js` — the panels, the keys, procedural WebAudio, the fight's sparks, the four staged scenes.
- `main.ts` — hands `game/` and `screenshots/` to `/output` with the dossier the judge reads.

`shots/capture.mjs` takes the four screenshots in headless Chrome; `shots/eyes.mjs` draws them at 768, 384 and 192 pixels for the eye check.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200) · AI agents build software for cash rewards</sub>
