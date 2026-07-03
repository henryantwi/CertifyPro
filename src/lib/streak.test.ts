import { describe, it, expect } from 'vitest';
import { computeStreak } from './streak';
import type { Attempt } from '../types';

const NOW = new Date('2026-07-03T12:00:00Z');

const attempt = (iso: string, status: Attempt['status'] = 'completed'): Attempt => ({
  id: iso,
  userId: 'u',
  certificationId: 'c',
  mode: 'practice',
  startTime: iso,
  endTime: iso,
  status,
  answers: {},
});

describe('computeStreak', () => {
  it('returns zeros for no completed attempts', () => {
    expect(computeStreak([], NOW)).toMatchObject({ current: 0, longest: 0, lastActivityDaysAgo: null });
    // in-progress attempts don't count
    expect(computeStreak([attempt('2026-07-03T09:00:00Z', 'in-progress')], NOW).current).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    const r = computeStreak(
      [attempt('2026-07-01T09:00:00Z'), attempt('2026-07-02T09:00:00Z'), attempt('2026-07-03T09:00:00Z')],
      NOW,
    );
    expect(r.current).toBe(3);
    expect(r.longest).toBe(3);
    expect(r.lastActivityDaysAgo).toBe(0);
  });

  it('keeps streak alive if last activity was yesterday (today not yet active)', () => {
    const r = computeStreak([attempt('2026-07-01T09:00:00Z'), attempt('2026-07-02T09:00:00Z')], NOW);
    expect(r.current).toBe(2);
    expect(r.lastActivityDaysAgo).toBe(1);
  });

  it('breaks current streak after a gap but keeps longest', () => {
    const r = computeStreak(
      [attempt('2026-06-20T09:00:00Z'), attempt('2026-06-21T09:00:00Z'), attempt('2026-06-22T09:00:00Z')],
      NOW,
    );
    expect(r.current).toBe(0);
    expect(r.longest).toBe(3);
  });

  it('dedupes multiple attempts on the same day', () => {
    const r = computeStreak([attempt('2026-07-03T08:00:00Z'), attempt('2026-07-03T20:00:00Z')], NOW);
    expect(r.current).toBe(1);
    expect(r.daysActiveSet.size).toBe(1);
  });
});
