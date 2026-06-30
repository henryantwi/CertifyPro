import type { Attempt, Bookmark } from '../types';
import { computeStreak } from './streak';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string; // emoji as a lightweight default
  earned: boolean;
  progress?: { current: number; target: number };
}

export interface AchievementInput {
  attempts: ReadonlyArray<Attempt>;
  bookmarks: ReadonlyArray<Bookmark>;
  totalAnsweredQuestions?: number;
}

const completed = (a: Attempt) => a.status === 'completed';

export const deriveAchievements = ({
  attempts,
  bookmarks,
}: AchievementInput): Achievement[] => {
  const completedAttempts = attempts.filter(completed);
  const perfectScore = completedAttempts.some((a) => (a.score ?? 0) >= 100);
  const examAttempts = completedAttempts.filter((a) => a.mode === 'exam');
  const totalQuestionsAnswered = completedAttempts.reduce(
    (acc, a) => acc + Object.keys(a.answers || {}).length,
    0,
  );
  const { longest, current } = computeStreak(attempts);
  const speedRunner = examAttempts.some((a) => {
    if (!a.endTime || !a.startTime || !a.durationMinutes) return false;
    const usedMs = new Date(a.endTime).getTime() - new Date(a.startTime).getTime();
    const totalMs = a.durationMinutes * 60_000;
    if (totalMs <= 0) return false;
    return usedMs < totalMs * 0.7 && (a.score ?? 0) >= 70;
  });

  const passedExams = examAttempts.filter((a) => (a.score ?? 0) >= 70).length;

  const items: Achievement[] = [
    {
      id: 'first-attempt',
      title: 'First Steps',
      description: 'Complete your first practice or exam.',
      icon: '🌱',
      earned: completedAttempts.length >= 1,
      progress: { current: Math.min(1, completedAttempts.length), target: 1 },
    },
    {
      id: 'perfect-score',
      title: 'Flawless Victory',
      description: 'Score 100% on any session.',
      icon: '🏆',
      earned: perfectScore,
    },
    {
      id: 'streak-5',
      title: 'On a Roll',
      description: 'Maintain a 5-day study streak.',
      icon: '🔥',
      earned: Math.max(current, longest) >= 5,
      progress: {
        current: Math.min(5, Math.max(current, longest)),
        target: 5,
      },
    },
    {
      id: 'answered-100',
      title: 'Centurion',
      description: 'Answer 100 questions across sessions.',
      icon: '💯',
      earned: totalQuestionsAnswered >= 100,
      progress: {
        current: Math.min(100, totalQuestionsAnswered),
        target: 100,
      },
    },
    {
      id: 'bookmark-collector',
      title: 'Bookmark Collector',
      description: 'Bookmark 10 questions.',
      icon: '🔖',
      earned: bookmarks.length >= 10,
      progress: { current: Math.min(10, bookmarks.length), target: 10 },
    },
    {
      id: 'speed-runner',
      title: 'Speed Runner',
      description: 'Pass an exam with more than 30% of the time remaining.',
      icon: '⚡',
      earned: speedRunner,
    },
    {
      id: 'exam-pro',
      title: 'Exam Pro',
      description: 'Pass 3 exam simulations.',
      icon: '🎓',
      earned: passedExams >= 3,
      progress: { current: Math.min(3, passedExams), target: 3 },
    },
    {
      id: 'dedicated',
      title: 'Dedicated Learner',
      description: 'Complete 10 sessions.',
      icon: '📚',
      earned: completedAttempts.length >= 10,
      progress: {
        current: Math.min(10, completedAttempts.length),
        target: 10,
      },
    },
  ];

  return items;
};
