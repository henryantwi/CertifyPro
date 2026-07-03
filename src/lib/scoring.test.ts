import { describe, it, expect } from 'vitest';
import { isAnswerCorrect, isAnswered, calculateScore } from './scoring';
import type { Question } from '../types';

// Minimal factory — only the fields scoring reads.
const q = (partial: Partial<Question>): Question => ({
  id: 'q1',
  certificationId: 'c',
  sectionId: 's',
  type: 'single-choice',
  content: '',
  correctAnswer: '',
  explanation: '',
  ...partial,
});

describe('isAnswerCorrect', () => {
  it('single-choice / true-false / code-snippet: exact match', () => {
    expect(isAnswerCorrect(q({ type: 'single-choice', correctAnswer: 'B' }), 'B')).toBe(true);
    expect(isAnswerCorrect(q({ type: 'single-choice', correctAnswer: 'B' }), 'A')).toBe(false);
    expect(isAnswerCorrect(q({ type: 'true-false', correctAnswer: 'true' }), 'true')).toBe(true);
    expect(isAnswerCorrect(q({ type: 'code-snippet', correctAnswer: 'x' }), 'x')).toBe(true);
  });

  it('multiple-choice: set equality, order-independent', () => {
    const mc = q({ type: 'multiple-choice', correctAnswer: ['A', 'C'] });
    expect(isAnswerCorrect(mc, ['C', 'A'])).toBe(true);
    expect(isAnswerCorrect(mc, ['A'])).toBe(false);
    expect(isAnswerCorrect(mc, ['A', 'C', 'B'])).toBe(false);
  });

  it('drag-drop: order matters', () => {
    const dd = q({ type: 'drag-drop', correctAnswer: ['1', '2', '3'] });
    expect(isAnswerCorrect(dd, ['1', '2', '3'])).toBe(true);
    expect(isAnswerCorrect(dd, ['2', '1', '3'])).toBe(false);
  });

  it('fill-blank: any accepted answer, normalized', () => {
    const fb = q({ type: 'fill-blank', correctAnswer: ['S3', 'Amazon S3'] });
    expect(isAnswerCorrect(fb, '  amazon s3 ')).toBe(true);
    expect(isAnswerCorrect(fb, 'S3')).toBe(true);
    expect(isAnswerCorrect(fb, 'EC2')).toBe(false);
    expect(isAnswerCorrect(fb, undefined)).toBe(false);
  });

  it('hotspot: picked region id matches correct id', () => {
    const hs = q({ type: 'hotspot', correctAnswer: 'r2', regions: [] });
    expect(isAnswerCorrect(hs, 'r2')).toBe(true);
    expect(isAnswerCorrect(hs, 'r1')).toBe(false);
  });

  it('matching: every pair must be mapped correctly', () => {
    const m = q({ type: 'matching', pairs: [{ left: 'A', right: '1' }, { left: 'B', right: '2' }] });
    expect(isAnswerCorrect(m, { A: '1', B: '2' })).toBe(true);
    expect(isAnswerCorrect(m, { A: '1', B: '1' })).toBe(false);
    expect(isAnswerCorrect(m, { A: '1' })).toBe(false);
    expect(isAnswerCorrect(m, undefined)).toBe(false);
  });

  it('case-study: all sub-questions must be correct', () => {
    const cs = q({
      type: 'case-study',
      subQuestions: [
        { id: 's1', type: 'single-choice', content: '', options: ['A', 'B'], correctAnswer: 'A' },
        { id: 's2', type: 'multiple-choice', content: '', options: ['X', 'Y'], correctAnswer: ['X', 'Y'] },
      ],
    });
    expect(isAnswerCorrect(cs, { s1: 'A', s2: ['Y', 'X'] })).toBe(true);
    expect(isAnswerCorrect(cs, { s1: 'B', s2: ['X', 'Y'] })).toBe(false);
    expect(isAnswerCorrect(cs, { s1: 'A' })).toBe(false);
  });
});

describe('isAnswered', () => {
  it('handles scalars, arrays, matching and case-study', () => {
    expect(isAnswered(q({ type: 'single-choice' }), '')).toBe(false);
    expect(isAnswered(q({ type: 'single-choice' }), 'A')).toBe(true);
    expect(isAnswered(q({ type: 'multiple-choice' }), [])).toBe(false);
    const m = q({ type: 'matching', pairs: [{ left: 'A', right: '1' }] });
    expect(isAnswered(m, {})).toBe(false);
    expect(isAnswered(m, { A: '1' })).toBe(true);
    const cs = q({
      type: 'case-study',
      subQuestions: [{ id: 's1', type: 'single-choice', content: '', options: [], correctAnswer: 'A' }],
    });
    expect(isAnswered(cs, {})).toBe(false);
    expect(isAnswered(cs, { s1: 'A' })).toBe(true);
  });
});

describe('calculateScore', () => {
  it('rounds percentage of correct answers', () => {
    const qs = [
      q({ id: 'a', type: 'single-choice', correctAnswer: 'A' }),
      q({ id: 'b', type: 'single-choice', correctAnswer: 'B' }),
      q({ id: 'c', type: 'single-choice', correctAnswer: 'C' }),
    ];
    expect(calculateScore(qs, { a: 'A', b: 'B', c: 'C' })).toBe(100);
    expect(calculateScore(qs, { a: 'A', b: 'X', c: 'C' })).toBe(67);
    expect(calculateScore([], {})).toBe(0);
  });
});
