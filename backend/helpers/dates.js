// Dates are 'YYYY-MM-DD' strings, compared directly (same rules as the front end)
const DAY_MS = 24 * 60 * 60 * 1000;
const pad = n => String(n).padStart(2, '0');

const toUTC = function (date) {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const fromUTC = function (ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export const isValidDate = date =>
  typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && fromUTC(toUTC(date)) === date;

export const today = function () {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

// Both dates count: same-day = 1 day
export const getDays = (start, end) => (toUTC(end) - toUTC(start)) / DAY_MS + 1;

export const overlaps = (startA, endA, startB, endB) => startA <= endB && startB <= endA;
