import express from 'express';
import app from '../src/server.js';
import { resetTasks, seedTask, startTestDatabase } from './support/database.js';

const stopDatabase = await startTestDatabase();
const testServer = express();

testServer.post('/__test/reset', async (req, res, next) => {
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
