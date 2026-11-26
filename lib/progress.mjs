export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export function shiftDay(day, offset) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
export function summarizeActivity(dates, today = dayKey()) {
  /** @type {Record<string, number>} */
  const counts = {};
  for (const day of dates.filter(d => d && d <= today)) counts[day] = (counts[day] || 0) + 1;
  const days = Object.keys(counts).sort();
  let best = 0, run = 0, previous = '';
  for (const day of days) {
    run = previous && shiftDay(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run); previous = day;
  }
  let cursor = counts[today] ? today : shiftDay(today, -1), current = 0;
  while (counts[cursor]) { current++; cursor = shiftDay(cursor, -1); }
  return { counts, current, best, today: counts[today] || 0, activeDays: days.length };
}
