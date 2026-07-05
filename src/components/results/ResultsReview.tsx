import { useMemo, useState } from 'react';
import { Box, Typography, Paper, Button, Chip, Divider, IconButton, Stack, ToggleButton, ToggleButtonGroup, LinearProgress } from '@mui/material';
import { CheckCircle, Cancel, HelpOutlined, Bookmark, BookmarkBorder } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Question, Section } from '../../types';
import { QuestionRenderer } from '../questions/QuestionRenderer';
import { useBookmarks } from '../../hooks/useBookmarks';
import { isAnswerCorrect, isAnswered } from '../../lib/scoring';

interface Props {
  questions: Question[];
  answers: Record<string, any>;
  score: number;
  mode: 'practice' | 'exam';
  certificationId: string;
  onReturnToStart: () => void;
  onGoToCatalog: () => void;
  /** When provided and there are missed questions, shows a "Practice mistakes" button. */
  onRetryIncorrect?: () => void;
}


export const ResultsReview = ({
  questions,
  answers,
  score,
  mode,
  certificationId,
  onReturnToStart,
  onGoToCatalog,
  onRetryIncorrect,
}: Props) => {
  const { isBookmarked, toggleBookmark } = useBookmarks(certificationId);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect'>('all');

  const passed = score >= 70;
  const correct = questions.filter(q => isAnswerCorrect(q, answers[q.id])).length;
  const answered = questions.filter(q => isAnswered(q, answers[q.id])).length;
  const incorrect = answered - correct;
  const unanswered = questions.length - answered;

  // Domain titles for the per-domain breakdown (cached by CertificationDetails).
  const { data: sections } = useQuery({
    queryKey: ['sections', certificationId],
    enabled: !!certificationId && certificationId !== 'demo',
    queryFn: async () => {
      const q = query(collection(db, 'sections'), where('certificationId', '==', certificationId));
      const snap = await getDocs(q);
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Section));
      docs.sort((a, b) => a.order - b.order);
      return docs;
    },
  });

  // Per-domain score — mirrors real cert exam score reports.
  const domainStats = useMemo(() => {
    const bySection = new Map<string, { total: number; correct: number }>();
    questions.forEach(q => {
      if (!q.sectionId) return;
      const s = bySection.get(q.sectionId) ?? { total: 0, correct: 0 };
      s.total += 1;
      if (isAnswerCorrect(q, answers[q.id])) s.correct += 1;
      bySection.set(q.sectionId, s);
    });
    return [...bySection.entries()]
      .map(([sectionId, s]) => ({
        sectionId,
        title: sections?.find(sec => sec.id === sectionId)?.title ?? null,
        ...s,
        pct: Math.round((s.correct / s.total) * 100),
      }))
      .filter(d => d.title !== null);
  }, [questions, answers, sections]);

  const reviewQuestions =
    reviewFilter === 'incorrect'
      ? questions.filter(q => !isAnswerCorrect(q, answers[q.id]))
      : questions;

  return (
    <Box sx={{ maxWidth: '100%', overflowX: 'hidden' }}>
      {/* Summary Card */}
      <Paper sx={{ p: { xs: 2.5, sm: 4 }, mb: 4, textAlign: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
          {mode === 'exam' ? 'Exam Completed' : 'Practice Completed'}
        </Typography>

        <Typography
          variant="h2"
          sx={{
            fontWeight: 800,
            color: passed ? 'success.main' : 'error.main',
            my: 2,
            fontSize: { xs: '2.5rem', sm: '3.75rem' },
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
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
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

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'center', alignItems: 'stretch' }}
        >
          {onRetryIncorrect && questions.length - correct > 0 && (
            <Button variant="contained" color="warning" onClick={onRetryIncorrect} fullWidth={false} sx={{ width: { xs: '100%', sm: 'auto' } }}>
              Practice mistakes ({questions.length - correct})
            </Button>
          )}
          <Button variant="outlined" onClick={onReturnToStart} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            {mode === 'exam' ? 'New Exam' : 'New Practice'}
          </Button>
          <Button variant="contained" onClick={onGoToCatalog} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            Back to Catalog
          </Button>
        </Stack>
      </Paper>

      {/* Per-domain score breakdown */}
      {domainStats.length > 0 && (
        <Paper sx={{ p: 3, mb: 4 }} variant="outlined">
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
            Score by Domain
          </Typography>
          <Stack spacing={2}>
            {domainStats.map(d => (
              <Box key={d.sectionId}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2">{d.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {d.correct}/{d.total} · {d.pct}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={d.pct}
                  color={d.pct >= 70 ? 'success' : d.pct >= 40 ? 'warning' : 'error'}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
            ))}
          </Stack>
        </Paper>
      )}

      {/* Per-question breakdown */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between', mb: 3, gap: 1 }}
      >
        <Typography variant="h5" sx={{ fontWeight: 'bold', fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
          Detailed Review
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={reviewFilter}
          sx={{ alignSelf: { xs: 'stretch', sm: 'auto' } }}
          onChange={(_, v) => v && setReviewFilter(v)}
        >
          <ToggleButton value="all">All ({questions.length})</ToggleButton>
          <ToggleButton value="incorrect">
            Needs review ({questions.length - correct})
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {reviewQuestions.length === 0 && (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', mb: 3 }}>
          <Typography color="text.secondary">
            Nothing to review — every question was answered correctly. 🎉
          </Typography>
        </Paper>
      )}

      {reviewQuestions.map((q) => {
        const userAnswer = answers[q.id];
        const answered_ = isAnswered(q, userAnswer);
        const correct_ = answered_ && isAnswerCorrect(q, userAnswer);
        const skipped = !answered_;
        // These renderers display their own correct answer in review mode, so
        // skip the generic one-line summary below.
        const rendererShowsAnswer = ['fill-blank', 'matching', 'hotspot', 'case-study'].includes(
          q.type,
        );
        const showCorrectLine = !rendererShowsAnswer;

        return (
          <Paper key={q.id} sx={{ p: { xs: 2, sm: 3 }, mb: 3, overflow: 'hidden', maxWidth: '100%' }} variant="outlined">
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
                  Question {questions.indexOf(q) + 1} of {questions.length}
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
                bgcolor: (t) => {
                  const isDark = t.palette.mode === 'dark';
                  if (skipped) return isDark ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.12)';
                  if (correct_) return isDark ? 'rgba(34,197,94,0.15)' : 'rgba(34,197,94,0.12)';
                  return isDark ? 'rgba(239,68,68,0.15)' : 'rgba(239,68,68,0.12)';
                },
                border: '1px solid',
                borderColor: skipped
                  ? 'warning.main'
                  : correct_
                    ? 'success.main'
                    : 'error.main',
              }}
            >
              {showCorrectLine && (!correct_ || skipped) && (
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
