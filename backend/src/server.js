import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import tasksRouter from './routes/tasks.js';
import dotenv from 'dotenv';
dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/api/tasks', tasksRouter);
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Le corps de la requête contient un JSON mal formé.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Le corps de la requête est trop volumineux.' });
  }
  console.error('[TaskTimer]', err.message);
  return res.status(500).json({ error: 'Erreur interne du serveur.' });
});
export default app;
