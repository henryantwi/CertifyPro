import { Box, Typography, Paper, Button, Chip, Divider, IconButton, Stack } from '@mui/material';
import { CheckCircle, Cancel, HelpOutlined, Bookmark, BookmarkBorder } from '@mui/icons-material';
import { Question } from '../../types';
import { QuestionRenderer } from '../questions/QuestionRenderer';
import { useBookmarks } from '../../hooks/useBookmarks';

interface Props {
  questions: Question[];
  answers: Record<string, any>;
  score: number;
  mode: 'practice' | 'exam';
  certificationId: string;
  onReturnToStart: () => void;
  onGoToCatalog: () => void;
}

function isAnswerCorrect(q: Question, userAnswer: any): boolean {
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
  return false;
}

function isAnswered(q: Question, userAnswer: any): boolean {
  if (userAnswer === undefined || userAnswer === null) return false;
  if (Array.isArray(userAnswer)) return userAnswer.length > 0;
  return userAnswer !== '';
}

export const ResultsReview = ({
  questions,
  answers,
  score,
  mode,
  certificationId,
  onReturnToStart,
  onGoToCatalog,
}: Props) => {
  const { isBookmarked, toggleBookmark } = useBookmarks(certificationId);

  const passed = score >= 70;
  const correct = questions.filter(q => isAnswerCorrect(q, answers[q.id])).length;
  const answered = questions.filter(q => isAnswered(q, answers[q.id])).length;
  const incorrect = answered - correct;
  const unanswered = questions.length - answered;

  return (
    <Box>
      {/* Summary Card */}
      <Paper sx={{ p: 4, mb: 4, textAlign: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          {mode === 'exam' ? 'Exam Completed' : 'Practice Completed'}
        </Typography>

        <Typography
          variant="h2"
          sx={{
            fontWeight: 800,
            color: passed ? 'success.main' : 'error.main',
            my: 2,
          }}
        >
          {score}%
        </Typography>

        <Chip
          label={passed ? 'PASSED' : 'NOT PASSED'}
          color={passed ? 'success' : 'error'}
          sx={{ fontWeight: 'bold', fontSize: '1rem', px: 2, py: 0.5, mb: 3 }}
        />

        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {passed
            ? 'Congratulations! You met the passing threshold.'
            : "Keep practising. You're getting closer!"}
        </Typography>

        {/* Stats row */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 2,
            maxWidth: 640,
            mx: 'auto',
            mb: 3,
          }}
        >
          {[
            { label: 'Total', value: questions.length, color: 'text.primary' },
            { label: 'Correct', value: correct, color: 'success.main' },
            { label: 'Incorrect', value: incorrect, color: 'error.main' },
            { label: 'Skipped', value: unanswered, color: 'warning.main' },
          ].map(stat => (
            <Paper
              key={stat.label}
              variant="outlined"
              sx={{ p: 2, textAlign: 'center' }}
            >
              <Typography variant="h5" sx={{ fontWeight: 'bold', color: stat.color }}>
                {stat.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {stat.label}
              </Typography>
            </Paper>
          ))}
        </Box>

        <Stack direction="row" spacing={2} sx={{ justifyContent: 'center' }}>
          <Button variant="outlined" onClick={onReturnToStart}>
            {mode === 'exam' ? 'New Exam' : 'New Practice'}
          </Button>
          <Button variant="contained" onClick={onGoToCatalog}>
            Back to Catalog
          </Button>
        </Stack>
      </Paper>

      {/* Per-question breakdown */}
      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3 }}>
        Detailed Review
      </Typography>

      {questions.map((q, index) => {
        const userAnswer = answers[q.id];
        const answered_ = isAnswered(q, userAnswer);
        const correct_ = answered_ && isAnswerCorrect(q, userAnswer);
        const skipped = !answered_;

        return (
          <Paper key={q.id} sx={{ p: 3, mb: 3 }} variant="outlined">
            {/* Question header */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {skipped ? (
                  <HelpOutlined sx={{ color: 'warning.main' }} />
                ) : correct_ ? (
                  <CheckCircle sx={{ color: 'success.main' }} />
                ) : (
                  <Cancel sx={{ color: 'error.main' }} />
                )}
                <Typography variant="subtitle2" color="text.secondary">
                  Question {index + 1} of {questions.length}
                </Typography>
                <Chip
                  label={skipped ? 'Skipped' : correct_ ? 'Correct' : 'Incorrect'}
                  size="small"
                  color={skipped ? 'warning' : correct_ ? 'success' : 'error'}
                  variant="outlined"
                />
              </Box>
              <IconButton
                size="small"
                onClick={() => toggleBookmark(q.id)}
                color={isBookmarked(q.id) ? 'primary' : 'default'}
              >
                {isBookmarked(q.id) ? <Bookmark /> : <BookmarkBorder />}
              </IconButton>
            </Box>

            <QuestionRenderer
              question={q}
              userAnswer={userAnswer}
              onChange={() => {}}
              disabled
            />

            <Divider sx={{ my: 2 }} />

            {/* Explanation box */}
            <Box
              sx={{
                p: 2,
                borderRadius: 1,
                bgcolor: skipped
                  ? 'warning.50'
                  : correct_
                  ? 'success.50'
                  : 'error.50',
                border: '1px solid',
                borderColor: skipped
                  ? 'warning.main'
                  : correct_
                  ? 'success.main'
                  : 'error.main',
              }}
            >
              {!correct_ && !skipped && (
                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                  Correct answer:{' '}
                  {Array.isArray(q.correctAnswer)
                    ? q.correctAnswer.join(', ')
                    : String(q.correctAnswer)}
                </Typography>
              )}
              {skipped && (
                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                  Correct answer:{' '}
                  {Array.isArray(q.correctAnswer)
                    ? q.correctAnswer.join(', ')
                    : String(q.correctAnswer)}
                </Typography>
              )}
              <Typography variant="body2">{q.explanation}</Typography>
            </Box>
          </Paper>
        );
      })}
    </Box>
  );
};
