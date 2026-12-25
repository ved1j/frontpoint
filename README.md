# Frontpoint

A first-person ice climbing game that runs in the browser. Swing two ice picks up a frozen north face, one mouse button per hand.

![Title screen: a climber with two ice tools on a wall of blue ice](docs/title.jpg)

- Six story climbs, plus an endless free solo mode
- Rock belts to leap, falling ice, jets, a searchlight and a storm
- Medals and gear upgrades
- Weather you can switch on and off: snowfall, wind, fog, heavy cloud and lightning
- All graphics and sound are generated in code, with no photo textures or audio files

## Play

The game loads its models with `fetch`, so it needs a local web server:

```bash
python3 -m http.server 8791 --directory game
```

Then open http://localhost:8791. There is no build step. You need an internet connection, because three.js, pako and the fonts load from public CDNs.

## Controls

| Action | Mouse and keyboard | Gamepad |
| --- | --- | --- |
| Left pick | Left mouse or A | Left trigger |
| Right pick | Right mouse or D | Right trigger |
| Aim | Move the mouse | Left stick |
| Leap | Space | A |
| Ice screw (both picks in) | F | X |
| Pause | Esc or P | Start |
| Weather | 1 to 5 while climbing | Use the pause menu |

On a touch screen, tap the ice left or right of centre.

## What's where

| Path | What it does |
| --- | --- |
| `game/index.html` | Page, menus and styles |
| `game/js/levels.js` | The climbs, times of day and gear |
| `game/js/game.js` | Climbing, hazards, menus and saving |
| `game/js/world.js` | Ice wall, lighting, snow and rendering |
| `game/js/bake.js` | Generated textures and painted skies |
| `game/js/weather.js` | The weather switches |
| `game/js/models.js` | Climbers, tools, rope and loose ice |
| `game/js/audio.js` | Generated sound |
| `game/models.json` | The finished 3D models |
| `sculpt/` | Python scripts that sculpt those models |

You don't need `sculpt/` to play. Its scripts save their work in `sculpt/out/`, and `export.py` packs the results into `game/models.json`.
