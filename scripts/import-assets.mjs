#!/usr/bin/env node
// Finds the decoded game assets inside a folder and copies them to Client/Assets.
import { constants, existsSync, readdirSync } from 'node:fs';
import { cp, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = `Usage: node scripts/import-assets.mjs <folder> [--dest <dir>] [--force]

Searches <folder> (up to 3 levels deep) for the decoded assets, the directory that
holds fx/, charte/, emote/ and fxasset/, and copies it to Client/Assets.
It does not decode original .idx/.idd packs.

  --dest <dir>  copy somewhere else (default: Client/Assets)
  --force       copy over an existing destination; extra files there are kept
  --help        show this text`;

const PACKS = ['fx', 'charte', 'emote', 'fxasset'];
const TABLE = 'fx/ObjectTable/ObjectTable/objecttable.json'; // only exists once decoded
const SOUND_TABLE = 'fx/SoundTable/sound_table.json';

function findAssets(root) {
  let level = [root];
  for (let depth = 0; depth <= 3; depth++) {
    const hit = level.find((d) => PACKS.every((p) => existsSync(join(d, p))) && existsSync(join(d, TABLE)));
    if (hit) return hit;
    level = level.flatMap((d) =>
      readdirSync(d, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
        .map((e) => join(d, e.name)));
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: { dest: { type: 'string' }, force: { type: 'boolean' }, help: { type: 'boolean' } },
  });
} catch (e) {
  fail(`${e.message}\n\n${USAGE}`);
}
const { values, positionals } = args;
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}
if (positionals.length !== 1) fail(USAGE);

const source = resolve(positionals[0]);
if (!existsSync(source)) fail(`Folder not found: ${source}`);
const dest = resolve(values.dest ?? join(import.meta.dirname, '../Client/Assets'));
const assets = findAssets(source);
if (!assets) fail(`No decoded assets (${PACKS.join('/, ')}/ and ${TABLE}) found in ${source}`);
if (assets === dest) fail('Source and destination are the same folder.');
if (existsSync(dest) && readdirSync(dest).length && !values.force) {
  fail(`${dest} is not empty. Use --force to copy over it.`);
}

console.log(`Copying ${assets} -> ${dest}`);
await mkdir(dest, { recursive: true });
// FICLONE shares disk blocks on btrfs/xfs and falls back to a normal copy elsewhere.
await Promise.all(readdirSync(assets).map((name) =>
  cp(join(assets, name), join(dest, name), { recursive: true, mode: constants.COPYFILE_FICLONE })));
console.log('Done.');
if (!existsSync(join(dest, SOUND_TABLE))) {
  console.warn(`Warning: ${SOUND_TABLE} is missing, so sounds played by ID will be silent.`);
}
