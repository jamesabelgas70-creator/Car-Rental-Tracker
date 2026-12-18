// Display formatting for the views only. No state and no rental rules live here.

// 1500 -> '₱1,500' (one function for the browser and the server's messages)
export { formatPeso } from '../shared/rules.js';

// Text typed by people (names, plates, contacts) must go through this before it is put into HTML,
// or a name like <img src=x onerror=alert(1)> would run as code (XSS).
export const escapeHtml = value =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

// 'YYYY-MM-DD' -> 'Nov 10, 2026' (year: false -> 'Nov 10', weekday: true -> 'Mon, Nov 10, 2026').
// The date is read as UTC and shown in UTC, so the day never shifts with the computer's time zone.
export const formatDate = function (date, { year = true, weekday = false } = {}) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: weekday ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
};

// 'pending' -> 'Pending' for badges
export const capitalize = word => word.charAt(0).toUpperCase() + word.slice(1);
