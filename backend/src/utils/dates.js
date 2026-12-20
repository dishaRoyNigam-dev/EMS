import env from '../config/env.js';

// en-CA formats as YYYY-MM-DD
const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: env.APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Calendar date (YYYY-MM-DD) of an instant, in the business timezone. */
export const dateStr = (d = new Date()) => dayFormatter.format(d);

/** Parse a strict YYYY-MM-DD string into a UTC-midnight Date. Returns null if invalid. */
export const parseDateOnly = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10) === s ? d : null; // rejects 2026-02-30
};

export const toDateOnlyStr = (d) => d.toISOString().slice(0, 10);

/** Today's calendar date as a UTC-midnight Date (the form leave/holiday dates are stored in). */
export const todayUTC = () => parseDateOnly(dateStr());

export function* eachDayUTC(start, end) {
  const cur = new Date(start);
  while (cur <= end) {
    yield new Date(cur);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
}

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
