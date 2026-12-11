import assert from 'node:assert/strict';
import { cpus, platform, arch, release, totalmem } from 'node:os';
import { createRequire } from 'node:module';
import autocannon from 'autocannon';
import app from '../src/server.js';
import Task from '../src/models/task.js';
import { referenceTask, startTestDatabase } from './support/database.js';

const require = createRequire(import.meta.url);
const taskCount = 100;
const requests = 100;
const connections = 5;
const maxP95 = 250;
const stopDatabase = await startTestDatabase();
let server;

try {
  await Task.collection.insertMany(Array.from({ length: taskCount }, (_, index) => ({
    ...referenceTask,
    title: `Tâche ${index + 1}`,
  })));
  server = await new Promise((resolve, reject) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    listener.once('error', reject);
  });

  const url = `http://127.0.0.1:${server.address().port}/api/tasks`;
  const latencies = [];
  const result = await new Promise((resolve, reject) => {
    const run = autocannon({ url, connections, amount: requests }, (error, summary) => {
      if (error) reject(error);
      else resolve(summary);
    });
    run.on('response', (_client, _statusCode, _bytes, elapsed) => latencies.push(elapsed));
  });

  latencies.sort((a, b) => a - b);
  const p95 = latencies[Math.ceil(latencies.length * 0.95) - 1];
  const cpu = cpus();
  console.log(JSON.stringify({
    test: 'PERF-01',
    environment: {
      os: `${platform()} ${release()} ${arch()}`,
      cpu: cpu[0]?.model,
      logicalCpus: cpu.length,
      memoryGiB: Math.round(totalmem() / 2 ** 30),
      node: process.version,
      mongo: (await Task.db.db.command({ buildInfo: 1 })).version,
      autocannon: require('autocannon/package.json').version,
    },
    url, taskCount, requests, connections, maxP95,
    statusCodes: result.statusCodeStats,
    transportErrors: result.errors,
    timeouts: result.timeouts,
    measuredResponses: latencies.length,
    averageMs: result.latency.average,
    p95Ms: p95 ?? null,
  }, null, 2));

  assert.equal(result.statusCodeStats[200]?.count, requests);
  assert.equal(result.non2xx, 0);
  assert.equal(result.errors, 0);
  assert.equal(result.timeouts, 0);
  assert.equal(latencies.length, requests);
  assert.ok(p95 <= maxP95, `p95 ${p95} ms > ${maxP95} ms`);
  console.log('PERF-01 : réussi');
} catch (error) {
  console.error('PERF-01 : échec', error);
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  await stopDatabase();
}
