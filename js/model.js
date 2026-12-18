// MODEL for the staff dashboard. Loads and saves through the server API (helpers/api.js),
// keeps a copy in `state` for the screens, and uses the shared rules (shared/rules.js).
// It never touches the DOM and never imports a view.
import { api } from './helpers/api.js';
import * as rules from './shared/rules.js';

export {
  CAR_TYPES,
  today,
  getQuickRange,
  clearEarlyReturn,
  getDateLimits,
  getDefaultRange,
  getPrefillRange,
  hasErrors,
} from './shared/rules.js';

export const state = {
  cars: [],
  renters: [],
  user: null, // { id, username, role } of whoever is logged in
  users: [], // every account (the owner only; staff cannot see the list)
};

// ===== Load =====

// Throws ApiError (status 401 when nobody is logged in)
export const loadState = async function () {
  const [user, cars, renters] = await Promise.all([api('/me'), api('/cars'), api('/renters')]);
  state.user = user;
  state.cars = cars;
  state.renters = renters;
};

export const logout = () => api('/logout', { method: 'POST' });

// ===== Staff accounts (owner only) =====

export const loadUsers = async function () {
  state.users = await api('/users');
};

// The same checks the server makes. Throws ApiError (409) when the username is taken.
export const validateUser = data => rules.validateUser(data);

export const addUser = async function (data) {
  await api('/users', { method: 'POST', body: data });
  await loadUsers();
};

export const isOwner = () => state.user?.role === 'owner';

// ===== Dates =====

// Checks a pick-up/return pair. renterId (editing): an unchanged past pick-up date is allowed.
export const validateDates = (startDate, endDate, renterId = null) =>
  rules.validateDates(startDate, endDate, { original: findRenter(renterId) });

// ===== Cars =====

export const validateImage = image => rules.validateImage(image);

// The same checks the server makes, so mistakes show at once without a round trip
export const validateCar = function (data) {
  const errors = rules.validateCar(data);
  if (!errors.plate && rules.plateTaken(state.cars, data.plate, data.id)) {
    errors.plate = 'Another car already has this plate number.';
  }
  return errors;
};

// Add (no id) or edit. Throws ApiError with field errors when the server refuses.
export const saveCar = async function (data) {
  const { id, ...car } = data;
  await api(id ? `/cars/${id}` : '/cars', { method: id ? 'PUT' : 'POST', body: car });
  await loadState();
};

// Throws ApiError (409) while the car has bookings
export const deleteCar = async function (id) {
  await api(`/cars/${id}`, { method: 'DELETE' });
  await loadState();
};

// Values for the Edit form. image is '' when the car has no real photo yet, so the form asks for one.
export const getCarFormData = function (id) {
  const car = state.cars.find(car => car.id === id);
  if (!car) return {};
  return { ...car, image: rules.validateImage(car.image) ? '' : car.image };
};

// ===== Availability =====

const findConflict = (carId, startDate, endDate, ignoreId = null) =>
  rules.findConflict(state.renters, carId, startDate, endDate, { ignoreId });

// First day the car is free after a booking. Back-to-back bookings are skipped, so the date is really free.
// Each step moves the day forward, so the loop always ends.
const freeAfter = renter => rules.freeFrom(renter.startDate, rules.heldUntil(renter));
const getAvailableAgain = function (carId, conflict) {
  let day = freeAfter(conflict);
  let next;
  while ((next = findConflict(carId, day, day))) day = freeAfter(next);
  return day;
};

// Every car with its status for the filter dates. Invalid dates: status for today, and no booking allowed.
export const getCarsWithStatus = function (startDate, endDate) {
  const datesValid = !rules.hasErrors(validateDates(startDate, endDate));
  const from = datesValid ? startDate : rules.today();
  const to = datesValid ? endDate : from;

  return state.cars.map(car => {
    const maintenance = car.status === 'maintenance';
    const conflict = maintenance ? null : findConflict(car.id, from, to);
    return {
      ...car,
      maintenance,
      booked: Boolean(conflict),
      availableAgain: conflict ? getAvailableAgain(car.id, conflict) : '', // 'YYYY-MM-DD' or ''
      needsDates: !datesValid,
      canBook: datesValid && !conflict && !maintenance,
    };
  });
};

