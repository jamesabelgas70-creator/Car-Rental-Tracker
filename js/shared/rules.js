// The rental rules, shared by the browser (js/model.js, js/bookModel.js) and the server (backend/).
// Every function here is PURE: it only uses its arguments, never the DOM, fetch or a database.
// That is why the server can repeat exactly the same checks as the browser.

// ===== Constants =====

export const CAR_TYPES = ['Hatchback', 'Sedan', 'SUV', 'MPV', 'Pickup', 'Van'];
export const CAR_STATUSES = ['available', 'maintenance']; // what the owner can choose; booked/rented come from the bookings

export const MAX_DAYS = 30; // longest single booking
export const MAX_DAYS_AHEAD = 365; // furthest pick-up date
export const MAX_RATE = 100000; // highest daily rate in pesos
export const MAX_DEPOSIT = 100000;
export const MAX_IMAGE_LENGTH = 300 * 1024; // a resized photo is usually under 100 KB

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CONTACT_PATTERN = /^09\d{9}$/; // PH mobile, saved form: 11 digits starting with 09
const PLATE_PATTERN = /^[A-Z0-9][A-Z0-9 -]{1,9}$/; // e.g. ABC 1234, NBC-123
const UPLOAD_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/; // a resized upload only
const PHOTO_PATTERN = /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|cars-image\/[a-z0-9-]+\.(jpg|jpeg|png|webp))$/;

// ===== Booking status lifecycle =====
// pending (client asked) -> approved (owner said yes) -> active (car picked up) -> returned
// pending -> rejected, and pending/approved -> cancelled

// The statuses that hold the car, so they block other bookings on the same days
export const BLOCKING = ['pending', 'approved', 'active'];
// Only bookings the owner accepted count as money earned
export const EARNING = ['approved', 'active', 'returned'];

// Each action: the statuses it is allowed from, the status it moves to, and the word saved in the booking history
export const ACTIONS = {
  approve: { from: ['pending'], to: 'approved', done: 'approved' },
  reject: { from: ['pending'], to: 'rejected', done: 'rejected' },
  pickup: { from: ['approved'], to: 'active', done: 'picked up' },
  return: { from: ['active'], to: 'returned', done: 'returned' },
  cancel: { from: ['pending', 'approved'], to: 'cancelled', done: 'cancelled' },
};

export const allowedActions = status => Object.keys(ACTIONS).filter(action => ACTIONS[action].from.includes(status));
export const canEdit = status => status === 'pending' || status === 'approved'; // not after pick-up
export const canDelete = status => status === 'cancelled' || status === 'rejected'; // others are cancelled instead

// ===== Dates =====
// Dates are 'YYYY-MM-DD' strings everywhere. In this format they sort like the dates they stand for,
// so they are compared with < and <= directly. Math uses UTC midnight, so no time zone can shift a day.

const pad = number => String(number).padStart(2, '0');

