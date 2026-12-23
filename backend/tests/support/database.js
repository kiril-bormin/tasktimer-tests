import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Task from '../../src/models/task.js';

export const TEST_DB_NAME = 'tasktimer_test';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

export const referenceTask = {
  title: 'Lire le CDC',
  priority: 'medium',
  description: '',
  createdAt: new Date('2026-11-25T10:00:00Z'),
  updatedAt: new Date('2026-11-25T10:00:00Z'),
};

export function assertIsolatedTestDatabase() {
  const { readyState, name, host } = mongoose.connection;
  if (readyState !== 1) {
    throw new Error('Garde-fou : aucune connexion MongoDB active avant nettoyage.');
  }
  if (name !== TEST_DB_NAME || !LOOPBACK_HOSTS.has(host)) {
    throw new Error(`Garde-fou : opération destructive refusée hors base locale ${TEST_DB_NAME} (${host}/${name}).`);
  }
}

export async function startTestDatabase() {
  const database = await MongoMemoryServer.create({ instance: { dbName: TEST_DB_NAME } });
  const uri = database.getUri(TEST_DB_NAME);
  try {
    await mongoose.connect(uri);
    assertIsolatedTestDatabase();
  } catch (error) {
    await database.stop();
    throw error;
  }

  return async () => {
    try {
      await mongoose.disconnect();
    } finally {
      await database.stop();
    }
  };
}

export function resetTasks() {
  assertIsolatedTestDatabase();
  return Task.collection.deleteMany({});
}

export async function seedTask(fields = {}) {
  assertIsolatedTestDatabase();
  const task = { ...referenceTask, ...fields };
  const { insertedId } = await Task.collection.insertOne(task);
  return { ...task, _id: insertedId };
}
