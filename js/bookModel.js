// MODEL for the public booking page (book.html). No login: it only sees cars and which are free,
// never other people's bookings. Never touches the DOM and never imports a view.
import { api } from './helpers/api.js';
import * as rules from './shared/rules.js';

export {
  getQuickRange,
  clearEarlyReturn,
  getDateLimits,
  getDefaultRange,
  getPrefillRange,
  hasErrors,
} from './shared/rules.js';

export const state = {
  cars: [], // every car with available: true/false for the chosen dates
  startDate: '',
  endDate: '',
};

export const validateDates = (startDate, endDate) => rules.validateDates(startDate, endDate);

// Asks the server which cars are free. Invalid dates: just the car list, with nothing bookable.
export const loadAvailability = async function (startDate, endDate) {
  const valid = !rules.hasErrors(validateDates(startDate, endDate));
  const query = new URLSearchParams({ start: startDate, end: endDate });
  state.cars = valid ? (await api(`/availability?${query}`)).cars : (await api('/cars')).map(car => ({ ...car, available: false }));
  state.startDate = startDate;
  state.endDate = endDate;
};

// Same shape as the dashboard model, so the same CarListView can show the cards
export const getCarsWithStatus = function () {
  const datesValid = !rules.hasErrors(validateDates(state.startDate, state.endDate));
  return state.cars.map(car => {
    const maintenance = car.status === 'maintenance';
    return {
      ...car,
      maintenance,
      booked: !maintenance && datesValid && !car.available,
      availableAgain: '',
      needsDates: !datesValid,
      canBook: datesValid && car.available,
    };
  });
};

export const getAvailabilitySummary = function (startDate, endDate) {
  if (rules.hasErrors(validateDates(startDate, endDate))) return null;
  const available = state.cars.filter(car => car.available).length;
  const total = state.cars.length;
  return { startDate, endDate, days: rules.getDays(startDate, endDate), available, total, noneAvailable: total > 0 && available === 0 };
};

export const getBookableCars = () => state.cars.filter(car => car.status !== 'maintenance');

export const getQuote = function (carId, startDate, endDate) {
  const car = state.cars.find(car => car.id === carId);
  if (!car || rules.hasErrors(validateDates(startDate, endDate))) return null;
  return rules.priceFor({ carId, startDate, endDate }, car);
};

// Field checks before sending. The server repeats them and also checks for double bookings.
export const validateRequest = data => rules.validateRenter(data, { cars: state.cars });

// Returns { id, status, days, fee }. Throws ApiError with field errors when the server refuses.
export const sendRequest = data => api('/requests', { method: 'POST', body: data });
