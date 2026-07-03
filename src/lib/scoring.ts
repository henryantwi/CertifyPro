import { Question, SubQuestion } from '../types';

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Correctness for a plain choice sub-answer (single/multiple/true-false). */
function choiceCorrect(
  type: SubQuestion['type'],
  correctAnswer: string | string[],
  userAnswer: any,
): boolean {
  if (type === 'multiple-choice') {
    const correctArr = Array.isArray(correctAnswer) ? correctAnswer : [];
    const answerArr = Array.isArray(userAnswer) ? userAnswer : [];
    return (
      correctArr.length === answerArr.length &&
      correctArr.every((val) => answerArr.includes(val))
    );
  }
  return userAnswer === correctAnswer;
}

export function isAnswerCorrect(q: Question, userAnswer: any): boolean {
  switch (q.type) {
    case 'single-choice':
    case 'true-false':
    case 'code-snippet':
      return userAnswer === q.correctAnswer;

    case 'multiple-choice':
      return choiceCorrect('multiple-choice', q.correctAnswer, userAnswer);

    case 'drag-drop': {
      const correctArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
      const answerArr = Array.isArray(userAnswer) ? userAnswer : [];
      if (correctArr.length !== answerArr.length) return false;
      return correctArr.every((val: any, i: number) => val === answerArr[i]);
    }

    case 'fill-blank': {
      // correctAnswer is a list of acceptable answers; any (normalized) match wins.
      const accepted = Array.isArray(q.correctAnswer)
        ? q.correctAnswer
        : [q.correctAnswer];
      if (typeof userAnswer !== 'string') return false;
      return accepted.some((a: any) => typeof a === 'string' && norm(a) === norm(userAnswer));
    }

    case 'hotspot':
      // correctAnswer is the correct region id; userAnswer is the picked region id.
      return typeof userAnswer === 'string' && userAnswer === q.correctAnswer;

    case 'matching': {
      const pairs = q.pairs ?? [];
      if (pairs.length === 0) return false;
      const answer = userAnswer && typeof userAnswer === 'object' ? userAnswer : {};
      return pairs.every((p) => answer[p.left] === p.right);
    }

    case 'case-study': {
      const subs = q.subQuestions ?? [];
      if (subs.length === 0) return false;
      const answer = userAnswer && typeof userAnswer === 'object' ? userAnswer : {};
      return subs.every((sq) => choiceCorrect(sq.type, sq.correctAnswer, answer[sq.id]));
    }

    default:
      return false;
  }
}

export function isAnswered(q: Question, userAnswer: any): boolean {
  if (q.type === 'matching') {
    const pairs = q.pairs ?? [];
    if (!userAnswer || typeof userAnswer !== 'object') return false;
    return pairs.some((p) => userAnswer[p.left]);
  }
  if (q.type === 'case-study') {
    const subs = q.subQuestions ?? [];
    if (!userAnswer || typeof userAnswer !== 'object') return false;
    return subs.some((sq) => {
      const a = userAnswer[sq.id];
      return Array.isArray(a) ? a.length > 0 : a !== undefined && a !== null && a !== '';
    });
  }
  if (userAnswer === undefined || userAnswer === null) return false;
  if (Array.isArray(userAnswer)) return userAnswer.length > 0;
  return userAnswer !== '';
}

export function calculateScore(questions: Question[], answers: Record<string, any>): number {
  if (questions.length === 0) return 0;
  let correct = 0;
  questions.forEach(q => {
    if (isAnswerCorrect(q, answers[q.id])) correct++;
  });
  return Math.round((correct / questions.length) * 100);
}
