import { describe, it, expect } from 'vitest';
import { deriveAchievements, type Achievement } from './achievements';
import type { Attempt, Bookmark } from '../types';

const earned = (list: Achievement[], id: string) => list.find((a) => a.id === id)?.earned;

const attempt = (p: Partial<Attempt>): Attempt => ({
  id: Math.random().toString(),
  userId: 'u',
  certificationId: 'c',
  mode: 'practice',
  startTime: '2026-07-03T09:00:00Z',
  endTime: '2026-07-03T09:30:00Z',
  status: 'completed',
  answers: {},
  ...p,
});

describe('deriveAchievements', () => {
  it('no data → nothing earned', () => {
    const a = deriveAchievements({ attempts: [], bookmarks: [] });
    expect(a.every((x) => !x.earned)).toBe(true);
  });

  it('first attempt and perfect score', () => {
    const a = deriveAchievements({ attempts: [attempt({ score: 100 })], bookmarks: [] });
    expect(earned(a, 'first-attempt')).toBe(true);
    expect(earned(a, 'perfect-score')).toBe(true);
  });

  it('exam-pro needs 3 passed exams', () => {
    const exams = [80, 75, 90].map((score) => attempt({ mode: 'exam', score }));
    expect(earned(deriveAchievements({ attempts: exams, bookmarks: [] }), 'exam-pro')).toBe(true);
    const twoPass = [80, 75, 40].map((score) => attempt({ mode: 'exam', score }));
    expect(earned(deriveAchievements({ attempts: twoPass, bookmarks: [] }), 'exam-pro')).toBe(false);
  });

  it('bookmark-collector needs 10', () => {
    const bms: Bookmark[] = Array.from({ length: 10 }, (_, i) => ({
      id: `b${i}`,
      userId: 'u',
      questionId: `q${i}`,
      certificationId: 'c',
      createdAt: '2026-07-03T00:00:00Z',
    }));
    expect(earned(deriveAchievements({ attempts: [], bookmarks: bms }), 'bookmark-collector')).toBe(true);
  });

  it('speed-runner: pass an exam using <70% of the time', () => {
    const fast = attempt({
      mode: 'exam',
      score: 85,
      startTime: '2026-07-03T09:00:00Z',
      endTime: '2026-07-03T09:30:00Z', // 30 min used
      durationMinutes: 60, // of 60 → 50% used
    });
    expect(earned(deriveAchievements({ attempts: [fast], bookmarks: [] }), 'speed-runner')).toBe(true);
  });
});
