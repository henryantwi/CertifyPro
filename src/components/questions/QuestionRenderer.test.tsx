import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { QuestionRenderer } from './QuestionRenderer';
import { isAnswerCorrect } from '../../lib/scoring';
import type { Question } from '../../types';

const q = (partial: Partial<Question>): Question => ({
  id: 'q1',
  certificationId: 'c',
  sectionId: 's',
  type: 'single-choice',
  content: 'Prompt',
  correctAnswer: '',
  explanation: '',
  ...partial,
});

describe('QuestionRenderer — new question types', () => {
  it('fill-blank: typing calls onChange; the value scores correctly', () => {
    const onChange = vi.fn();
    const question = q({ type: 'fill-blank', correctAnswer: ['Amazon S3', 'S3'] });
    render(<QuestionRenderer question={question} userAnswer="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText('Type your answer'), {
      target: { value: 's3' },
    });
    expect(onChange).toHaveBeenCalledWith('s3');
    expect(isAnswerCorrect(question, 's3')).toBe(true); // normalized match
  });

  it('hotspot: clicking a region reports its id', () => {
    const onChange = vi.fn();
    const question = q({
      type: 'hotspot',
      imageUrl: 'https://example.com/i.png',
      correctAnswer: 'r2',
      regions: [
        { id: 'r1', label: 'Top', x: 0, y: 0, w: 20, h: 20 },
        { id: 'r2', label: 'Bottom', x: 0, y: 50, w: 20, h: 20 },
      ],
    });
    render(<QuestionRenderer question={question} userAnswer={undefined} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bottom' }));
    expect(onChange).toHaveBeenCalledWith('r2');
    expect(isAnswerCorrect(question, 'r2')).toBe(true);
  });

  it('case-study: answering a sub-question merges into the answer map', () => {
    const onChange = vi.fn();
    const question = q({
      type: 'case-study',
      subQuestions: [
        { id: 's1', type: 'single-choice', content: 'Pick', options: ['A', 'B'], correctAnswer: 'A' },
      ],
    });
    render(
      <QuestionRenderer question={question} userAnswer={{ s2: 'x' }} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'A' }));
    // preserves existing answers, adds the new one
    expect(onChange).toHaveBeenCalledWith({ s2: 'x', s1: 'A' });
  });

  it('matching: renders every left item and a dropdown per pair', () => {
    const onChange = vi.fn();
    const question = q({
      type: 'matching',
      pairs: [
        { left: 'Compute', right: 'EC2' },
        { left: 'Storage', right: 'S3' },
      ],
    });
    render(<QuestionRenderer question={question} userAnswer={undefined} onChange={onChange} />);
    expect(screen.getByText('Compute')).toBeInTheDocument();
    expect(screen.getByText('Storage')).toBeInTheDocument();
    expect(screen.getAllByRole('combobox')).toHaveLength(2);
  });

  it('code-snippet: renders choices and reports the picked option', () => {
    const onChange = vi.fn();
    const question = q({
      type: 'code-snippet',
      content: '```js\nconsole.log(1)\n```\nWhat prints?',
      options: ['1', '2'],
      correctAnswer: '1',
    });
    const { container } = render(
      <QuestionRenderer question={question} userAnswer="" onChange={onChange} />,
    );
    const radios = within(container).getAllByRole('radio');
    fireEvent.click(radios[0]);
    expect(onChange).toHaveBeenCalledWith('1');
  });
});
