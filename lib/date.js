// Calendar date as YYYY-MM-DD in the user's own time zone.
// toISOString() gives the UTC date, which in Bangladesh (UTC+6) is still
// yesterday between midnight and 6 AM.
export function localDate(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
