import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  CircularProgress,
  Stack,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  Divider,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Chip,
  TextField,
  Snackbar,
  Alert,
  Backdrop,
  type AlertColor,
} from '@mui/material';
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Close,
  BookmarkBorder,
  Bookmark,
  CheckCircleOutlined,
  Speed,
  Star,
  Quiz as QuizIcon,
  HourglassEmpty,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Question } from '../types';
import { useParams, useNavigate } from 'react-router';
import { useBookmarks } from '../hooks/useBookmarks';
import { ResultsReview } from '../components/results/ResultsReview';
import { calculateScore } from '../lib/scoring';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { useAuth } from '../firebase/auth';
import { ExamTimer } from '../components/exam/ExamTimer';
import Confetti from 'react-confetti';
import { useAppStore } from '../store/useStore';

type ExamPhase = 'setup' | 'running' | 'review' | 'results';
type NumQuestionsSelection = number | 'all';

const DURATION_PRESETS = [30, 45, 60, 90, 120, 150, 180];
const QUESTION_PRESETS = [10, 20, 50];
const MIN_DURATION = 1;
const MAX_DURATION = 300;
const WARNING_THRESHOLDS_MIN = [10, 5, 1];

const storageKey = (certId: string) => `exam-start-${certId}`;

const computeRecommendedMinutes = (numQuestions: number): number => {
  if (numQuestions <= 0) return 30;
  const raw = Math.ceil((numQuestions * 1.5) / 15) * 15;
  return Math.min(MAX_DURATION, Math.max(15, raw));
};

const sampleN = <T,>(arr: T[], n: number): T[] => {
  if (n >= arr.length) return [...arr];
  const result = [...arr];
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (result.length - i));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.slice(0, n);
};

interface PersistedExam {
  startEpochMs: number;
  totalDurationMs: number;
  questionIds: string[];
}

