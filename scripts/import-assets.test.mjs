import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const run = (...args) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'import-assets.mjs'), ...args], { encoding: 'utf8' });
const write = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

test('finds nested assets, copies them, and protects an existing destination', (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'import-assets-'));
  t.after(() => rmSync(tmp, { recursive: true }));
  const dest = join(tmp, 'dest');
  const src = join(tmp, 'src');
  mkdirSync(src);
  assert.equal(run(src, '--dest', dest).status, 1, 'no assets in the folder');

  const assets = join(src, 'Game/Client/Assets');
  write(join(assets, 'fx/ObjectTable/ObjectTable/objecttable.json'), 'new');
  for (const pack of ['charte', 'emote', 'fxasset']) write(join(assets, pack, 'a.txt'), pack);
  const table = join(dest, 'fx/ObjectTable/ObjectTable/objecttable.json');
  assert.equal(run(src, '--dest', dest).status, 0);
  assert.equal(readFileSync(table, 'utf8'), 'new');

  write(table, 'old');
  write(join(dest, 'mine.txt'), 'mine');
  assert.equal(run(src, '--dest', dest).status, 1, 'refuses a non-empty destination');
  assert.equal(readFileSync(table, 'utf8'), 'old');
  assert.equal(run(src, '--dest', dest, '--force').status, 0);
  assert.equal(readFileSync(table, 'utf8'), 'new');
  assert.equal(readFileSync(join(dest, 'mine.txt'), 'utf8'), 'mine');
});
