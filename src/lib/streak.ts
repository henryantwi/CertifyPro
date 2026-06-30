import type { Attempt } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtcDayKey = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate(),
  ).padStart(2, '0')}`;
};

const utcDayKeyForDate = (d: Date): string =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate(),
  ).padStart(2, '0')}`;

export interface StreakResult {
  current: number;
  longest: number;
  lastActivityDaysAgo: number | null;
  daysActiveSet: Set<string>;
}

/**
 * Compute streak from attempts. A streak day is any UTC calendar day with
 * at least one completed attempt. Current streak counts consecutive days
 * ending today (or yesterday — today not yet active is allowed and won't break).
 */
export const computeStreak = (
  attempts: ReadonlyArray<Attempt>,
  now: Date = new Date(),
): StreakResult => {
  const daysActive = new Set<string>();
  for (const a of attempts) {
    if (a.status !== 'completed') continue;
    const iso = a.endTime || a.startTime;
    if (!iso) continue;
    daysActive.add(toUtcDayKey(iso));
  }

  if (daysActive.size === 0) {
    return {
      current: 0,
      longest: 0,
      lastActivityDaysAgo: null,
      daysActiveSet: daysActive,
    };
  }

  // Find most recent active day
  const todayKey = utcDayKeyForDate(now);
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  let lastActivityDaysAgo = Infinity;
  for (const key of daysActive) {
    const [y, m, d] = key.split('-').map(Number);
    const dayUtc = new Date(Date.UTC(y, m - 1, d));
    const diff = Math.round((todayUtc.getTime() - dayUtc.getTime()) / DAY_MS);
    if (diff < lastActivityDaysAgo) lastActivityDaysAgo = diff;
  }

  // Current streak
  let current = 0;
  if (daysActive.has(todayKey)) {
    let cursor = new Date(todayUtc);
    while (daysActive.has(utcDayKeyForDate(cursor))) {
      current++;
      cursor = new Date(cursor.getTime() - DAY_MS);
    }
  } else {
    // Check yesterday — streak still valid until day rolls
    const yesterday = new Date(todayUtc.getTime() - DAY_MS);
    if (daysActive.has(utcDayKeyForDate(yesterday))) {
      let cursor = new Date(yesterday);
      while (daysActive.has(utcDayKeyForDate(cursor))) {
        current++;
        cursor = new Date(cursor.getTime() - DAY_MS);
      }
    }
  }

  // Longest streak
  const sortedKeys = Array.from(daysActive).sort();
  let longest = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const key of sortedKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const cur = new Date(Date.UTC(y, m - 1, d));
    if (prev && cur.getTime() - prev.getTime() === DAY_MS) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prev = cur;
  }

  return {
    current,
    longest,
    lastActivityDaysAgo: Number.isFinite(lastActivityDaysAgo)
      ? lastActivityDaysAgo
      : null,
    daysActiveSet: daysActive,
  };
};
