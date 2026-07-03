/**
 * Fill-in-the-blank question.
 *   correctAnswer: string[]  – acceptable answers (matched case/space-insensitive)
 *   userAnswer:    string
 */
import { Box, TextField, Typography } from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';
import { isAnswerCorrect } from '../../lib/scoring';
import type { Question } from '../../types';

interface Props {
  question: Question;
  userAnswer: string | undefined;
  onChange: (answer: string) => void;
  disabled?: boolean;
}

export const FillBlankQuestion = ({ question, userAnswer, onChange, disabled }: Props) => {
  const accepted = Array.isArray(question.correctAnswer)
    ? question.correctAnswer
    : [question.correctAnswer].filter(Boolean);
  const correct = disabled && isAnswerCorrect(question, userAnswer);

  return (
    <Box>
      <TextField
        fullWidth
        disabled={disabled}
        value={userAnswer ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your answer"
        color={disabled ? (correct ? 'success' : 'error') : 'primary'}
        focused={disabled || undefined}
        slotProps={{
          input: {
            endAdornment: disabled ? (
              correct ? <CheckCircle color="success" /> : <Cancel color="error" />
            ) : undefined,
          },
        }}
      />
      {disabled && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          Accepted: {accepted.join(' · ')}
        </Typography>
      )}
    </Box>
  );
};
