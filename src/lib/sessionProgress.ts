import type { Question } from '../types';

export const examProgressKey = (scopeId: string) => `exam-start-${scopeId}`;
export const practiceProgressKey = (scopeId: string) => `practice-progress-${scopeId}`;

export interface ExamProgress {
  startEpochMs: number;
  totalDurationMs: number;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, unknown>;
  flagged: Record<string, boolean>;
  timePerQuestion?: Record<string, number>;
}

export interface PracticeProgress {
  questionIds: string[];
  retakeIds: string[] | null;
  currentIndex: number;
  answers: Record<string, unknown>;
  revealed: Record<string, boolean>;
  flagged: Record<string, boolean>;
  startTime: string;
}

export function readSessionJson<T>(key: string): T | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    sessionStorage.removeItem(key);
    return null;
  }
}

export function writeSessionJson(key: string, value: unknown): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable — ignore.
  }
}

export function clearSessionProgress(key: string): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.removeItem(key);
}

/** Restore questions in the order the user originally saw them. */
export function orderQuestionsByIds(
  questions: Question[],
  ids: string[],
): Question[] {
  const byId = new Map(questions.map(q => [q.id, q]));
  return ids.map(id => byId.get(id)).filter((q): q is Question => Boolean(q));
}
