/**
 * Case-study question — a scenario plus several choice sub-questions.
 *   subQuestions: SubQuestion[]
 *   userAnswer:   Record<subId, string | string[]>
 *
 * Sub-questions are choice-only (single / multiple / true-false), so the
 * controls are rendered inline here rather than via QuestionRenderer (avoids a
 * circular import — QuestionRenderer delegates to this component).
 */
import {
  Box,
  Paper,
  Typography,
  RadioGroup,
  Radio,
  FormControlLabel,
  FormControl,
  FormGroup,
  Checkbox,
} from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';
import Markdown from 'react-markdown';
import type { SubQuestion } from '../../types';
import { markdownBodySx, choiceLabelSx } from './markdownStyles';

interface Props {
  subQuestions: SubQuestion[];
  userAnswer: Record<string, string | string[]> | undefined;
  onChange: (answer: Record<string, string | string[]>) => void;
  disabled?: boolean;
}

const isSubCorrect = (sq: SubQuestion, a: any): boolean => {
  if (sq.type === 'multiple-choice') {
    const c = Array.isArray(sq.correctAnswer) ? sq.correctAnswer : [];
    const u = Array.isArray(a) ? a : [];
    return c.length === u.length && c.every((v) => u.includes(v));
  }
  return a === sq.correctAnswer;
};

export const CaseStudyQuestion = ({ subQuestions, userAnswer, onChange, disabled }: Props) => {
  const answer = userAnswer ?? {};
  const set = (id: string, value: string | string[]) => onChange({ ...answer, [id]: value });

  return (
    <Box sx={{ maxWidth: '100%', overflow: 'hidden' }}>
      {subQuestions.map((sq, i) => {
        const a = answer[sq.id];
        const options = Array.isArray(sq.options) ? sq.options : [];
        const isMulti = sq.type === 'multiple-choice';
        const correct = disabled && isSubCorrect(sq, a);

        return (
          <Paper key={sq.id} variant="outlined" sx={{ p: 2, mb: 2, overflow: 'hidden', maxWidth: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Typography variant="subtitle2" color="text.secondary">
                Part {i + 1}
              </Typography>
              {disabled &&
                (correct ? (
                  <CheckCircle color="success" fontSize="small" />
                ) : (
                  <Cancel color="error" fontSize="small" />
                ))}
            </Box>
            <Box className="markdown-body" sx={{ mb: 1.5, typography: 'body1', ...markdownBodySx }}>
              <Markdown>{sq.content}</Markdown>
            </Box>

            {isMulti ? (
              <FormControl component="fieldset" disabled={disabled}>
                <FormGroup>
                  {options.map((opt, oi) => {
                    const arr = Array.isArray(a) ? a : [];
                    return (
                      <FormControlLabel
                        key={oi}
                        control={
                          <Checkbox
                            checked={arr.includes(opt)}
                            onChange={() =>
                              set(
                                sq.id,
                                arr.includes(opt) ? arr.filter((o) => o !== opt) : [...arr, opt],
                              )
                            }
                          />
                        }
                        label={opt}
                        sx={choiceLabelSx}
                      />
                    );
                  })}
                </FormGroup>
              </FormControl>
            ) : (
              <FormControl component="fieldset" disabled={disabled}>
                <RadioGroup value={(a as string) ?? ''} onChange={(e) => set(sq.id, e.target.value)}>
                  {(sq.type === 'true-false' ? ['true', 'false'] : options).map((opt, oi) => (
                    <FormControlLabel key={oi} value={opt} control={<Radio />} label={opt} sx={choiceLabelSx} />
                  ))}
                </RadioGroup>
              </FormControl>
            )}

            {disabled && !correct && (
              <Typography variant="caption" color="success.main" sx={{ mt: 1, display: 'block' }}>
                Correct:{' '}
                {Array.isArray(sq.correctAnswer)
                  ? sq.correctAnswer.join(', ')
                  : String(sq.correctAnswer)}
              </Typography>
            )}
          </Paper>
        );
      })}
    </Box>
  );
};
