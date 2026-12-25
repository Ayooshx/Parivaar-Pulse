/** Wall-clock parts of an instant in an IANA timezone. */
export function local(value: string | number | Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(value));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function toUtc(date: string, time: string, timeZone: string) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const offset = (t: number) => { const l = local(t, timeZone); return Date.parse(`${l.date}T${l.time}:00Z`) - t; };
  return new Date(wall - offset(wall - offset(wall)));
}
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Returns null for bad input or a clock time skipped by daylight saving. End before start means next day. */
export function range(date: string, start: string, end: string, timeZone: string) {
  try {
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !/^\d\d:\d\d$/.test(start) || !/^\d\d:\d\d$/.test(end) || start === end) return null;
    const from = toUtc(date, start, timeZone);
    const to = toUtc(end < start ? addDays(date, 1) : date, end, timeZone);
    if (local(from, timeZone).time !== start || local(to, timeZone).time !== end) return null;
    return { starts_at: from.toISOString(), ends_at: to.toISOString() };
  } catch { return null; }
}
