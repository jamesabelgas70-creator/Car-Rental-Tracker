// Tests for the shared rules. Run from backend/: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../js/shared/rules.js';

const DAY = '2026-11-10'; // a fixed "today", so the tests give the same result every day
const car = { id: 1, name: 'Toyota Vios', type: 'Sedan', plate: 'ABC 1004', dailyRate: 1900, image: 'cars-image/toyota-vios-sedan.png', status: 'available' };
const booking = (fields) => ({ id: 9, carId: 1, status: 'approved', startDate: '2026-11-12', endDate: '2026-11-14', days: 2, dailyRate: 1900, fee: 3800, lateFee: 0, ...fields });
const validRenter = { name: 'Juan Dela Cruz', contact: '0917 123 4567', licensePhoto: 'data:image/jpeg;base64,AAAA', carId: 1, startDate: '2026-11-12', endDate: '2026-11-14', deposit: '' };

test('day counting: 24-hour periods, same day = 1', () => {
  assert.equal(rules.getDays('2026-11-09', '2026-11-10'), 1);
  assert.equal(rules.getDays('2026-11-10', '2026-11-13'), 3);
  assert.equal(rules.getDays('2026-11-10', '2026-11-10'), 1);
  assert.equal(rules.getDays('2026-02-28', '2026-03-01'), 1); // month end
});

test('overlap: back-to-back is allowed, same-day rentals hold their day', () => {
  assert.equal(rules.overlaps('2026-11-09', '2026-11-10', '2026-11-10', '2026-11-12'), false); // returned, then picked up same day
  assert.equal(rules.overlaps('2026-11-09', '2026-11-12', '2026-11-11', '2026-11-13'), true);
  assert.equal(rules.overlaps('2026-11-10', '2026-11-10', '2026-11-10', '2026-11-11'), true); // same-day vs same day
  assert.equal(rules.overlaps('2026-11-10', '2026-11-10', '2026-11-11', '2026-11-11'), false);
  assert.equal(rules.overlaps('2026-11-01', '2026-11-30', '2026-11-10', '2026-11-11'), true); // one inside the other
});

test('findConflict: ignores the booking being edited and finished bookings', () => {
  const renters = [booking({})];
  assert.ok(rules.findConflict(renters, 1, '2026-11-13', '2026-11-15', { day: DAY }));
  assert.equal(rules.findConflict(renters, 1, '2026-11-13', '2026-11-15', { ignoreId: 9, day: DAY }), undefined);
  assert.equal(rules.findConflict([booking({ status: 'cancelled' })], 1, '2026-11-13', '2026-11-15', { day: DAY }), undefined);
  assert.equal(rules.findConflict(renters, 2, '2026-11-13', '2026-11-15', { day: DAY }), undefined); // other car
  // picked up, should have come back on Nov 5, still out today (Nov 10): blocks today
  const overdue = [booking({ status: 'active', startDate: '2026-11-01', endDate: '2026-11-05' })];
  assert.ok(rules.findConflict(overdue, 1, DAY, '2026-11-11', { day: DAY }));
  assert.equal(rules.findConflict(overdue, 1, '2026-11-11', '2026-11-12', { day: DAY }), undefined); // free from tomorrow
  assert.equal(rules.heldUntil(overdue[0], DAY), '2026-11-11');
});

test('dates: empty, past, reversed, too long, too far', () => {
  assert.deepEqual(rules.validateDates('2026-11-10', '2026-11-11', { day: DAY }), {});
  assert.ok(rules.validateDates('', '', { day: DAY }).startDate);
  assert.ok(rules.validateDates('2026-11-09', '2026-11-11', { day: DAY }).startDate);
  assert.ok(rules.validateDates('2026-11-12', '2026-11-11', { day: DAY }).endDate);
  assert.ok(rules.validateDates('2026-11-10', '2026-12-11', { day: DAY }).endDate); // 31 days
  assert.ok(rules.validateDates('2027-11-11', '2027-11-12', { day: DAY }).startDate);
  assert.ok(rules.validateDates('2026-02-30', '2026-03-01', { day: '2026-01-01' }).startDate); // not a real date
  // editing a booking that already started: its unchanged past pick-up date is fine
  assert.deepEqual(rules.validateDates('2026-11-08', '2026-11-12', { original: { startDate: '2026-11-08' }, day: DAY }), {});
});

test('fee: booking-time rate is kept when the car rate changes', () => {
  const original = booking({});
  const repriced = { ...car, dailyRate: 2500 };
  assert.deepEqual(rules.priceFor({ carId: 1, startDate: '2026-11-12', endDate: '2026-11-15' }, repriced, original), { days: 3, dailyRate: 1900, fee: 5700 });
  assert.deepEqual(rules.priceFor({ carId: 1, startDate: '2026-11-12', endDate: '2026-11-15' }, repriced), { days: 3, dailyRate: 2500, fee: 7500 });
  assert.equal(rules.lateFee(original, '2026-11-16'), 3800); // 2 days late
  assert.equal(rules.lateFee(original, '2026-11-13'), 0); // early is never negative
});

