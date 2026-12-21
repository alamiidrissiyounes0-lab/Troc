import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { runNodeScript } from '../src/db/run-child-process.js';

function fakeSpawner(configure) {
  const child = new EventEmitter();
  const calls = [];
  const spawnProcess = (...args) => {
    calls.push(args);
    configure(child);
    return child;
  };
  return { child, calls, spawnProcess };
}

test('child runner passes exact Node arguments and resolves after close', async () => {
  const fake = fakeSpawner(child => queueMicrotask(() => child.emit('close', 0, null)));
  const env = { TROC_TEST_DATABASE_URL: 'postgresql://localhost/troc_test' };
  const result = await runNodeScript(['--test', 'tests/postgres-live.integration.test.mjs'], {
    spawnProcess: fake.spawnProcess, nodeExecutable: '/node', env, stdio: 'pipe'
  });
  assert.deepEqual(result, { code: 0, signal: null });
  assert.deepEqual(fake.calls[0], ['/node', ['--test', 'tests/postgres-live.integration.test.mjs'], { stdio: 'pipe', env }]);
});

test('child runner rejects a spawn error instead of leaving the stage pending', async () => {
  const failure = Object.assign(new Error('spawn failed'), { code: 'ENOENT' });
  const fake = fakeSpawner(child => queueMicrotask(() => child.emit('error', failure)));
  await assert.rejects(runNodeScript(['scripts/migrate.js'], { spawnProcess: fake.spawnProcess }), error => error === failure);
});

test('child runner resolves a signal termination distinctly from success', async () => {
  const fake = fakeSpawner(child => queueMicrotask(() => child.emit('close', null, 'SIGTERM')));
  const result = await runNodeScript(['scripts/migrate.js'], { spawnProcess: fake.spawnProcess });
  assert.deepEqual(result, { code: null, signal: 'SIGTERM' });
});

test('child runner rejects synchronous spawn failures and invalid arguments', async () => {
  const failure = Object.assign(new Error('spawn failed'), { code: 'EACCES' });
  await assert.rejects(runNodeScript(['scripts/migrate.js'], {
    spawnProcess: () => { throw failure; }
  }), error => error === failure);
  assert.throws(() => runNodeScript('--test', { spawnProcess() {} }), /NODE_ARGUMENTS_REQUIRED/);
});
