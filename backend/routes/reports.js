import { Router } from 'express';
import { allCars, allRenters } from '../db.js';
import { requireLogin } from '../auth.js';
import { validateDates, findConflict, getDays, computeSummary, hasErrors } from '../../js/shared/rules.js';

const router = Router();

// GET /api/availability?start=YYYY-MM-DD&end=YYYY-MM-DD (public)
// Every car with available: true/false. Other people's bookings are never sent.
router.get('/availability', async (req, res) => {
  const { start, end } = req.query;
  const errors = validateDates(start, end);
  if (hasErrors(errors)) return res.status(400).json({ errors });

  const renters = await allRenters();
  const cars = (await allCars()).map(car => ({
    ...car,
    available: car.status !== 'maintenance' && !findConflict(renters, car.id, start, end),
  }));
  res.json({ startDate: start, endDate: end, days: getDays(start, end), cars });
});

// GET /api/summary (staff): the same numbers as the dashboard cards
router.get('/summary', requireLogin, async (req, res) => res.json(computeSummary(await allCars(), await allRenters())));

export default router;