test('renter validation', () => {
  assert.deepEqual(rules.validateRenter(validRenter, { cars: [car], day: DAY }), {});
  const errors = rules.validateRenter({ ...validRenter, name: ' ', contact: '12345', licensePhoto: 'cars-image/x.png', deposit: '-5', carId: 7 }, { cars: [car], day: DAY });
  assert.deepEqual(Object.keys(errors).sort(), ['carId', 'contact', 'deposit', 'licensePhoto', 'name']);
  const broken = rules.validateRenter({ ...validRenter, carId: 1 }, { cars: [{ ...car, status: 'maintenance' }], day: DAY });
  assert.ok(broken.carId);
  // license photo: required for a new booking, optional when editing (the saved one is kept)
  assert.ok(rules.validateRenter({ ...validRenter, licensePhoto: '' }, { cars: [car], day: DAY }).licensePhoto);
  const original = booking({});
  assert.equal(rules.validateRenter({ ...validRenter, licensePhoto: '' }, { cars: [car], original, day: DAY }).licensePhoto, undefined);
  assert.equal('licensePhoto' in rules.buildRenter({ ...validRenter, licensePhoto: '' }, car, original), false);
  // untrusted JSON: numbers and objects instead of strings never crash
  assert.ok(rules.validateRenter({ name: 5, contact: {}, carId: 'x' }, { cars: [car], day: DAY }).name);
});

test('contact and plate normalizing', () => {
  for (const typed of ['0917 123 4567', '+63 917 123 4567', '639171234567', '9171234567', '(0917) 123-4567']) {
    assert.equal(rules.normalizeContact(typed), '09171234567');
  }
  assert.equal(rules.normalizePlate('  abc   1234 '), 'ABC 1234');
  assert.equal(rules.plateTaken([car], 'abc 1004'), true);
  assert.equal(rules.plateTaken([car], 'abc 1004', 1), false); // editing the same car
});

test('car validation: whole pesos, safe photos only', () => {
  assert.deepEqual(rules.validateCar(car), {});
  assert.ok(rules.validateCar({ ...car, dailyRate: 1500.5 }).dailyRate);
  assert.ok(rules.validateCar({ ...car, dailyRate: 0 }).dailyRate);
  assert.ok(rules.validateCar({ ...car, image: 'javascript:alert(1)' }).image);
  assert.ok(rules.validateCar({ ...car, image: 'cars-image/x.png" onerror="alert(1)' }).image);
  assert.ok(rules.validateCar({ ...car, status: 'rented' }).status);
});

test('status actions', () => {
  assert.deepEqual(rules.allowedActions('pending'), ['approve', 'reject', 'cancel']);
  assert.deepEqual(rules.allowedActions('approved'), ['pickup', 'cancel']);
  assert.deepEqual(rules.allowedActions('active'), ['return']);
  assert.deepEqual(rules.allowedActions('returned'), []);
  assert.equal(rules.canDelete('approved'), false);
  assert.equal(rules.renterLabel(booking({ status: 'active', endDate: '2026-11-09' }), DAY), 'overdue');
});

test('staff account validation', () => {
  assert.deepEqual(rules.validateUser({ username: 'Maria.S', password: 'longenough' }), {});
  assert.equal(rules.normalizeUsername('  Maria.S '), 'maria.s');
  const errors = rules.validateUser({ username: 'a b', password: 'short' });
  assert.deepEqual(Object.keys(errors).sort(), ['password', 'username']);
  assert.ok(rules.validateUser({ username: 'maria', password: 12345678 }).password); // not a string
  assert.ok(rules.validateUser({ username: 'maria', password: 'x'.repeat(73) }).password);
});

test('summary counts only accepted bookings', () => {
  const renters = [
    booking({ id: 1, status: 'pending', fee: 1000 }),
    booking({ id: 2, status: 'approved', fee: 2000, startDate: '2026-11-12' }),
    booking({ id: 3, status: 'active', fee: 3000 }),
    booking({ id: 4, status: 'returned', fee: 4000, lateFee: 500 }),
    booking({ id: 5, status: 'cancelled', fee: 5000 }),
  ];
  const summary = rules.computeSummary([car, { ...car, id: 2 }], renters, DAY);
  assert.equal(summary.earnings, 9500);
  assert.equal(summary.rentals, 3);
  assert.equal(summary.carsOut, 1);
  assert.equal(summary.utilization, 50);
  assert.equal(summary.upcoming, 1);
  assert.equal(summary.nextPickup, '2026-11-12');
  assert.equal(summary.pending, 1);
  assert.equal(rules.computeSummary([], [], DAY).utilization, 0); // no cars: no division by zero
});

test('car status right now (saved in cars.status)', () => {
  assert.equal(rules.carStatus(car, [], DAY), 'available');
  assert.equal(rules.carStatus({ ...car, status: 'maintenance' }, [booking({ status: 'active' })], DAY), 'maintenance');
  assert.equal(rules.carStatus(car, [booking({ status: 'active' })], DAY), 'rented');
  assert.equal(rules.carStatus(car, [booking({ startDate: DAY, endDate: '2026-11-12' })], DAY), 'booked'); // holds it today
  assert.equal(rules.carStatus(car, [booking({ status: 'pending', startDate: DAY })], DAY), 'booked');
  assert.equal(rules.carStatus(car, [booking({})], DAY), 'available'); // approved, but starts in 2 days
  assert.equal(rules.carStatus(car, [booking({ status: 'returned', startDate: DAY })], DAY), 'available');
  assert.equal(rules.carStatus({ ...car, status: 'booked' }, [], DAY), 'available'); // an old saved value is recomputed
});
