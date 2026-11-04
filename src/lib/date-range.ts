const DAY_MS = 24 * 60 * 60 * 1000;

export function periodStartMs(days: number, now: Date = new Date()): number {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return todayStart - (days - 1) * DAY_MS;
}

export function periodStartIso(days: number, now: Date = new Date()): string {
  return new Date(periodStartMs(days, now)).toISOString();
}
