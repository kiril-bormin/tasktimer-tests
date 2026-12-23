import express from 'express';
import app from '../src/server.js';
import { resetTasks, seedTask, startTestDatabase } from './support/database.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('serve-e2e.js ne doit jamais démarrer en production.');
}

const LOOPBACK_ADDRS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const stopDatabase = await startTestDatabase();
const testServer = express();

testServer.post('/__test/reset', async (req, res, next) => {
  if (!LOOPBACK_ADDRS.has(req.socket.remoteAddress)) {
    return res.status(403).json({ error: 'Réinitialisation autorisée uniquement en local.' });
  }
  try {
    await resetTasks();
    await seedTask();
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

testServer.use(app);
const port = Number(process.env.TASKTIMER_TEST_PORT ?? 43100);
const server = testServer.listen(port, '127.0.0.1');

async function shutdown() {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await stopDatabase();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
