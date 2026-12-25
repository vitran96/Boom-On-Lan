# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Claude format is the source of truth; `AGENTS.md`, `GEMINI.md` and `.agents/skills/` only point here and to `.claude/`. Run the `ai-agnostic-sync` skill after editing.

## What this is

A Godot 4.7 (GDScript only) port of the original Boom Online / Crazy Arcade client, rebuilt from its decompiled code. The goal is matching the original's **behavior**, not its structure. There is no standalone server: play is offline with bots, plus a partial LAN mode.

## Commands

```sh
node scripts/import-assets.mjs <folder>   # copy decoded assets into Client/Assets (required before anything else)
godot --path Client                       # run the game
node scripts/build-game.mjs               # Linux export to build/linux, start with build/linux/run.sh
node scripts/build-game.mjs --target windows   # Windows export to build/windows
node --test scripts/*.test.mjs            # tests for the scripts

# One Godot test: most are `extends SceneTree` scripts
timeout 60 godot --headless --path Client --script res://tools/test_bomb_objects.gd
# Tests that `extends Node`/`Node2D` need their scene, or autoloads are missing
timeout 60 godot --headless --path Client res://scenes/test_map_view_integration.tscn

nix develop .#re                          # Ghidra and Wine, for the original client in out/
```

The game, build and test commands are also mise monorepo tasks, runnable from any folder: `mise tasks --all` lists them, `mise //Client:run` runs one. Tools are pinned in the root `mise.toml`; `Client/`, `docs/` and `scripts/` each have a `mise.toml` with their own tasks (`Client/` also pins uv). `boom-on-lan.code-workspace` opens those three folders in VS Code.

- **Always use `timeout`.** A failed `assert` stops the test before `quit()`, so Godot hangs instead of exiting non-zero. Look for `SCRIPT ERROR` in the output.
- `build-game.mjs` enters the `flake.nix` dev shell itself (pinned Godot and export templates, 1.3 GB on first use). `mise.toml` pins Node, Python and the Godot used for playing and testing; keep its Godot version equal to the flake's.
- `.github/workflows/build.yml` exports Linux and Windows without `Assets/`. The guide for players and new developers is `docs/SETUP.md`; keep it in step with the build script and the key map.
- `Client/tools/*.py` generate files in `Client/data/`. Run them with `mise //Client:py tools/<name>.py`: uv installs what they need from `Client/pyproject.toml` into `Client/.venv`. Add a package with `uv add <name>` in `Client/`, never with pip. `extract_vn_data.py` expects `AnalizeVNClient/` and `AnalizeTWClient/` at the repo root.

### Tests that already fail

As of 2026-12-23, 31 of the 40 `Client/tools/test_*.gd` tests pass. These 9 failed before any change of yours:

- `--script` tests: `test_kick_and_punch`, `test_cline_comparison_checks`, `test_mypage_dialog` (needs the `Session` autoload) and `test_sound_table` (needs the missing sound table).
- Scene tests: `test_airship_stage`, `test_login_and_map_modes`, `test_match_effects`, `test_npc_and_bot_ai`, `test_room_and_items`.

## Assets

`Client/Assets/` (1.7 GB, proprietary) is git-ignored and never committed. Treat it as read-only. `.gdignore` hides it from Godot, so it is **not** imported or packed: code reads it from disk with `Image.load_from_file`, `AudioStreamOggVorbis.load_from_file` and `FileAccess`.

- Use `ProjectSettings.globalize_path("res://Assets/...")` for anything that lists directories. In an exported build `DirAccess` cannot list `res://Assets`, while the globalized path is relative to the working directory (hence `run.sh`).
- Resolve sprites through the `SpriteDB` autoload. It maps a path such as `AvatarDeco/...` to the right pack (`fx`, `charte`, `emote`, `fxasset`). Each sprite is a folder with `sprite.json` and `frames/`; draw it at `anchor - offset`.
- `fx/SoundTable/sound_table.json` is missing from the known asset copy, so sounds played by ID are silent.
- Asset names come from Windows; a few references have the wrong case and fail on Linux.

## Architecture

- **Screens are data-driven.** `loading.tscn` leads to login, server select, lobby, prepare and game stage through `Session.goto()`. Most scenes only set `screen` on `scripts/screen.gd` (`prepare_stage.gd` and `shop_stage.gd` for those screens); `ScreenBuilder` then builds the UI from `data/screens/<screen>.json`. Dialogs come from `data/dialogs.json` through `dialog_manager.gd`. Change the generators (`tools/gen_screens.py`, `tools/gen_dialogs.py`) along with their JSON.
- **`Session`** (autoload) carries state between screens: account, room, map, mode, slots.
- **`map_view.gd`** is the match itself (about 4,000 lines). It runs a fixed 30 ms tick (`TICK_SEC`) and owns the grid, bombs, items and bots. Rules belong in the classes around it:
  - `scripts/objects/`: entities and attribute tables. Bombers share one chain, `cgo_bomber_base` → `cgo_bomber` → `cgo_game_bomber`. Characters are data rows, not subclasses; subclasses exist only per game mode.
  - `scripts/modes/`: a `CComponent` per game mode plus add-ons (AI, for example), and the lobby, shop and map-catalog logic.
  - `scripts/ai/`: bot goal tree and grid. `scripts/prepare/`: one waiting-room strategy per mode.
- **`object_table.gd`** loads the original animation table; object IDs in `map.json` are indexes into it.
- **Networking** is only `network_manager.gd`: ENet hosting, UDP discovery and room sync. No screen calls `join_room()`, and nothing syncs gameplay during a match. `AuthService` stores accounts in a local JSON file.

## Porting rules

Full rules are in `.claude/rules/`, role workflows are the skills in `.claude/skills/` (`architect`, `analyst`, `porter`, `godot-adapter`, `parity-review`, `qa-parity`). The essentials:

- Write Godot code from `docs/migration/specs/`. Every spec claim needs evidence (function address plus pseudocode). Write `UNKNOWN: <question>` rather than guessing.
- Never read `ca.exe.c` or `ca.exe.g.c` whole; use the `ida-pro` MCP on `ca_unpacked.exe.i64` or targeted greps. The original client folder is read-only.
- In `out/BomOnLan`, the VN `ca.exe` is packed, so Ghidra cannot decompile it usefully; the rules' `ca_unpacked.exe` is not there. The TW `CA.exe` is not packed and has an export next to it (`CA.exe.c`), but its addresses do not match the VN ones in the specs.
- Keep logic in statically typed `RefCounted`/`Resource` classes that run headless; nodes only render and pass input.
- GDScript ints are 64-bit: emulate the original's 8/16/32-bit wrap-around and float32 rounding explicitly.
- Never weaken an assertion to make a test pass. No `TODO` stubs in finished work.
- Work on a branch, not `main`. Update `parity_matrix.md` only for symbols that are finished and tested.

`docs/migration/` and `Client/docs/migration/` are diverged copies. The root one has more specs and tasks, but the rules say `docs/migration/` without naming which; check both.
