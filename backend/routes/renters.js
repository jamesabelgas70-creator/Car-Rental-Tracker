import { Router } from 'express';
import { getDb, save } from '../data/store.js';
import { isValidDate, today, getDays, overlaps } from '../helpers/dates.js';

const router = Router();
const CONTACT_PATTERN = /^09\d{9}$/;

const normalizeContact = function (contact) {
  const digits = String(contact ?? '').trim().replace(/[\s().-]/g, '').replace(/^\+/, '');
  if (/^639\d{9}$/.test(digits)) return '0' + digits.slice(2);
  if (/^9\d{9}$/.test(digits)) return '0' + digits;
  return digits;
};

const validateRenter = function (body, id = null) {
  const errors = {};
  const db = getDb();
  const { startDate, endDate } = body;
  const original = db.renters.find(r => r.id === id);

  if (!String(body.name ?? '').trim()) errors.name = 'Renter name cannot be empty.';
  if (!CONTACT_PATTERN.test(normalizeContact(body.contact))) {
    errors.contact = 'Enter a PH mobile number, e.g. 0917 123 4567.';
  }

  if (!isValidDate(startDate)) errors.startDate = 'Pick-up date is required.';
  else if ((!original || original.startDate !== startDate) && startDate < today()) {
    errors.startDate = 'Pick-up date cannot be in the past.';
  }
  if (!isValidDate(endDate)) errors.endDate = 'Return date is required.';
  else if (isValidDate(startDate) && endDate < startDate) {
    errors.endDate = 'Return date cannot be before the pick-up date.';
  }

  const car = db.cars.find(c => c.id === Number(body.carId));
  if (!car) errors.carId = 'Please select a car.';
  else if (!errors.startDate && !errors.endDate) {
    const clash = db.renters.find(
      r => r.carId === car.id && r.id !== id && overlaps(startDate, endDate, r.startDate, r.endDate)
    );
    if (clash) errors.carId = `This car is already booked from ${clash.startDate} to ${clash.endDate}.`;
  }
  return errors;
};

// The server works out days and fee itself, never trusting the client
const build = function (body, id) {
  const car = getDb().cars.find(c => c.id === Number(body.carId));
  const days = getDays(body.startDate, body.endDate);
  return {
    id,
    name: body.name.trim(),
    contact: normalizeContact(body.contact),
    carId: car.id,
    startDate: body.startDate,
    endDate: body.endDate,
    days,
    dailyRate: car.dailyRate,
    fee: days * car.dailyRate,
  };
};

// GET /api/renters
router.get('/', (req, res) => res.json(getDb().renters));

// GET /api/renters/:id
router.get('/:id', (req, res) => {
  const renter = getDb().renters.find(r => r.id === Number(req.params.id));
  if (!renter) return res.status(404).json({ error: 'Renter not found' });
  res.json(renter);
});

// POST /api/renters
router.post('/', (req, res) => {
  const errors = validateRenter(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  const renter = build(req.body, Date.now());
  getDb().renters.push(renter);
  save();
  res.status(201).json(renter);
});

// PUT /api/renters/:id
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { renters } = getDb();
  const index = renters.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ error: 'Renter not found' });
  const errors = validateRenter(req.body, id);
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  renters[index] = build(req.body, id);
  save();
  res.json(renters[index]);
});

// DELETE /api/renters/:id
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  if (!db.renters.some(r => r.id === id)) return res.status(404).json({ error: 'Renter not found' });
  db.renters = db.renters.filter(r => r.id !== id);
  save();
  res.status(204).end();
});

export default router;
