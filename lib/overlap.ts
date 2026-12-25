type Slot = { user_id: string; starts_at: string; ends_at: string };
type Span = [number, number];

/** Intervals when every listed member is free, at least `minMinutes` long. */
export function commonTimes(slots: Slot[], users: string[], after: number, minMinutes = 30): Span[] {
  let common: Span[] | undefined;
  for (const user of users) {
    const own: Span[] = [];
    const sorted = slots.filter((s) => s.user_id === user)
      .map((s): Span => [Math.max(Date.parse(s.starts_at), after), Date.parse(s.ends_at)])
      .filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
    for (const [a, b] of sorted) {
      const last = own.at(-1);
      if (last && a <= last[1]) last[1] = Math.max(last[1], b); else own.push([a, b]);
    }
    common = common ? common.flatMap(([a, b]) => own.map(([c, d]): Span => [Math.max(a, c), Math.min(b, d)]).filter(([x, y]) => y > x)) : own;
  }
  return (common ?? []).filter(([a, b]) => b - a >= minMinutes * 60_000);
}
