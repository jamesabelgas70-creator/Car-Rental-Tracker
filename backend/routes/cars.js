import { Router } from 'express';
import { getDb, save } from '../data/store.js';

const router = Router();
const CAR_TYPES = ['Hatchback', 'Sedan', 'SUV', 'MPV', 'Pickup', 'Van'];
const normalizePlate = plate => String(plate ?? '').trim().toUpperCase();

const validateCar = function (body, id = null) {
  const errors = {};
  const { cars } = getDb();
  if (!CAR_TYPES.includes(body.type)) errors.type = 'Please choose a type of car.';
  if (!String(body.name ?? '').trim()) errors.name = 'Model is required.';
  if (!normalizePlate(body.plate)) errors.plate = 'Plate number is required.';
  else if (cars.some(c => c.id !== id && normalizePlate(c.plate) === normalizePlate(body.plate))) {
    errors.plate = 'Another car already has this plate number.';
  }
  if (!(Number(body.dailyRate) > 0)) errors.dailyRate = 'Daily rate must be more than 0.';
  if (!String(body.image ?? '').trim()) errors.image = 'Please upload a photo of the car.';
  return errors;
};

const build = (body, id) => ({
  id,
  name: body.name.trim(),
  type: body.type,
  plate: normalizePlate(body.plate),
  dailyRate: Number(body.dailyRate),
  image: body.image,
});

// GET /api/cars
router.get('/', (req, res) => res.json(getDb().cars));

// GET /api/cars/:id
router.get('/:id', (req, res) => {
  const car = getDb().cars.find(c => c.id === Number(req.params.id));
  if (!car) return res.status(404).json({ error: 'Car not found' });
  res.json(car);
});

// POST /api/cars
router.post('/', (req, res) => {
  const errors = validateCar(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  const car = build(req.body, Date.now());
  getDb().cars.push(car);
  save();
  res.status(201).json(car);
});

// PUT /api/cars/:id
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { cars } = getDb();
  const index = cars.findIndex(c => c.id === id);
  if (index === -1) return res.status(404).json({ error: 'Car not found' });
  const errors = validateCar(req.body, id);
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  cars[index] = build(req.body, id);
  save();
  res.json(cars[index]);
});

// DELETE /api/cars/:id (refused while the car still has renters)
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  if (!db.cars.some(c => c.id === id)) return res.status(404).json({ error: 'Car not found' });
  if (db.renters.some(r => r.carId === id)) {
    return res.status(409).json({ error: 'This car still has renters.' });
  }
  db.cars = db.cars.filter(c => c.id !== id);
  save();
  res.status(204).end();
});

export default router;
