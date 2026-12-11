import mongoose from 'mongoose';
import { taskPriorities } from '../utils/validation.js';

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  priority: { type: String, required: true, enum: taskPriorities },
  dueDate: { type: Date },
}, { collection: 'tasks', timestamps: true });

export default mongoose.model('Task', TaskSchema);
