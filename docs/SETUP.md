# Set up, build and play

Boom-On-Lan is a Godot 4.7 project in `Client/`. It is written in GDScript, so there is nothing to compile: you either run the project directly with Godot, or export a standalone game for Linux or Windows.

You always need the game assets, whichever way you play. They are proprietary and not in this repo: ask the author for them (see the [README](../README.md)).

| I want to | Go to |
|---|---|
| Play a build somebody gave me | [Play a finished build](#play-a-finished-build) |
| Run the project from source | [Run from source](#run-from-source) |
| Make a Linux or Windows build | [Build](#build) |
| Learn the screens and keys | [How to play](#how-to-play) |

## Play a finished build

Builds from GitHub do not contain the assets. Put the `Assets` folder next to the game so it looks like this:

```
BomOnLan.exe        (Linux: BomOnLan.x86_64 and run.sh)
BomOnLan.pck
Assets/
  charte/  emote/  fx/  fxasset/
```

- **Windows:** double-click `BomOnLan.exe`. It is not signed, so SmartScreen may warn: choose "More info", then "Run anyway".
- **Linux:** unpack the `.tar.gz` and start `./run.sh`. Use the script, not the binary: the game looks for `Assets/` in the folder it is started from, and `run.sh` switches to the right one.

## Run from source

Use Godot **4.7.2**, the standard version (not .NET).

### Linux

```sh
git clone <repo url> && cd Boom-On-Lan
mise trust && mise install                       # Godot, Node and Python, in the pinned versions
node scripts/import-assets.mjs <assets folder>   # copies about 1.7 GB to Client/Assets
godot --path Client
```

[mise](https://mise.jdx.dev) is optional: Godot 4.7.2 and Node installed any other way work too. Python and uv are only needed for the generators in `Client/tools/`; run those with `mise //Client:py tools/<name>.py`, which installs their packages by itself.

### Windows

1. Download `Godot_v4.7.2-stable_win64.exe.zip` from the [Godot 4.7.2 release](https://github.com/godotengine/godot/releases/tag/4.7.2-stable) and unzip it.
2. Install [Node.js](https://nodejs.org), then in the repo folder run `node scripts/import-assets.mjs <assets folder>`.
3. Run `<path to>\Godot_v4.7.2-stable_win64.exe --path Client`.

### About the assets

`import-assets.mjs` searches the folder you give it, up to 3 levels deep, for the one that holds `fx/`, `charte/`, `emote/` and `fxasset/`. They must already be decoded: original `.idx`/`.idd` packs do not work.

If you copy the files by hand instead, make sure `Client/Assets/.gdignore` exists (an empty file). Without it Godot tries to import all 1.7 GB.

## Build

### On GitHub (Linux and Windows)

The [`Build game`](../.github/workflows/build.yml) workflow runs when a push changes the game or the build script. Open the run in the Actions tab and download `BomOnLan-linux` or `BomOnLan-windows` (you must be signed in to GitHub). Then [add the assets](#play-a-finished-build).

### On a Linux machine

You need Node, [Nix](https://nixos.org/download) with flakes enabled, and the assets imported as above.

```sh
node scripts/build-game.mjs                    # build/linux, start with build/linux/run.sh
node scripts/build-game.mjs --target windows   # build/windows, copy the folder to a Windows PC
```

The first run downloads Godot and its export templates (about 1.3 GB); one download covers both targets. The result includes the assets, so do not publish it. Add `--no-assets` for a build without them, or `--debug` for a debug build.

### On a Windows machine

The build script needs Nix, so export from the Godot editor instead:

1. Open `Client/project.godot`, then install the templates with **Editor > Manage Export Templates**.
2. In **Project > Export**, pick the **Windows** preset and export to a new folder outside `Client/`, as `BomOnLan.exe`.
3. Copy `Client/Assets` next to the exported `BomOnLan.exe`.

## How to play

The game is offline, against bots or with two players on one keyboard. The interface is in Vietnamese.

1. **Login:** type any name and any password. A new name creates an account on the spot, and passwords are never checked. The two buttons above the fields switch between one and two players.
2. **Channel:** pick one in the list. A new account starts at level 99, so the beginner tab (Tập Sự, up to level 20) refuses it: use Tự Do.
3. **Lobby:** create a room with the first button at the top, and choose a mode.
4. **Room:** pick a character, a team colour and a map. To add a bot in the normal mode, click an empty slot twice: the first click locks it, the second puts a bot in.
5. **Start:** press the start button at the bottom right. The normal mode needs at least two teams. If you add no bot, one joins by itself.

### Keys in a match

| Action | One player | Two players: P1 | Two players: P2 |
|---|---|---|---|
| Move | Arrow keys | `R` `D` `F` `G` (up, left, down, right; `V` is also down) | Arrow keys |
| Place a bomb | `Space` | Left `Shift` | Right `Shift` |
| Use the selected item | `Ctrl` | Left `Ctrl` | Right `Ctrl` |
| Select the next item | `Alt` | Left `Alt` or `Z` | Right `Alt` or `/` |
| Item slots 1 to 6 | `1` to `6` | `1` to `6` | `Insert` `Home` `PageUp` `Delete` `End` `PageDown` |

`F2` shows or hides names, `F3` the marker on your player, `F6` chat balloons. Outside a match, `F1` opens the tutorial and `F10` the options.

### Known limits

- **No online or LAN matches yet.** The game can announce a room on the local network, but no screen can join one.
- **Some sounds are missing**, because the known asset copy lacks `fx/SoundTable/sound_table.json`.
- Some buttons only say that the feature is not supported.

## Troubleshooting

| Problem | Fix |
|---|---|
| No pictures, or errors about missing files | `Assets/` is missing or in the wrong place. From source it is `Client/Assets/`, in a build it is next to the binary. On Linux, start the build with `run.sh`. |
| `SoundTable JSON not found` | Expected, see the known limits. |
| `LAN discovery bind failed on port 42424` | Another copy of the game is running. Harmless for offline play. |
| The login button is grey | Fill in every name and password field. |
| "Phải có ít nhất 2 đội..." when starting | Everyone is on one team: change your team colour. |
| You want to reset accounts and progress | Delete `bnb_lan.json` in `~/.local/share/godot/app_userdata/BomOnLan Client/` (Linux) or `%APPDATA%\Godot\app_userdata\BomOnLan Client\` (Windows). |

To change the code, read [`CLAUDE.md`](../CLAUDE.md) for the architecture, the tests and the porting rules.
