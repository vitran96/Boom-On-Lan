#!/usr/bin/env node
// Exports the Godot project to a runnable Linux or Windows build with the toolchain pinned in flake.nix.
import { spawnSync } from 'node:child_process';
import { constants, existsSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { cp } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const TARGETS = {
  linux: { preset: 'Linux', binary: 'BomOnLan.x86_64' },
  windows: { preset: 'Windows', binary: 'BomOnLan.exe' },
};
const USAGE = `Usage: node scripts/build-game.mjs [--target linux|windows] [--no-assets] [--debug]

Exports Client/ to build/<target>/. Start it with build/linux/run.sh or build/windows/BomOnLan.exe.
Runs on Linux. Needs Client/Assets, see scripts/import-assets.mjs. Enters the Nix dev shell by itself;
the first run downloads Godot and its export templates (about 1.3 GB).

  --target <os>  linux (default) or windows
  --no-assets    leave Assets/ out; the game needs it next to the binary to be playable
  --debug        debug export instead of release
  --help         show this text`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(command, args, env = {}) {
  const { status, error } = spawnSync(command, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (error) fail(`Cannot run ${command}: ${error.message}`);
  if (status !== 0) fail(`${command} failed (exit ${status})`);
}

let values;
try {
  ({ values } = parseArgs({
    options: {
      target: { type: 'string', default: 'linux' },
      'no-assets': { type: 'boolean' },
      debug: { type: 'boolean' },
      help: { type: 'boolean' },
    },
  }));
} catch (e) {
  fail(`${e.message}\n\n${USAGE}`);
}
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

if (!Object.hasOwn(TARGETS, values.target)) fail(`Unknown target: ${values.target}\n\n${USAGE}`);
const target = TARGETS[values.target];

const root = resolve(import.meta.dirname, '..');
const client = join(root, 'Client');
const assets = join(client, 'Assets');
if (!values['no-assets'] && !existsSync(join(assets, 'fx'))) fail('Client/Assets is missing. Run: node scripts/import-assets.mjs <folder>');

const { GODOT, GODOT_TEMPLATES } = process.env;
if (!GODOT || !GODOT_TEMPLATES) {
  run('nix', ['develop', root, '--command', process.execPath, import.meta.filename, ...process.argv.slice(2)]);
  process.exit(0);
}

const out = join(root, 'build', values.target);
const binary = join(out, target.binary);
const pck = join(out, 'BomOnLan.pck');
mkdirSync(out, { recursive: true });
for (const file of [binary, pck]) rmSync(file, { force: true });

// Godot only looks for templates in its data dir, so give it a private one instead of using ~/.
const home = join(root, 'build/.godot-home');
const link = join(home, 'godot/export_templates');
mkdirSync(join(home, 'godot'), { recursive: true });
rmSync(link, { force: true });
symlinkSync(GODOT_TEMPLATES, link);
const env = { XDG_DATA_HOME: home, XDG_CONFIG_HOME: home, XDG_CACHE_HOME: home };

run(GODOT, ['--headless', '--path', client, '--import'], env);
run(GODOT, ['--headless', '--path', client, values.debug ? '--export-debug' : '--export-release', target.preset, binary], env);
for (const file of [binary, pck]) if (!existsSync(file)) fail(`Export did not create ${file}`);

// The game reads Assets/ from disk, relative to the working directory once exported.
if (!values['no-assets']) await cp(assets, join(out, 'Assets'), { recursive: true, mode: constants.COPYFILE_FICLONE });
if (values.target === 'linux') writeFileSync(join(out, 'run.sh'), '#!/bin/sh\ncd "$(dirname "$0")" && exec ./BomOnLan.x86_64 "$@"\n', { mode: 0o755 });
console.log(`Built ${out}`);
