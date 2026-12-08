---
name: run-hexgl
description: Run, start, launch, screenshot, drive and test HexGL (the static HTML5/WebGL racing game). Use to see the menu or in-game view, press keys, eval JS in the page, or run the QUnit tests (ci-chrome).
---

HexGL is a static site (no build step, no npm deps). The driver serves it with a tiny built-in Node
static server and controls headless Chrome/Edge over raw CDP (Node's global `WebSocket`, zero
dependencies). Verified on Windows 11, Node 26, Chrome 158 (Edge is the fallback).

All paths are relative to the `HexGL/` unit dir (the git root is its parent). Run the commands
from `HexGL/`; the server serves the current directory.

## Prerequisites
- Node >= 22 (global `WebSocket`/`fetch`) and Chrome, Chromium or Edge.
- Another browser: `set CHROME_BIN=<path>` (bash: `export CHROME_BIN=...`).
- Nothing to install or build.

## Run (agent path)

```bash
D=.claude/skills/run-hexgl/driver.mjs
node $D start                      # static server :8765 + headless browser (CDP :9333)
node $D smoke "$TEMP/hexgl-shots"  # menu -> Start -> load -> in-game, drives the ship, 2 screenshots
node $D stop
```

`smoke` writes `1-menu.png` and `2-ingame.png` (expect the HexGL menu, then the ship on the
START line with the speed HUD and "GO"). Look at them.

Other commands (page must already be loaded via `nav` or `smoke`):

```bash
node $D nav "?quality=0&hud=1"     # load a URL path/query; optional 2nd arg = settle ms
node $D click "#start"             # CSS selector -> real mouse click at its center
node $D key up 600                 # hold a key (up/down/left/right/space/enter/escape or a letter) for 600 ms
node $D eval "document.title"      # evaluate JS, prints JSON
node $D eval "hexGL.active"
node $D wait "document.getElementById('step-4').style.display==='block'" 60000   # poll a JS expression until truthy
node $D ss out/shot.png            # screenshot of current page
```

Game flow to drive by hand: `#start` -> `#step-2` ("Click to continue") -> loading (`#step-3`) -> game
(`#step-4`, `window.hexGL` is the game object). URL params `controlType`, `quality` (0-3), `hud`,
`godmode` preset the menu options.

## Tests
QUnit suite, no Node needed. Opens `formation/tests/index.html` headless and exits 0/1/2:

```bash
cmd //c "formation\\tests\\ci-chrome.bat"     # Windows; on Linux: bash formation/tests/ci-chrome.sh
```

Prints `STATUT=TESTS_REUSSIS CODE=0` on success; on failure a `rapport_erreur.html` is left in
`formation/tests/` (gitignored).

## Run (human path)
Serve `HexGL/` over HTTP (e.g. `node $D start`, then open `http://127.0.0.1:8765/` in a normal browser). The README's `python -m SimpleHTTPServer` is Python 2 only.

## Gotchas
- WebGL in headless runs on software GL: the driver passes `--use-angle=swiftshader
  --enable-unsafe-swiftshader`. Keep those flags if you launch a browser yourself.
- Serve the game over HTTP (the driver's server), not `file://`; only the QUnit page is meant for `file://`.
- `hexGL.active` is already `true` while assets are loading; wait on `#step-4` being displayed instead.
- `smoke` uses `?quality=0` (software rendering is slow at the default VERY HIGH). Initial load is near
  instant locally, so the "game active after N ms" figure is small.
- Keyboard input is sent as raw CDP `rawKeyDown`/`keyUp` with virtual key codes (the game reads
  `keyCode`); pass the hold-duration arg of `key` for sustained input.
- Each command opens a fresh CDP connection. Only console errors/warnings/exceptions are printed;
  set `HEXGL_LOGS=1` to print all (Chrome replays recent logs on connect, so expect repeats).
- State (ports, pids) lives in `$TEMP/hexgl-driver.json`; ports 8765/9333 are hardcoded. If a
  previous run crashed, `node $D stop` then `start` (start also auto-stops a stale one).
- The driver kills the browser/server by pid with `taskkill /T` on Windows, so `stop` takes ~1 s.

## Troubleshooting
- `No Chrome/Edge found. Set CHROME_BIN.` -> set `CHROME_BIN` to the browser executable.
- `run \`start\` first` -> no state file; run `start`.
- `selector not found: #...` -> wrong step of the flow; take a `ss` and check which `#step-N` is visible.
