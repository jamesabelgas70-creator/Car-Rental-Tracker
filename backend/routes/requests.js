import { Router } from 'express';
import { sql, transaction, getRenter, logAction, syncCarStatuses } from '../db.js';
import { requireLogin } from '../auth.js';
import { ACTIONS, lateFee, today } from '../../js/shared/rules.js';
import { addBooking } from './renters.js';

const router = Router();

// POST /api/requests (public): a client asks for a car. It is saved as "pending" until staff approve it.
// The deposit is set by staff, never by the client.
router.post('/', async (req, res) => {
  const body = { ...req.body, deposit: 0 };
  const { problem, renter } = await addBooking(body, 'pending', null); // null: made by the client, not a user
  if (problem) return res.status(problem.status).json({ errors: problem.errors });
  const { id, status, days, fee } = renter;
  res.status(201).json({ id, status, days, fee }); // only this booking's own numbers go back to the public
});

// PUT /api/requests/:id { action } (staff): approve, reject, pickup, return or cancel
router.put('/:id', requireLogin, async (req, res) => {
  const name = req.body?.action;
  if (typeof name !== 'string' || !Object.hasOwn(ACTIONS, name)) {
    return res.status(400).json({ error: 'Unknown action.' });
  }
  const action = ACTIONS[name];

  const result = await transaction(async conn => {
    // FOR UPDATE: two clicks at once cannot both change the same booking
    const renter = (await sql('SELECT * FROM renters WHERE id = ? FOR UPDATE', [Number(req.params.id)], conn))[0];
    if (!renter) return { status: 404, error: 'Booking not found.' };
    if (!action.from.includes(renter.status)) {
      return { status: 409, error: `A ${renter.status} booking cannot be changed with "${name}".` };
    }

    // Returning: record the day, and charge every day after the return date at the booked rate
    const day = today();
    const returning = name === 'return';
    await sql(
      'UPDATE renters SET status = ?, lateFee = ?, returnedOn = ? WHERE id = ?',
      [action.to, returning ? lateFee(renter, day) : renter.lateFee, returning ? day : renter.returnedOn, renter.id],
      conn
    );
    await logAction(renter.id, req.session.user.id, action.done, conn); // who approved, picked up, returned...
    return { renter: await getRenter(renter.id, conn) };
  });

  if (result.renter) {
    await syncCarStatuses(); // approved -> booked, picked up -> rented, returned -> available...
    return res.json(result.renter);
  }
  res.status(result.status).json({ error: result.error });
});

export default router;
