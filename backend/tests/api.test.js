import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import Task from '../src/models/task.js';
import app from '../src/server.js';
import { referenceTask, resetTasks, seedTask, startTestDatabase } from './support/database.js';

const api = request(app);
const tasks = '/api/tasks';
const validPayload = { title: referenceTask.title, priority: referenceTask.priority };
let stopDatabase;

before(async () => { stopDatabase = await startTestDatabase(); });
beforeEach(resetTasks);
after(async () => { await stopDatabase?.(); });

function storedTasks() {
  return Task.collection.find().sort({ _id: 1 }).toArray();
}

function assertError(response, status) {
  assert.equal(response.status, status);
  assert.equal(typeof response.body.error, 'string');
  assert.ok(response.body.error.trim());
}

test('API-01 · liste vide puis liste avec T1', async () => {
  const empty = await api.get(tasks).expect(200);
  assert.deepEqual(empty.body, []);

  const task = await seedTask();
  const listed = await api.get(tasks).expect(200);
  assert.deepEqual(listed.body.map((item) => [item._id, item.title, item.priority]), [
    [String(task._id), task.title, task.priority],
  ]);
});

test('API-02 · création valide et valeurs enregistrées', async () => {
  const response = await api.post(tasks).send({
    ...validPayload,
    createdAt: referenceTask.createdAt,
    updatedAt: referenceTask.updatedAt,
  }).expect(201);

  const { _id, title, priority, description, createdAt, updatedAt } = response.body;
  assert.ok(mongoose.isObjectIdOrHexString(_id));
  assert.deepEqual({ title, priority, description }, { ...validPayload, description: '' });
  assert.ok(Date.parse(createdAt) > +referenceTask.createdAt);
  assert.equal(updatedAt, createdAt);
  const [stored] = await storedTasks();
  assert.equal(String(stored._id), _id);
  assert.deepEqual(
    [stored.title, stored.priority, stored.description, stored.createdAt.toISOString(), stored.updatedAt.toISOString()],
    [title, priority, description, createdAt, updatedAt],
  );
});

test('API-03 · modification, dates du serveur et persistance', async () => {
  const task = await seedTask({ description: 'Ancienne description' });
  const payload = { title: 'CDC relu', priority: 'high' };
  const response = await api.put(`${tasks}/${task._id}`).send({
    ...payload,
    createdAt: '2020-01-01T00:00:00Z',
    updatedAt: '2020-01-01T00:00:00Z',
  }).expect(200);

  const { title, priority, description, createdAt, updatedAt } = response.body;
  assert.deepEqual({ title, priority, description }, { ...payload, description: '' });
  assert.equal(createdAt, task.createdAt.toISOString());
  assert.ok(Date.parse(updatedAt) > +task.updatedAt);
  const [stored] = await storedTasks();
  assert.deepEqual(
    [stored.title, stored.priority, stored.description, stored.createdAt.toISOString(), stored.updatedAt.toISOString()],
    [title, priority, description, createdAt, updatedAt],
  );
});

test('API-04 · suppression en base et dans la liste', async () => {
  const task = await seedTask();
  const response = await api.delete(`${tasks}/${task._id}`).expect(204);
  assert.equal(response.text, '');
  assert.deepEqual(await storedTasks(), []);
  assert.deepEqual((await api.get(tasks).expect(200)).body, []);
});

for (const [label, invalidFields] of [
  ['titre vide', { title: '' }],
  ['priorité numérique', { priority: 2 }],
  ['description non textuelle', { description: 42 }],
]) {
  for (const method of ['post', 'put']) {
    test(`API-05 · ${method.toUpperCase()} refuse ${label} sans écriture`, async () => {
      const task = await seedTask();
      const previous = await storedTasks();
      const endpoint = method === 'put' ? `${tasks}/${task._id}` : tasks;
      const response = await api[method](endpoint).send({ ...validPayload, ...invalidFields });
      assert.deepEqual(await storedTasks(), previous);
      assertError(response, 400);
    });
  }
}

for (const method of ['put', 'delete']) {
  for (const [label, createId, status] of [
    ['mal formé', () => 'abc', 400],
    ['inconnu', () => new mongoose.Types.ObjectId(), 404],
  ]) {
    test(`API-06 · ${method.toUpperCase()} avec un ID ${label}`, async () => {
      await seedTask();
      const rawId = createId();
      const id = String(rawId);
      if (label === 'inconnu') {
        assert.equal(await Task.collection.findOne({ _id: rawId }), null);
      }
      const previous = await storedTasks();
      const pending = api[method](`${tasks}/${id}`);
      const response = method === 'put' ? await pending.send(validPayload) : await pending;
      assertError(response, status);
      assert.deepEqual(await storedTasks(), previous);
    });
  }
}

test('API-07 · JSON mal formé et base inchangée', async () => {
  await seedTask();
  const previous = await storedTasks();
  const response = await api.post(tasks).set('Content-Type', 'application/json').send('{"title":');
  assertError(response, 400);
  assert.deepEqual(await storedTasks(), previous);
});

test('API-08 · erreur interne du service', async (context) => {
  context.mock.method(Task, 'find', () => { throw new Error('Panne simulée'); });
  assertError(await api.get(tasks), 500);
});

test('API-09 · lecture des priorités historiques et modification d’une ancienne tâche', async () => {
  const task = await seedTask({ priority: 2 });
  const listed = await api.get(tasks).expect(200);
  assert.equal(listed.body[0].priority, 'medium');

  const response = await api.put(`${tasks}/${task._id}`).send(validPayload).expect(200);
  assert.equal(response.body.priority, 'medium');
  assert.equal(response.body.createdAt, task.createdAt.toISOString());
  assert.equal((await storedTasks())[0].priority, 'medium');
});
