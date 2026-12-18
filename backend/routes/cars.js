import { Router } from 'express';
import { sql, first, allCars, getCar, syncCarStatuses } from '../db.js';
import { requireOwner } from '../auth.js';
import { validateCar, plateTaken, buildCar, hasErrors } from '../../js/shared/rules.js';

const router = Router();

// Same checks as the browser. 400 = a field is wrong, 409 = the plate belongs to another car.
const check = async function (body, id = null) {
  const errors = validateCar(body);
  if (hasErrors(errors)) return { status: 400, errors };
  if (plateTaken(await allCars(), body.plate, id)) {
    return { status: 409, errors: { plate: 'Another car already has this plate number.' } };
  }
  return null;
};

// MySQL refuses a second car with the same plate (UNIQUE), even when two requests arrive at once
const isDuplicate = err => err.code === 'ER_DUP_ENTRY';
const DUPLICATE = { errors: { plate: 'Another car already has this plate number.' } };

// GET /api/cars (public)
router.get('/', async (req, res) => res.json(await allCars()));

// GET /api/cars/:id (public)
router.get('/:id', async (req, res) => {
  const car = await getCar(Number(req.params.id));
  if (!car) return res.status(404).json({ error: 'Car not found.' });
  res.json(car);
});

// POST /api/cars (owner)
router.post('/', requireOwner, async (req, res) => {
  const body = req.body ?? {};
  const problem = await check(body);
  if (problem) return res.status(problem.status).json({ errors: problem.errors });
  try {
    const { insertId } = await sql('INSERT INTO cars SET ?', [buildCar(body)]);
    await syncCarStatuses();
    res.status(201).json(await getCar(insertId));
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json(DUPLICATE);
    throw err;
  }
});

// PUT /api/cars/:id (owner). Old bookings keep their own copied rate.
router.put('/:id', requireOwner, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body ?? {};
  if (!(await getCar(id))) return res.status(404).json({ error: 'Car not found.' });
  const problem = await check(body, id);
  if (problem) return res.status(problem.status).json({ errors: problem.errors });
  try {
    await sql('UPDATE cars SET ? WHERE id = ?', [buildCar(body), id]);
    await syncCarStatuses(); // "available" chosen for a car that is picked up must stay "rented"
    res.json(await getCar(id));
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json(DUPLICATE);
    throw err;
  }
});

// DELETE /api/cars/:id (owner). Refused while any booking points at the car: its history must stay.
router.delete('/:id', requireOwner, async (req, res) => {
  const id = Number(req.params.id);
  if (!(await getCar(id))) return res.status(404).json({ error: 'Car not found.' });
  if (await first('SELECT 1 FROM renters WHERE carId = ? LIMIT 1', [id])) {
    return res.status(409).json({ error: 'This car has bookings, so it cannot be deleted. Set it to Maintenance instead.' });
  }
  await sql('DELETE FROM cars WHERE id = ?', [id]);
  res.status(204).end();
});

export default router;