// The line under the quick chips, or null while the filter dates are not valid
export const getAvailabilitySummary = function (startDate, endDate) {
  if (rules.hasErrors(validateDates(startDate, endDate))) return null;
  const available = getCarsWithStatus(startDate, endDate).filter(car => car.canBook).length;
  const total = state.cars.length;
  return { startDate, endDate, days: rules.getDays(startDate, endDate), available, total, noneAvailable: total > 0 && available === 0 };
};

// One car for the details dialog: status for the filter dates, status right now, and its bookings
export const getCarDetails = function (id, startDate, endDate) {
  const car = getCarsWithStatus(startDate, endDate).find(car => car.id === id);
  if (!car) return null;
  return {
    ...car,
    now: rules.carStatus(car, state.renters),
    canChange: isOwner(),
    renters: getRenterList().filter(r => r.carId === id),
  };
};

// ===== Renters (bookings) =====

const findRenter = id => state.renters.find(r => r.id === id) ?? null;

// { days, dailyRate, fee } for the live preview, or null while the car or dates are missing or invalid
export const getQuote = function (carId, startDate, endDate, renterId = null) {
  const car = state.cars.find(car => car.id === carId);
  if (!car || rules.hasErrors(validateDates(startDate, endDate, renterId))) return null;
  return rules.priceFor({ carId, startDate, endDate }, car, findRenter(renterId));
};

// The same checks the server makes, including double bookings
export const validateRenter = function (data) {
  const original = findRenter(data.id);
  const errors = rules.validateRenter(data, { cars: state.cars, original });
  if (!errors.carId && !errors.startDate && !errors.endDate) {
    const conflict = findConflict(data.carId, data.startDate, data.endDate, data.id);
    if (conflict) errors.carId = rules.conflictMessage(conflict);
  }
  return errors;
};

// Add (no id, approved at once) or edit. Throws ApiError with field errors when the server refuses.
export const saveRenter = async function (data) {
  const { id, ...renter } = data;
  await api(id ? `/renters/${id}` : '/renters', { method: id ? 'PUT' : 'POST', body: renter });
  await loadState();
};

// approve, reject, pickup, return or cancel
export const changeRenterStatus = async function (id, action) {
  await api(`/requests/${id}`, { method: 'PUT', body: { action } });
  await loadState();
};

export const deleteRenter = async function (id) {
  await api(`/renters/${id}`, { method: 'DELETE' });
  await loadState();
};

// Values for the Edit form
export const getRenter = id => findRenter(id);

// Cars that can be picked in the renter form: not under maintenance, plus the booking's own car when editing
export const getBookableCars = (renterId = null) =>
  state.cars.filter(car => car.status !== 'maintenance' || car.id === findRenter(renterId)?.carId);

// Bookings ready for the list: car name, plate, label, allowed buttons; latest pick-up first (the server sorts)
export const getRenterList = () =>
  state.renters.map(r => {
    const car = state.cars.find(car => car.id === r.carId);
    return {
      ...r,
      carName: car?.name ?? 'Unknown car',
      carPlate: car?.plate ?? '',
      label: rules.renterLabel(r),
      actions: rules.allowedActions(r.status),
      canEdit: rules.canEdit(r.status),
      canDelete: rules.canDelete(r.status),
      total: r.fee + r.lateFee,
      // From the booking history: e.g. "approved by owner", "requested by the client" ('' for old bookings)
      handledBy: r.lastAction ? `${r.lastAction} by ${r.lastBy ?? 'the client'}` : '',
    };
  });

// ===== Summary =====

export const getSummary = () => rules.computeSummary(state.cars, state.renters);