export const ExamSession = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  // ----- Setup state -----
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [numQuestionsSelection, setNumQuestionsSelection] = useState<NumQuestionsSelection>('all');

  // ----- Running state -----
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [startEpochMs, setStartEpochMs] = useState<number | null>(null);
  const [totalDurationMs, setTotalDurationMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState<boolean>(false);

  // ----- UI state -----
  const { isBookmarked, toggleBookmark } = useBookmarks(id || '');
  const successConfetti = useAppStore((s) => s.notifications.successConfetti);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [score, setScore] = useState<number>(0);

  // ----- Per-question timing (ref is source of truth, state mirrors for re-render) -----
  const [timePerQuestion, setTimePerQuestion] = useState<Record<string, number>>({});
  const timePerQuestionRef = useRef<Record<string, number>>({});

  // ----- Internal refs -----
  const lastTickRef = useRef<number>(Date.now());
  const currentIndexRef = useRef<number>(0);
  const prevIndexRef = useRef<number>(0);
  const examQuestionsRef = useRef<Question[]>([]);
  const firedWarningsRef = useRef<Set<number>>(new Set());
  const restoreCheckedRef = useRef<boolean>(false);

  // ----- Snackbar -----
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: AlertColor }>({
    open: false,
    message: '',
    severity: 'warning',
  });

  // Keep refs in sync with state
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    examQuestionsRef.current = examQuestions;
  }, [examQuestions]);

  // ----- Data -----
  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', id],
    queryFn: async () => {
      if (!id) return [] as Question[];
      const q = query(collection(db, 'questions'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Question));
    },
  });

  const totalQuestions = questions?.length ?? 0;

  // ----- Derived setup values -----
  const recommendedMinutes = useMemo(
    () => computeRecommendedMinutes(totalQuestions),
    [totalQuestions]
  );
  const plannedQuestionCount = useMemo(() => {
    if (numQuestionsSelection === 'all') return totalQuestions;
    return Math.min(totalQuestions, numQuestionsSelection);
  }, [numQuestionsSelection, totalQuestions]);
  const secondsPerQuestion = useMemo(() => {
    if (plannedQuestionCount <= 0) return 0;
    return Math.round((durationMinutes * 60) / plannedQuestionCount);
  }, [durationMinutes, plannedQuestionCount]);
  const availableQuestionPresets = useMemo(
    () => QUESTION_PRESETS.filter(n => n < totalQuestions),
    [totalQuestions]
  );

  // ----- Helpers -----
  const addTime = useCallback((qid: string, ms: number) => {
    const next = {
      ...timePerQuestionRef.current,
      [qid]: (timePerQuestionRef.current[qid] || 0) + ms,
    };
    timePerQuestionRef.current = next;
    setTimePerQuestion(next);
  }, []);

  const commitCurrentQuestionTime = useCallback(() => {
    const q = examQuestionsRef.current[currentIndexRef.current];
    if (!q) return;
    const delta = Date.now() - lastTickRef.current;
    if (delta > 0) addTime(q.id, delta);
    lastTickRef.current = Date.now();
  }, [addTime]);

  const resetExamState = useCallback(() => {
    setExamQuestions([]);
    setStartEpochMs(null);
    setTotalDurationMs(0);
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setScore(0);
    setSubmitting(false);
    setTimePerQuestion({});
    timePerQuestionRef.current = {};
    firedWarningsRef.current = new Set();
    prevIndexRef.current = 0;
    lastTickRef.current = Date.now();
  }, []);

  const finishExam = useCallback(
    async (auto: boolean) => {
      commitCurrentQuestionTime();
      const finalScore = calculateScore(examQuestionsRef.current, answers);
      setScore(finalScore);
      if (id) sessionStorage.removeItem(storageKey(id));

      // Show results immediately — never block the UI on Firestore
      setSubmitting(false);
      setPhase('results');

      // #region agent log
      fetch('http://127.0.0.1:7607/ingest/b8b26be2-d9d7-4604-b345-6331bfb0ea03',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'d56a97'},body:JSON.stringify({sessionId:'d56a97',hypothesisId:'E',location:'ExamSession.tsx:209',message:'finishExam entered, results shown',data:{auto,hasUser:!!user,questionCount:examQuestionsRef.current.length,finalScore},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      if (user && id) {
        try {
          const startIso = startEpochMs
            ? new Date(startEpochMs).toISOString()
            : new Date().toISOString();
          // #region agent log
          fetch('http://127.0.0.1:7607/ingest/b8b26be2-d9d7-4604-b345-6331bfb0ea03',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'d56a97'},body:JSON.stringify({sessionId:'d56a97',hypothesisId:'E',location:'ExamSession.tsx:214',message:'BEFORE addDoc attempts',data:{certId:id},timestamp:Date.now()})}).catch(()=>{});
          const savePromise = addDoc(collection(db, 'attempts'), {
            userId: user.uid,
            certificationId: id,
            mode: 'exam',
            startTime: startIso,
            endTime: new Date().toISOString(),
            score: finalScore,
            status: 'completed',
            answers,
            timePerQuestion: timePerQuestionRef.current,
            durationMinutes,
            autoSubmitted: auto,
          });
          const timeoutPromise = new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error('Firestore save timed out after 15s')), 15000),
          );
          await Promise.race([savePromise, timeoutPromise]);
          fetch('http://127.0.0.1:7607/ingest/b8b26be2-d9d7-4604-b345-6331bfb0ea03',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'d56a97'},body:JSON.stringify({sessionId:'d56a97',hypothesisId:'E',location:'ExamSession.tsx:226',message:'AFTER addDoc attempts OK',data:{},timestamp:Date.now()})}).catch(()=>{});
          // #endregion
        } catch (err: any) {
          // #region agent log
          fetch('http://127.0.0.1:7607/ingest/b8b26be2-d9d7-4604-b345-6331bfb0ea03',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'d56a97'},body:JSON.stringify({sessionId:'d56a97',hypothesisId:'E',location:'ExamSession.tsx:228',message:'addDoc attempts failed',data:{message:err?.message},timestamp:Date.now()})}).catch(()=>{});
          // #endregion
          console.error('Failed to save attempt', err);
          setSnackbar({
            open: true,
            message: 'Results shown, but saving your attempt failed. Check your connection.',
            severity: 'warning',
          });
        }
      }
    },
    [answers, commitCurrentQuestionTime, durationMinutes, id, startEpochMs, user]
  );

  const handleTimeUp = useCallback(() => {
    setSubmitting(true);
    commitCurrentQuestionTime();
    window.setTimeout(() => {
      void finishExam(true);
    }, 1200);
  }, [commitCurrentQuestionTime, finishExam]);

  // ----- Effects -----

  // Restore in-progress exam from sessionStorage (once questions load).
  useEffect(() => {
    if (restoreCheckedRef.current) return;
    if (!id || !questions) return;
    restoreCheckedRef.current = true;
    const raw = sessionStorage.getItem(storageKey(id));
    if (!raw) return;
    let parsed: PersistedExam | null = null;
    try {
      parsed = JSON.parse(raw) as PersistedExam;
    } catch {
      sessionStorage.removeItem(storageKey(id));
      return;
    }
    if (
      !parsed ||
      typeof parsed.startEpochMs !== 'number' ||
      typeof parsed.totalDurationMs !== 'number' ||
      !Array.isArray(parsed.questionIds)
    ) {
      sessionStorage.removeItem(storageKey(id));
      return;
    }
    const remaining = parsed.totalDurationMs - (Date.now() - parsed.startEpochMs);
    if (remaining <= 0) {
      sessionStorage.removeItem(storageKey(id));
      return;
    }
    const byId = new Map(questions.map(q => [q.id, q]));
    const restored = parsed.questionIds
      .map(qid => byId.get(qid))
      .filter((q): q is Question => Boolean(q));
    if (restored.length === 0) {
      sessionStorage.removeItem(storageKey(id));
      return;
    }
    timePerQuestionRef.current = {};
    setTimePerQuestion({});
    firedWarningsRef.current = new Set();
    setExamQuestions(restored);
    setStartEpochMs(parsed.startEpochMs);
    setTotalDurationMs(parsed.totalDurationMs);
    setDurationMinutes(Math.round(parsed.totalDurationMs / 60000));
    setNumQuestionsSelection(restored.length === totalQuestions ? 'all' : restored.length);
    setCurrentIndex(0);
    setNowMs(Date.now());
    lastTickRef.current = Date.now();
    setPhase('running');
  }, [id, questions, totalQuestions]);

  // Clear persisted exam when not actively running.
  useEffect(() => {
    if (!id) return;
    if (phase === 'setup' || phase === 'results') {
      sessionStorage.removeItem(storageKey(id));
    }
  }, [phase, id]);

  // Clear on unmount too.
  useEffect(() => {
    return () => {
      if (id) sessionStorage.removeItem(storageKey(id));
    };
  }, [id]);

  // Commit elapsed time on the previous question whenever navigation occurs.
  useEffect(() => {
    if (phase !== 'running') {
      prevIndexRef.current = currentIndex;
      return;
    }
    const prevIdx = prevIndexRef.current;
    if (prevIdx === currentIndex) return;
    const prevQ = examQuestionsRef.current[prevIdx];
    const nowT = Date.now();
    if (prevQ) {
      const delta = nowT - lastTickRef.current;
      if (delta > 0) addTime(prevQ.id, delta);
    }
    lastTickRef.current = nowT;
    prevIndexRef.current = currentIndex;
  }, [currentIndex, phase, addTime]);

  // Main 1Hz ticker — uses Date.now() deltas so backgrounded tabs catch up accurately.
  useEffect(() => {
    if (phase !== 'running' || startEpochMs === null || submitting) return;
    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const tickNow = Date.now();
      const delta = tickNow - lastTickRef.current;
      lastTickRef.current = tickNow;
      setNowMs(tickNow);

      const q = examQuestionsRef.current[currentIndexRef.current];
      if (q && delta > 0) addTime(q.id, delta);

      const remaining = totalDurationMs - (tickNow - startEpochMs);
      const remainingMin = remaining / 60000;

      for (const threshold of WARNING_THRESHOLDS_MIN) {
        if (
          remainingMin > 0 &&
          remainingMin <= threshold &&
          !firedWarningsRef.current.has(threshold)
        ) {
          firedWarningsRef.current.add(threshold);
          setSnackbar({
            open: true,
            message: `${threshold} minute${threshold === 1 ? '' : 's'} remaining`,
            severity: threshold === 1 ? 'error' : 'warning',
          });
        }
      }

      if (remaining <= 0) {
        window.clearInterval(interval);
        handleTimeUp();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, startEpochMs, totalDurationMs, submitting, addTime, handleTimeUp]);

  // ----- Handlers -----
  const handleSelectPreset = (minutes: number) => setDurationMinutes(minutes);

  const handleCustomDurationChange = (raw: string) => {
    if (raw === '') {
      setDurationMinutes(MIN_DURATION);
      return;
    }
    const n = Number(raw);
    if (Number.isNaN(n)) return;
    const clamped = Math.max(MIN_DURATION, Math.min(MAX_DURATION, Math.floor(n)));
    setDurationMinutes(clamped);
  };

  const startExam = () => {
    if (!questions || questions.length === 0) return;
    const desiredCount =
      numQuestionsSelection === 'all'
        ? totalQuestions
        : Math.min(totalQuestions, numQuestionsSelection);
    if (desiredCount <= 0) return;
    const sampled = sampleN(questions, desiredCount);
    const start = Date.now();
    const totalMs = durationMinutes * 60 * 1000;

    resetExamState();
    setExamQuestions(sampled);
    setStartEpochMs(start);
    setTotalDurationMs(totalMs);
    setNowMs(start);
    lastTickRef.current = start;

    if (id) {
      const payload: PersistedExam = {
        startEpochMs: start,
        totalDurationMs: totalMs,
        questionIds: sampled.map(q => q.id),
      };
      sessionStorage.setItem(storageKey(id), JSON.stringify(payload));
    }

    setPhase('running');
  };

  const handleManualSubmit = () => {
    setSubmitting(true);
    void finishExam(false);
  };

  const handleReturnToSetup = () => {
    if (id) sessionStorage.removeItem(storageKey(id));
    resetExamState();
    setPhase('setup');
  };

  // Silence unused warning — `timePerQuestion` state exists so the UI can react when needed.
  void timePerQuestion;

  // ----- Render gates -----
  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          p: 4,
          height: '100vh',
          alignItems: 'center',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }
  if (!questions || questions.length === 0) {
    return (
      <Typography color="error" sx={{ p: 4 }}>
        No questions found for this certification.
      </Typography>
    );
  }

  // ----- Setup phase -----
  if (phase === 'setup') {
    return (
      <Box sx={{ p: 4, maxWidth: 720, mx: 'auto', mt: 6 }}>
        <Paper sx={{ p: 4 }} elevation={2}>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Exam Setup
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Configure your simulated exam. Once you start, the timer runs continuously and cannot
            be paused.
          </Typography>

          {/* Summary card */}
          <Paper variant="outlined" sx={{ p: 2.5, mb: 3, bgcolor: 'background.default' }}>
            <Stack
              direction="row"
              spacing={3}
              sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 2, mb: 2 }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <QuizIcon color="primary" />
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Total available
                  </Typography>
                  <Typography variant="h6" fontWeight={700}>
                    {totalQuestions} question{totalQuestions === 1 ? '' : 's'}
                  </Typography>
                </Box>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <HourglassEmpty color="primary" />
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Mode
                  </Typography>
                  <Typography variant="h6" fontWeight={700}>
                    Exam simulation
                  </Typography>
                </Box>
              </Stack>
            </Stack>
            <Divider sx={{ my: 1.5 }} />
            <Stack spacing={0.75}>
              {[
                'Timer runs continuously — no pause once started',
                'Auto-submits when the clock reaches zero',
                'Warnings at 10, 5, and 1 minutes remaining',
                'Time spent on each question is tracked',
              ].map(text => (
                <Stack key={text} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <CheckCircleOutlined fontSize="small" color="success" />
                  <Typography variant="body2">{text}</Typography>
                </Stack>
              ))}
            </Stack>
          </Paper>

          {/* Number of questions picker */}
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Number of questions
          </Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 1 }}>
            {availableQuestionPresets.map(n => (
              <Chip
                key={n}
                label={`${n}`}
                onClick={() => setNumQuestionsSelection(n)}
                color={numQuestionsSelection === n ? 'primary' : 'default'}
                variant={numQuestionsSelection === n ? 'filled' : 'outlined'}
                clickable
              />
            ))}
            <Chip
              label={`All (${totalQuestions})`}
              onClick={() => setNumQuestionsSelection('all')}
              color={numQuestionsSelection === 'all' ? 'primary' : 'default'}
              variant={numQuestionsSelection === 'all' ? 'filled' : 'outlined'}
              clickable
            />
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>
            {numQuestionsSelection === 'all' || plannedQuestionCount === totalQuestions
              ? `Using all ${totalQuestions} questions.`
              : `${plannedQuestionCount} questions will be randomly sampled at start.`}
          </Typography>

          {/* Duration picker */}
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Duration
          </Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 2 }}>
            {DURATION_PRESETS.map(min => {
              const isSelected = durationMinutes === min;
              const isRecommended = min === recommendedMinutes;
              return (
                <Chip
                  key={min}
                  icon={isRecommended ? <Star sx={{ fontSize: 16 }} /> : undefined}
                  label={isRecommended ? `${min} min · Recommended` : `${min} min`}
                  onClick={() => handleSelectPreset(min)}
                  color={isSelected ? 'primary' : isRecommended ? 'secondary' : 'default'}
                  variant={isSelected ? 'filled' : 'outlined'}
                  clickable
                  sx={{ fontWeight: isRecommended ? 600 : undefined }}
                />
              );
            })}
          </Stack>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1, mb: 1 }}
          >
            <TextField
              type="number"
              label="Custom (minutes)"
              value={durationMinutes}
              onChange={e => handleCustomDurationChange(e.target.value)}
              size="small"
              slotProps={{
                htmlInput: { min: MIN_DURATION, max: MAX_DURATION, step: 1 },
              }}
              sx={{ maxWidth: 200 }}
              helperText={`Between ${MIN_DURATION} and ${MAX_DURATION} minutes`}
            />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
              <Speed fontSize="small" />
              <Typography variant="body2">
                {plannedQuestionCount > 0
                  ? `≈ ${secondsPerQuestion} seconds per question`
                  : 'Pick a question count'}
              </Typography>
            </Stack>
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>
            Recommended for {plannedQuestionCount > 0 ? plannedQuestionCount : totalQuestions}{' '}
            question{plannedQuestionCount === 1 ? '' : 's'}:{' '}
            <Box component="span" sx={{ fontWeight: 700 }}>
              {computeRecommendedMinutes(plannedQuestionCount || totalQuestions)} min
            </Box>{' '}
            (≈1.5 min/question, rounded up to 15 min).
          </Typography>

          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              color="primary"
              size="large"
              onClick={startExam}
              fullWidth
              disabled={plannedQuestionCount === 0}
            >
              Start Exam
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate(`/catalog/${id}`)}
              fullWidth
            >
              Cancel
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  // ----- Results phase -----
  if (phase === 'results') {
    return (
      <Box sx={{ p: 4, maxWidth: 900, mx: 'auto', mt: 4, pb: 8 }}>
        {score >= 80 && successConfetti && <Confetti recycle={false} numberOfPieces={500} />}
        <ResultsReview
          questions={examQuestions}
          answers={answers}
          score={score}
          mode="exam"
          certificationId={id || ''}
          onReturnToStart={handleReturnToSetup}
          onGoToCatalog={() => navigate(`/catalog/${id}`)}
        />
      </Box>
    );
  }

  // ----- Running / review phase -----
  const question = examQuestions[currentIndex];
  if (!question) {
    return (
      <Typography color="error" sx={{ p: 4 }}>
        No exam questions are loaded.
      </Typography>
    );
  }
  const currentAnswer = answers[question.id];

  const answeredCount = Object.keys(answers).filter(k => {
    const v = answers[k];
    if (v === undefined || v === null) return false;
    if (Array.isArray(v)) return v.length > 0;
    return v !== '';
  }).length;

  const remainingMs =
    startEpochMs !== null ? Math.max(0, totalDurationMs - (nowMs - startEpochMs)) : 0;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1200,
        bgcolor: 'background.default',
      }}
    >
      <Paper
        elevation={1}
        sx={{
          p: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: 0,
        }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Typography variant="h6" fontWeight={700}>
            Exam Simulation
          </Typography>
        </Stack>
        <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
          <ExamTimer remainingMs={remainingMs} totalMs={totalDurationMs} />
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Question {currentIndex + 1} of {examQuestions.length}
            </Typography>
            <Button variant="outlined" onClick={() => setDrawerOpen(true)}>
              Question Navigator
            </Button>
          </Stack>
        </Stack>
      </Paper>
      <LinearProgress
        variant="determinate"
        value={((currentIndex + 1) / examQuestions.length) * 100}
        sx={{ height: 4 }}
      />

      <Box sx={{ display: 'flex', flexGrow: 1, overflow: 'hidden' }}>
        <Box
          sx={{
            flexGrow: 1,
            overflowY: 'auto',
            p: 4,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Box sx={{ maxWidth: 800, width: '100%' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
              <Box />
              <Stack direction="row" spacing={1}>
                <IconButton
                  onClick={() => toggleBookmark(question.id)}
                  color={isBookmarked(question.id) ? 'primary' : 'default'}
                >
                  {isBookmarked(question.id) ? <Bookmark /> : <BookmarkBorder />}
                </IconButton>
                <IconButton
                  onClick={() =>
                    setFlagged(prev => ({ ...prev, [question.id]: !prev[question.id] }))
                  }
                  color={flagged[question.id] ? 'error' : 'default'}
                >
                  <Flag />
                </IconButton>
              </Stack>
            </Stack>

            <QuestionRenderer
              question={question}
              userAnswer={currentAnswer}
              onChange={ans => setAnswers(prev => ({ ...prev, [question.id]: ans }))}
              disabled={phase !== 'running'}
            />
          </Box>
        </Box>

        <Drawer
          anchor="right"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          sx={{ zIndex: 1300, '& .MuiDrawer-paper': { width: 320, p: 2 } }}
        >
          <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}
          >
            <Typography variant="h6" fontWeight={700}>
              Navigator
            </Typography>
            <IconButton onClick={() => setDrawerOpen(false)}>
              <Close />
            </IconButton>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <List sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
            {examQuestions.map((q, idx) => {
              const hasAnswer =
                answers[q.id] !== undefined &&
                (Array.isArray(answers[q.id]) ? answers[q.id].length > 0 : answers[q.id] !== '');
              return (
                <ListItem key={q.id} disablePadding>
                  <ListItemButton
                    onClick={() => {
                      setCurrentIndex(idx);
                      setDrawerOpen(false);
                    }}
                    sx={{
                      justifyContent: 'center',
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: currentIndex === idx ? 'primary.main' : 'divider',
                      bgcolor:
                        currentIndex === idx
                          ? 'action.selected'
                          : hasAnswer
                            ? 'action.hover'
                            : 'transparent',
                      position: 'relative',
                    }}
                  >
                    <Typography>{idx + 1}</Typography>
                    {flagged[q.id] && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 2,
                          right: 2,
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: 'error.main',
                        }}
                      />
                    )}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Drawer>
      </Box>

      <Paper
        elevation={4}
        sx={{
          p: 2,
          display: 'flex',
          justifyContent: 'space-between',
          borderRadius: 0,
          zIndex: 2,
        }}
      >
        <Button
          variant="outlined"
          startIcon={<ChevronLeft />}
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(currentIndex - 1)}
        >
          Previous
        </Button>

        <Box />

        {currentIndex < examQuestions.length - 1 ? (
          <Button
            variant="contained"
            endIcon={<ChevronRight />}
            onClick={() => setCurrentIndex(currentIndex + 1)}
          >
            Next
          </Button>
        ) : (
          <Button variant="contained" color="error" onClick={() => setPhase('review')}>
            Finish Exam
          </Button>
        )}
      </Paper>

      <Dialog open={phase === 'review'} onClose={() => !submitting && setPhase('running')}>
        <DialogTitle>Submit Exam?</DialogTitle>
        <DialogContent>
          <Typography>
            You have answered {answeredCount} out of {examQuestions.length} questions.
          </Typography>
          {examQuestions.length - answeredCount > 0 && (
            <Typography color="error" sx={{ mt: 1 }}>
              You have {examQuestions.length - answeredCount} unanswered questions.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPhase('running')} disabled={submitting}>
            Return to Exam
          </Button>
          <Button
            onClick={handleManualSubmit}
            variant="contained"
            color="error"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {submitting ? 'Submitting…' : 'Submit Final Answers'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ zIndex: 2000 }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Backdrop
        open={submitting}
        sx={(theme) => ({
          zIndex: theme.zIndex.modal + 2,
          color: '#fff',
          flexDirection: 'column',
          gap: 2,
        })}
      >
        <CircularProgress color="inherit" />
        <Typography variant="h6" fontWeight={700}>
          Submitting your exam
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.85 }}>
          Scoring your responses…
        </Typography>
      </Backdrop>
    </Box>
  );
};
