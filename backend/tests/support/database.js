import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Task from '../../src/models/task.js';

export const referenceTask = {
  title: 'Lire le CDC',
  priority: 'medium',
  description: '',
  createdAt: new Date('2026-11-25T10:00:00Z'),
  updatedAt: new Date('2026-11-25T10:00:00Z'),
};

export async function startTestDatabase() {
  const database = await MongoMemoryServer.create({ instance: { dbName: 'tasktimer_test' } });
  try {
    await mongoose.connect(database.getUri());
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
  return Task.collection.deleteMany({});
}

export async function seedTask(fields = {}) {
  const task = { ...referenceTask, ...fields };
  const { insertedId } = await Task.collection.insertOne(task);
  return { ...task, _id: insertedId };
}