const toUTC = function (date) {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

const fromUTC = function (ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

// Today from LOCAL date parts (toISOString() would give yesterday before 8 AM in the Philippines)
export const today = function () {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// A complete, real date: '' or 2026-02-30 is not
export const isValidDate = date => typeof date === 'string' && DATE_PATTERN.test(date) && fromUTC(toUTC(date)) === date;

// 'YYYY-MM-DD' plus a whole number of days (negative goes back)
export const addDays = (date, days) => fromUTC(toUTC(date) + days * DAY_MS);

const daysBetween = (startDate, endDate) => (toUTC(endDate) - toUTC(startDate)) / DAY_MS;

// THE counting rule: 24-hour periods, like real rental companies.
// Pick-up Nov 9, return Nov 10 = 1 day. Nov 10 to Nov 13 = 3 days. Same-day return = 1 day (the minimum).
export const getDays = (startDate, endDate) => Math.max(1, daysBetween(startDate, endDate));

// The day the car is free again: the return date, or the next day for a same-day rental
export const freeFrom = (startDate, endDate) => (endDate > startDate ? endDate : addDays(startDate, 1));

// Two bookings overlap when one starts before the other frees the car.
// Back-to-back is allowed: a car returned on Nov 10 can be picked up again on Nov 10.
export const overlaps = (startA, endA, startB, endB) =>
  startA < freeFrom(startB, endB) && startB < freeFrom(startA, endA);

// 'Nov 10, 2026' (Intl date formatting, read and shown in UTC so the day never shifts)
export const formatDate = date =>
  new Date(toUTC(date)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// 1500 -> '₱1,500' (Intl number formatting)
export const formatPeso = amount => `₱${Number(amount).toLocaleString('en-PH')}`;

// ===== Date ranges for the forms =====

// Checks a pick-up/return pair. Returns { field: message }; {} means valid.
// original (editing): a pick-up date that was NOT changed may be in the past (the rental already started).
export const validateDates = function (startDate, endDate, { original = null, day = today() } = {}) {
  const errors = {};
  const max = addDays(day, MAX_DAYS_AHEAD);
  const startChanged = !original || startDate !== original.startDate;

  if (!isValidDate(startDate)) errors.startDate = 'Pick-up date is required.';
  else if (startChanged && startDate < day) errors.startDate = 'Pick-up date cannot be in the past.';
  else if (startDate > max) errors.startDate = 'Dates must be within the next year.';

  if (!isValidDate(endDate)) errors.endDate = 'Return date is required.';
  else if (isValidDate(startDate) && endDate < startDate) errors.endDate = 'Return date cannot be before the pick-up date.';
  else if (isValidDate(startDate) && daysBetween(startDate, endDate) > MAX_DAYS) {
    errors.endDate = `A booking can be at most ${MAX_DAYS} days.`;
  }
  return errors;
};

export const hasErrors = errors => Object.keys(errors).length > 0;

// Quick chip "N days": return = pick-up + N (24-hour rule). A missing pick-up date becomes today.
export const getQuickRange = (startDate, days, day = today()) => {
  const start = isValidDate(startDate) ? startDate : day;
  return { startDate: start, endDate: addDays(start, days) };
};

// When the pick-up date moves after the return date, the return date is cleared
export const clearEarlyReturn = ({ startDate, endDate }) => ({
  startDate,
  endDate: isValidDate(startDate) && isValidDate(endDate) && endDate < startDate ? '' : endDate,
});

// min/max for the date inputs: no past pick-up, return not before pick-up, at most MAX_DAYS long
export const getDateLimits = function (startDate, day = today()) {
  const startMax = addDays(day, MAX_DAYS_AHEAD);
  const endMin = isValidDate(startDate) ? startDate : day;
  return { startMin: day, startMax, endMin, endMax: addDays(endMin, MAX_DAYS) };
};

// The filter starts at today -> tomorrow (1 day)
export const getDefaultRange = (day = today()) => ({ startDate: day, endDate: addDays(day, 1) });

// Dates for a new booking, copied from the filter. A past (or missing) pick-up date becomes today.
export const getPrefillRange = function ({ startDate, endDate }, day = today()) {
  const start = isValidDate(startDate) && startDate >= day ? startDate : day;
  return { startDate: start, endDate: isValidDate(endDate) && endDate >= start ? endDate : '' };
};

// ===== Cars =====

// Values from a form or a request body can be anything, so text is cleaned the same way everywhere
const text = value => (typeof value === 'string' ? value.trim() : '');

export const normalizePlate = plate => text(plate).toUpperCase().replace(/\s+/g, ' ');

// A real photo: a resized upload (data URL) or one of the catalog files in cars-image/
export const validateImage = function (image) {
  if (typeof image !== 'string' || !PHOTO_PATTERN.test(image)) return 'Please upload a photo of the car.';
  if (image.length > MAX_IMAGE_LENGTH) return 'Photo is still too large after resizing. Please choose another one.';
  return '';
};

// Field checks for a car. Returns { field: message }; {} means valid. (A taken plate is checked by plateTaken.)
export const validateCar = function ({ type, name, plate, dailyRate, image, status }) {
  const errors = {};
  const rate = Number(dailyRate);
  if (!CAR_TYPES.includes(type)) errors.type = 'Please choose a type of car.';
  if (!text(name)) errors.name = 'Model is required.';
  else if (text(name).length > 60) errors.name = 'Model must be 60 characters or fewer.';
  if (!normalizePlate(plate)) errors.plate = 'Plate number is required.';
  else if (!PLATE_PATTERN.test(normalizePlate(plate))) errors.plate = 'Use letters and numbers only, e.g. ABC 1234.';
  if (!Number.isInteger(rate) || rate <= 0) errors.dailyRate = 'Daily rate must be a whole number of pesos above 0.';
  else if (rate > MAX_RATE) errors.dailyRate = `Daily rate must be at most ${formatPeso(MAX_RATE)}.`;
  if (!CAR_STATUSES.includes(status)) errors.status = 'Please choose a status.';
  const imageError = validateImage(image);
  if (imageError) errors.image = imageError;
  return errors;
};

// Another car (not the one being edited) already has this plate
export const plateTaken = (cars, plate, id = null) =>
  cars.some(car => car.id !== id && car.plate === normalizePlate(plate));

// The car as it is saved: cleaned text and a whole-number rate
export const buildCar = data => ({
  name: text(data.name),
  type: data.type,
  plate: normalizePlate(data.plate),
  dailyRate: Number(data.dailyRate),
  image: data.image,
  status: data.status,
});

// ===== Renters (bookings) =====

// The ways people really type a PH mobile number -> one saved form '09XXXXXXXXX'.
// '0917 123 4567', '+63 917 123 4567', '639171234567' and '9171234567' all become '09171234567'.
export const normalizeContact = function (contact) {
  const digits = text(contact).replace(/[\s().-]/g, '').replace(/^\+/, '');
  if (/^639\d{9}$/.test(digits)) return '0' + digits.slice(2);
  if (/^9\d{9}$/.test(digits)) return '0' + digits;
  return digits;
};

// Field checks for a booking. Returns { field: message }; {} means valid.
// cars: every car (to find the chosen one). original: the saved booking when editing.
// (Overlapping bookings are checked by findConflict.)
export const validateRenter = function (data, { cars, original = null, day = today() }) {
  const errors = validateDates(data.startDate, data.endDate, { original, day });
  const deposit = data.deposit === '' || data.deposit === undefined ? 0 : Number(data.deposit);

  if (!text(data.name)) errors.name = 'Renter name cannot be empty.';
  else if (text(data.name).length > 80) errors.name = 'Name must be 80 characters or fewer.';
  if (!text(data.contact)) errors.contact = 'Contact number is required.';
  else if (!CONTACT_PATTERN.test(normalizeContact(data.contact))) {
    errors.contact = 'Enter a PH mobile number, e.g. 0917 123 4567 or +63 917 123 4567.';
  }
  // Editing may keep the saved photo, so a photo is only required for a new booking
  if (data.licensePhoto) {
    if (typeof data.licensePhoto !== 'string' || !UPLOAD_PATTERN.test(data.licensePhoto)) {
      errors.licensePhoto = "Please upload a photo of the driver's license.";
    } else if (data.licensePhoto.length > MAX_IMAGE_LENGTH) {
      errors.licensePhoto = 'Photo is still too large after resizing. Please choose another one.';
    }
  } else if (!original) errors.licensePhoto = "Please upload a photo of the driver's license.";
  if (!Number.isInteger(deposit) || deposit < 0 || deposit > MAX_DEPOSIT) {
    errors.deposit = `Deposit must be a whole number from 0 to ${formatPeso(MAX_DEPOSIT)}.`;
  }

  const car = cars.find(car => car.id === Number(data.carId));
  if (!car) errors.carId = 'Please select a car.';
  else if (car.status === 'maintenance' && original?.carId !== car.id) errors.carId = 'This car is under maintenance.';
  return errors;
};

// The return date a booking really holds the car to. A car picked up and not back by its return date
// (overdue) stays held through today.
export const heldUntil = (renter, day = today()) =>
  renter.status === 'active' && renter.endDate <= day ? addDays(day, 1) : renter.endDate;

// The booking that holds this car on any day of the range, or undefined. ignoreId skips the booking being edited.
export const findConflict = (renters, carId, startDate, endDate, { ignoreId = null, day = today() } = {}) =>
  renters.find(
    r =>
      r.carId === carId &&
      r.id !== ignoreId &&
      BLOCKING.includes(r.status) &&
      overlaps(startDate, endDate, r.startDate, heldUntil(r, day))
  );

export const conflictMessage = conflict =>
  `This car is already booked from ${formatDate(conflict.startDate)} to ${formatDate(conflict.endDate)}.`;

// Days, rate and fee for a booking. The rate is fixed when the booking is made:
// editing with the same car keeps the old rate, even if the car's rate changed since.
// Only a new booking or a different car uses the car's current rate.
export const priceFor = function ({ carId, startDate, endDate }, car, original = null) {
  const sameCar = original && original.carId === Number(carId);
  if (sameCar && original.startDate === startDate && original.endDate === endDate) {
    return { days: original.days, dailyRate: original.dailyRate, fee: original.fee };
  }
  const dailyRate = sameCar ? original.dailyRate : car.dailyRate;
  const days = getDays(startDate, endDate);
  return { days, dailyRate, fee: days * dailyRate }; // whole pesos x whole days: no rounding needed
};

// The booking as it is saved (status, lateFee and returnedOn are set by the caller)
export const buildRenter = (data, car, original = null) => ({
  carId: car.id,
  name: text(data.name),
  contact: normalizeContact(data.contact),
  ...(data.licensePhoto && { licensePhoto: data.licensePhoto }), // none sent: an edit keeps the saved photo
  startDate: data.startDate,
  endDate: data.endDate,
  deposit: data.deposit === '' || data.deposit === undefined ? 0 : Number(data.deposit),
  ...priceFor(data, car, original),
});

// Late return: every day after the return date costs one more day at the booked rate
export const lateFee = (renter, returnDay) =>
  Math.max(0, daysBetween(renter.endDate, returnDay)) * renter.dailyRate;

// ===== Users (staff accounts) =====

const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/;

// New staff account. Returns { field: message }; {} means valid. (A taken username is checked by the database.)
export const validateUser = function ({ username, password }) {
  const errors = {};
  if (!USERNAME_PATTERN.test(text(username).toLowerCase())) {
    errors.username = 'Username: 3 to 30 letters, numbers, dots or underscores.';
  }
  if (typeof password !== 'string' || password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.'; // bcrypt ignores the rest
  return errors;
};

export const normalizeUsername = username => text(username).toLowerCase();

// ===== Status for the screens =====

// A car right now: maintenance (set by the owner), rented (picked up, not returned yet), booked (a pending or
// approved booking holds it today) or available. The server saves this in cars.status, so the database shows
// exactly what the screens show.
export const carStatus = (car, renters, day = today()) => {
  if (car.status === 'maintenance') return 'maintenance';
  if (renters.some(r => r.carId === car.id && r.status === 'active')) return 'rented';
  return findConflict(renters, car.id, day, day, { day }) ? 'booked' : 'available';
};

// The word shown on a booking: its status, or "overdue" when it should have been returned already
export const renterLabel = (renter, day = today()) =>
  renter.status === 'active' && renter.endDate < day ? 'overdue' : renter.status;

// ===== Summary =====

// Numbers for the four summary cards
export const computeSummary = function (cars, renters, day = today()) {
  const earning = renters.filter(r => EARNING.includes(r.status));
  const carsOut = new Set(renters.filter(r => r.status === 'active').map(r => r.carId)).size; // each car once
  const upcoming = renters.filter(r => r.status === 'approved' && r.startDate >= day);
  return {
    earnings: earning.reduce((sum, r) => sum + r.fee + r.lateFee, 0),
    rentals: earning.length,
    carsOut,
    fleet: cars.length,
    utilization: cars.length ? Math.round((carsOut / cars.length) * 100) : 0, // 0 when there are no cars
    upcoming: upcoming.length,
    nextPickup: upcoming.map(r => r.startDate).sort()[0] ?? '',
    pending: renters.filter(r => r.status === 'pending').length,
  };
};
