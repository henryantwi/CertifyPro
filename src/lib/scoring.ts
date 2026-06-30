import { Question } from '../types';

export function isAnswerCorrect(q: Question, userAnswer: any): boolean {
  if (q.type === 'single-choice' || q.type === 'true-false') {
    return userAnswer === q.correctAnswer;
  }

  if (q.type === 'multiple-choice') {
    const correctArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
    const answerArr = Array.isArray(userAnswer) ? userAnswer : [];
    return (
      correctArr.length === answerArr.length &&
      correctArr.every((val: any) => answerArr.includes(val))
    );
  }

  if (q.type === 'drag-drop') {
    const correctArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
    const answerArr = Array.isArray(userAnswer) ? userAnswer : [];
    if (correctArr.length !== answerArr.length) return false;
    return correctArr.every((val: any, i: number) => val === answerArr[i]);
  }

  return false;
}

export function isAnswered(q: Question, userAnswer: any): boolean {
  if (userAnswer === undefined || userAnswer === null) return false;
  if (Array.isArray(userAnswer)) return userAnswer.length > 0;
  return userAnswer !== '';
}

export function calculateScore(questions: Question[], answers: Record<string, any>): number {
  let correct = 0;
  questions.forEach(q => {
    if (isAnswerCorrect(q, answers[q.id])) correct++;
  });
  return Math.round((correct / questions.length) * 100);
}
