import express from 'express';
import mongoose from 'mongoose';
import * as service from '../services/taskService.js';
import { validateTaskPayload } from '../utils/validation.js';

const router = express.Router();

function handleAsync(handler) {
  return (req, res, next) => handler(req, res).catch(next);
}

function requireTaskId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ error: 'Identifiant de tâche invalide.' });
  }
  next();
}

function requireTaskPayload(req, res, next) {
  if (!validateTaskPayload(req.body)) {
    return res.status(400).json({
      error: 'Un titre non vide, une priorité low, medium ou high et une description textuelle facultative sont attendus.',
    });
  }
  next();
}

router.get('/', handleAsync(async (req, res) => {
  res.json(await service.listTasks());
}));

router.get('/:id', requireTaskId, handleAsync(async (req, res) => {
  res.json(await service.getTaskById(req.params.id));
}));

router.post('/', requireTaskPayload, handleAsync(async (req, res) => {
  res.status(201).json(await service.createTask(req.body));
}));

router.put('/:id', requireTaskId, requireTaskPayload, handleAsync(async (req, res) => {
  const updated = await service.updateTask(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Tâche introuvable.' });
  res.json(updated);
}));

router.delete('/:id', requireTaskId, handleAsync(async (req, res) => {
  const deleted = await service.deleteTask(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Tâche introuvable.' });
  res.sendStatus(204);
}));

export default router;
