import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';

const run = (...args) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'build-game.mjs'), ...args], { encoding: 'utf8' });

test('--help only prints usage and unknown options are rejected', () => {
  const help = run('--help');
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^Usage:/);
  assert.equal(run('--relase').status, 1);
  assert.match(run('--target', 'mac').stderr, /Unknown target: mac/);
});
