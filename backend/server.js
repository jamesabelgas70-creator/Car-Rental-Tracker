import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import carsRouter from './routes/cars.js';
import rentersRouter from './routes/renters.js';

const app = express();
const PORT = process.env.PORT || 3000;
const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

app.use(cors());
app.use(express.json({ limit: '1mb' })); // car photos are sent as data URLs

app.use('/api/cars', carsRouter);
app.use('/api/renters', rentersRouter);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Serve the front end (index.html, css, js, images) from the project root
app.use(express.static(rootDir));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => console.log(`Car Rental Tracker running at http://localhost:${PORT}`));
