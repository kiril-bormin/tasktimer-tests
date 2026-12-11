import Task from '../models/task.js';

const legacyPriorities = new Map([[1, 'low'], [2, 'medium'], [3, 'high']]);

function normalizeLegacyPriority(task) {
  const priority = legacyPriorities.get(task?.priority);
  return priority ? { ...task, priority } : task;
}

function editableFields({ title, priority, description = '' }) {
  return { title, priority, description };
}

export async function listTasks() {
  const tasks = await Task.find({}).lean();
  return tasks.map(normalizeLegacyPriority);
}

export async function getTaskById(id) {
  return normalizeLegacyPriority(await Task.findById(id).lean());
}

export function createTask(data) {
  return Task.create(editableFields(data));
}

export function updateTask(id, data) {
  return Task.findByIdAndUpdate(id, { $set: editableFields(data) }, { new: true, runValidators: true }).lean();
}

export function deleteTask(id) {
  return Task.findByIdAndDelete(id).lean();
}
