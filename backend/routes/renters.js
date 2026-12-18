import { Router } from 'express';
import { sql, first, transaction, allCars, allRenters, getCar, getRenter, logAction, syncCarStatuses } from '../db.js';
import { requireLogin } from '../auth.js';
import { validateRenter, findConflict, conflictMessage, buildRenter, canEdit, canDelete, hasErrors } from '../../js/shared/rules.js';

const router = Router();
router.use(requireLogin); // every renter route is for logged-in staff

// Same checks as the browser; the server never trusts the client. Runs inside a transaction (conn).
// SELECT ... FOR UPDATE locks the car's row until the transaction ends, so two bookings for the same car
// are checked one after the other and can never both pass the overlap check.
// Returns { status, errors } (400 = a field is wrong, 409 = already booked) or null when it is fine.
export const checkBooking = async function (conn, body, original = null) {
  const errors = validateRenter(body, { cars: await allCars(conn), original });
  if (hasErrors(errors)) return { status: 400, errors };
  const carId = Number(body.carId);
  await sql('SELECT id FROM cars WHERE id = ? FOR UPDATE', [carId], conn);
  // FOR UPDATE here too: a plain SELECT would read the old snapshot from the start of this transaction and miss
  // a booking another request saved while we waited for the lock. A locking read always sees the newest rows.
  const renters = await sql('SELECT * FROM renters WHERE carId = ? FOR UPDATE', [carId], conn);
  const conflict = findConflict(renters, carId, body.startDate, body.endDate, { ignoreId: original?.id ?? null });
  if (conflict) return { status: 409, errors: { carId: conflictMessage(conflict) } };
  return null;
};

// Checks and saves a new booking with the given status, plus who made it (userId null = the client).
// Returns { problem } or { renter }.
export const addBooking = async function (body, status, userId) {
  const result = await transaction(async conn => {
    const problem = await checkBooking(conn, body);
    if (problem) return { problem };
    const renter = { ...buildRenter(body, await getCar(Number(body.carId), conn)), status };
    const { insertId } = await sql('INSERT INTO renters SET ?', [renter], conn);
    await logAction(insertId, userId, status === 'pending' ? 'requested' : 'booked', conn);
    return { renter: await getRenter(insertId, conn) };
  });
  if (result.renter) await syncCarStatuses();
  return result;
};

// GET /api/renters
router.get('/', async (req, res) => res.json(await allRenters()));

// GET /api/renters/:id/license: the driver's license photo as an image (staff only, like every route here)
router.get('/:id/license', async (req, res) => {
  const row = await first('SELECT licensePhoto FROM renters WHERE id = ?', [Number(req.params.id)]);
  const [, type, data] = row?.licensePhoto?.match(/^data:(image\/\w+);base64,(.+)$/) ?? [];
  if (!data) return res.status(404).json({ error: 'No license photo for this booking.' });
  res.set('Cache-Control', 'no-store'); // an ID photo must not stay in the browser cache
  res.type(type).send(Buffer.from(data, 'base64'));
});

// POST /api/renters: staff book a car for a walk-in customer, so it is approved straight away
router.post('/', async (req, res) => {
  const { problem, renter } = await addBooking(req.body ?? {}, 'approved', req.session.user.id);
  if (problem) return res.status(problem.status).json({ errors: problem.errors });
  res.status(201).json(renter);
});

// PUT /api/renters/:id: only before pick-up. Same car and dates keep the booked rate and fee.
router.put('/:id', async (req, res) => {
  const body = req.body ?? {};
  const result = await transaction(async conn => {
    const original = await getRenter(Number(req.params.id), conn);
    if (!original) return { status: 404, error: 'Booking not found.' };
    if (!canEdit(original.status)) return { status: 409, error: `A ${original.status} booking cannot be edited.` };
    const problem = await checkBooking(conn, body, original);
    if (problem) return problem;

    const renter = buildRenter(body, await getCar(Number(body.carId), conn), original);
    await sql('UPDATE renters SET ? WHERE id = ?', [renter, original.id], conn);
    await logAction(original.id, req.session.user.id, 'edited', conn);
    return { status: 200, renter: await getRenter(original.id, conn) };
  });
  if (result.renter) {
    await syncCarStatuses(); // the car or the dates may have changed
    return res.json(result.renter);
  }
  res.status(result.status).json(result.errors ? { errors: result.errors } : { error: result.error });
});

// DELETE /api/renters/:id: only cancelled or rejected bookings. Others must be cancelled first, so no history is lost.
router.delete('/:id', async (req, res) => {
  const renter = await getRenter(Number(req.params.id));
  if (!renter) return res.status(404).json({ error: 'Booking not found.' });
  if (!canDelete(renter.status)) {
    return res.status(409).json({ error: 'Only cancelled or rejected bookings can be deleted. Cancel it first.' });
  }
  await sql('DELETE FROM renters WHERE id = ?', [renter.id]); // its history rows go too (ON DELETE CASCADE)
  res.status(204).end();
});

export default router;
