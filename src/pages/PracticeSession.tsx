import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Box, Typography, Button, Paper, CircularProgress, Stack, Drawer, List, ListItem, ListItemButton, Divider, IconButton, Alert, AlertTitle, LinearProgress, Chip } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { collection, query, where, getDocs, getDoc, doc, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Question, Test } from '../types';
import { sampleN } from '../lib/random';
import { useParams, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, BookmarkBorder, Bookmark, Flag, Close, ArrowBack } from '@mui/icons-material';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { useAuth } from '../firebase/auth';
import Markdown from 'react-markdown';
import Confetti from 'react-confetti';
import { useBookmarks } from '../hooks/useBookmarks';
import { ResultsReview } from '../components/results/ResultsReview';
import { calculateScore, isAnswerCorrect, isAnswered } from '../lib/scoring';
import { useAppStore } from '../store/useStore';
import { markdownBodySx } from '../components/questions/markdownStyles';
import {
  clearSessionProgress,
  orderQuestionsByIds,
  practiceProgressKey,
  readSessionJson,
  writeSessionJson,
  type PracticeProgress,
} from '../lib/sessionProgress';

export const PracticeSession = () => {
  const { id, testId } = useParams<{ id: string; testId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const startTimeRef = useRef<string>(new Date().toISOString());

  const { isBookmarked, toggleBookmark } = useBookmarks(id || '');
  const successConfetti = useAppStore((s) => s.notifications.successConfetti);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  /** When set, the session runs only these question ids (retaking mistakes). */
  const [retakeIds, setRetakeIds] = useState<string[] | null>(null);
  const [questionOrder, setQuestionOrder] = useState<string[]>([]);
  const [sessionReady, setSessionReady] = useState(false);

  const progressKey = id ? practiceProgressKey(testId ?? id) : '';

  const persistProgress = useCallback(() => {
    if (!progressKey || !sessionReady || showResults || questionOrder.length === 0) return;
    const payload: PracticeProgress = {
      questionIds: questionOrder,
      retakeIds,
      currentIndex,
      answers,
      revealed,
      flagged,
      startTime: startTimeRef.current,
    };
    writeSessionJson(progressKey, payload);
  }, [
    progressKey,
    sessionReady,
    showResults,
    questionOrder,
    retakeIds,
    currentIndex,
    answers,
    revealed,
    flagged,
  ]);

  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', testId ?? id],
    queryFn: async () => {
      if (!id) return [];
      if (id === 'demo') {
        return [
          {
            id: 'q1',
            type: 'single-choice',
            content: 'A company needs to store its data in Amazon S3. The data is rarely accessed but must be retrieved immediately when needed. Which storage class is the most cost-effective?',
            options: ['S3 Standard', 'S3 Intelligent-Tiering', 'S3 Standard-IA', 'S3 Glacier Flexible Retrieval'],
            correctAnswer: 'S3 Standard-IA',
            explanation: 'S3 Standard-IA (Infrequent Access) is designed for data that is accessed less frequently, but requires rapid access when needed. It offers lower storage pricing than S3 Standard.',
            certificationId: 'demo'
          },
          {
            id: 'q2',
            type: 'multiple-choice',
            content: 'Which of the following are fully managed database services provided by AWS? (Select TWO)',
            options: ['Amazon RDS', 'Amazon EC2', 'Amazon DynamoDB', 'Amazon EMR', 'AWS Lambda'],
            correctAnswer: ['Amazon RDS', 'Amazon DynamoDB'],
            explanation: 'Amazon RDS is a managed relational database service. Amazon DynamoDB is a managed NoSQL database service. EC2 is compute, EMR is for big data processing, and Lambda is serverless compute.',
            certificationId: 'demo'
          },
          {
            id: 'q3',
            type: 'single-choice',
            content: 'What is the most secure way to grant an EC2 instance access to an S3 bucket?',
            options: ['Store IAM user credentials on the EC2 instance', 'Use an IAM role attached to the EC2 instance', 'Make the S3 bucket public', 'Store credentials in an EBS volume'],
            correctAnswer: 'Use an IAM role attached to the EC2 instance',
            explanation: 'IAM roles are the recommended way to grant permissions to EC2 instances. They provide temporary security credentials and eliminate the need to manage long-term credentials on instances.',
            certificationId: 'demo'
          },
          {
            id: 'q4',
            type: 'drag-drop',
            content: 'Arrange the following steps in the correct order for setting up a highly available web application on AWS.',
            options: [
              'Launch EC2 instances in multiple Availability Zones',
              'Create an Application Load Balancer',
              'Configure Auto Scaling group with health checks',
              'Register EC2 instances as targets in the Load Balancer',
              'Set up Route 53 health checks and DNS failover',
            ],
            correctAnswer: [
              'Launch EC2 instances in multiple Availability Zones',
              'Create an Application Load Balancer',
              'Register EC2 instances as targets in the Load Balancer',
              'Configure Auto Scaling group with health checks',
              'Set up Route 53 health checks and DNS failover',
            ],
            explanation: 'The correct sequence is: (1) launch instances across AZs for redundancy, (2) create the ALB to distribute traffic, (3) register instances as targets, (4) add Auto Scaling for elasticity and health checks, and (5) configure Route 53 for DNS-level failover.',
            certificationId: 'demo'
          }
        ] as Question[];
      }
      
      // testId is namespaced (`${certId}__${testId}`), globally unique — no
      // certificationId clause needed (avoids a composite index).
      const q = testId
        ? query(collection(db, 'questions'), where('testId', '==', testId))
        : query(collection(db, 'questions'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Question));
      // Shuffle so each practice run sees a different order.
      return sampleN(docs, docs.length);
    }
  });

  const { data: test } = useQuery({
    queryKey: ['test', testId],
    enabled: !!testId,
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'tests', testId!));
      return snap.exists() ? ({ id: snap.id, ...snap.data() } as Test) : null;
    },
  });

  // Restore or start a new practice session once questions load.
  useEffect(() => {
    if (!id || !questions || questions.length === 0 || sessionReady) return;

    const saved = readSessionJson<PracticeProgress>(progressKey);
    if (saved?.questionIds?.length) {
      const restored = orderQuestionsByIds(questions, saved.questionIds);
      if (restored.length > 0) {
        setQuestionOrder(saved.questionIds);
        setRetakeIds(saved.retakeIds ?? null);
        setCurrentIndex(
          Math.min(Math.max(0, saved.currentIndex ?? 0), restored.length - 1),
        );
        setAnswers(saved.answers ?? {});
        setRevealed(saved.revealed ?? {});
        setFlagged(saved.flagged ?? {});
        if (saved.startTime) startTimeRef.current = saved.startTime;
        setSessionReady(true);
        return;
      }
    }

    const shuffled = sampleN(questions, questions.length);
    const ids = shuffled.map(q => q.id);
    startTimeRef.current = new Date().toISOString();
    setQuestionOrder(ids);
    setSessionReady(true);
    writeSessionJson(progressKey, {
      questionIds: ids,
      retakeIds: null,
      currentIndex: 0,
      answers: {},
      revealed: {},
      flagged: {},
      startTime: startTimeRef.current,
    } satisfies PracticeProgress);
  }, [id, questions, sessionReady, progressKey]);

  useEffect(() => {
    persistProgress();
  }, [persistProgress]);

  useEffect(() => {
    const flush = () => persistProgress();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, [persistProgress]);

  const sessionQuestions = useMemo(() => {
    if (!questions || questionOrder.length === 0) return [];
    const ordered = orderQuestionsByIds(questions, questionOrder);
    return retakeIds ? ordered.filter(q => retakeIds.includes(q.id)) : ordered;
  }, [questions, questionOrder, retakeIds]);

  if (isLoading || !sessionReady) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4, height: '100dvh', alignItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!questions || questions.length === 0 || sessionQuestions.length === 0) {
    return <Typography color="error" sx={{ p: 4 }}>No questions found for this certification.</Typography>;
  }

  const question = sessionQuestions[currentIndex];
  if (!question) {
    return <Typography color="error" sx={{ p: 4 }}>Could not load this question.</Typography>;
  }
  const isRevealed = revealed[question.id];
  const currentAnswer = answers[question.id];

  const handleAnswerChange = (ans: any) => {
    if (isRevealed) return; // Prevent changing after reveal
    setAnswers(prev => ({ ...prev, [question.id]: ans }));
  };

  const handleCheckAnswer = () => {
    setRevealed(prev => ({ ...prev, [question.id]: true }));
  };

  const handleNext = () => {
    if (currentIndex < sessionQuestions.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const toggleFlag = () => {
    setFlagged(prev => ({ ...prev, [question.id]: !prev[question.id] }));
  };

  const handleFinish = () => {
    const finalScore = calculateScore(sessionQuestions, answers);
    setScore(finalScore);
    setShowResults(true);
    if (progressKey) clearSessionProgress(progressKey);

    // Record the practice attempt (signed-in, non-demo only). Fire-and-forget —
    // results show immediately, mirroring the exam save pattern.
    if (user && id && id !== 'demo') {
      addDoc(collection(db, 'attempts'), {
        userId: user.uid,
        certificationId: id,
        testId: testId ?? null,
        testTitle: test?.title ?? null,
        mode: 'practice',
        startTime: startTimeRef.current,
        endTime: new Date().toISOString(),
        score: finalScore,
        status: 'completed',
        answers,
      })
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['attempts'] });
          queryClient.invalidateQueries({ queryKey: ['analytics-attempts'] });
        })
        .catch((err) => console.error('Failed to save practice attempt', err));
    }
  };

  const isCorrect = () => {
    if (!isRevealed) return null;
    return isAnswerCorrect(question, currentAnswer);
  };

  const resetSession = (nextRetakeIds: string[] | null) => {
    if (progressKey) clearSessionProgress(progressKey);
    setRetakeIds(nextRetakeIds);
    setShowResults(false);
    setAnswers({});
    setRevealed({});
    setCurrentIndex(0);
    startTimeRef.current = new Date().toISOString();
    if (nextRetakeIds === null) {
      setSessionReady(false);
      setQuestionOrder([]);
    } else if (questionOrder.length > 0) {
      writeSessionJson(progressKey, {
        questionIds: questionOrder,
        retakeIds: nextRetakeIds,
        currentIndex: 0,
        answers: {},
        revealed: {},
        flagged: {},
        startTime: startTimeRef.current,
      } satisfies PracticeProgress);
    }
  };

  if (showResults) {
    const missedIds = sessionQuestions
      .filter(q => !isAnswerCorrect(q, answers[q.id]))
      .map(q => q.id);
    return (
      <Box sx={{ p: { xs: 2, sm: 4 }, maxWidth: 900, mx: 'auto', mt: { xs: 2, sm: 4 }, pb: 8 }}>
        {score >= 80 && successConfetti && <Confetti recycle={false} numberOfPieces={500} />}
        <ResultsReview
          questions={sessionQuestions}
          answers={answers}
          score={score}
          mode="practice"
          certificationId={id || ''}
          onReturnToStart={() => resetSession(null)}
          onRetryIncorrect={missedIds.length > 0 ? () => resetSession(missedIds) : undefined}
          onGoToCatalog={() => navigate(`/catalog/${id}`)}
        />
      </Box>
    );
  }

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      height: '100dvh',
      maxHeight: '100dvh',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 1200,
      bgcolor: 'background.default',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <Paper
        elevation={1}
        sx={{
          p: { xs: 1.5, sm: 2 },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: { xs: 1, sm: 0 },
          borderRadius: 0,
          flexShrink: 0,
        }}
      >
        <Stack
          direction="row"
          spacing={{ xs: 1, sm: 2 }}
          sx={{ alignItems: 'center', minWidth: 0, flexWrap: 'wrap' }}
        >
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate(`/catalog/${id}`)}
            size="small"
            sx={{ flexShrink: 0 }}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              Exit Practice
            </Box>
            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
              Exit
            </Box>
          </Button>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h6"
              fontWeight="bold"
              sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, lineHeight: 1.2 }}
            >
              Practice Mode
              {test?.title && (
                <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                  {` — ${test.title}`}
                </Box>
              )}
            </Typography>
            {test?.title && (
              <Typography
                variant="caption"
                color="text.secondary"
                noWrap
                sx={{ display: { xs: 'block', md: 'none' } }}
              >
                {test.title}
              </Typography>
            )}
          </Box>
          {retakeIds && (
            <Chip label="Reviewing mistakes" color="warning" size="small" variant="outlined" />
          )}
        </Stack>
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
            justifyContent: { xs: 'space-between', sm: 'flex-end' },
            width: { xs: '100%', sm: 'auto' },
          }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
            {currentIndex + 1} / {sessionQuestions.length}
          </Typography>
          <Button variant="outlined" size="small" onClick={() => setDrawerOpen(true)}>
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              Question Navigator
            </Box>
            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
              Navigator
            </Box>
          </Button>
        </Stack>
      </Paper>
      <LinearProgress variant="determinate" value={((currentIndex + 1) / sessionQuestions.length) * 100} sx={{ height: 4, flexShrink: 0 }} />

      {/* Main Content Area */}
      <Box sx={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        
        {/* Question Area */}
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', p: { xs: 2, sm: 3, md: 4 }, display: 'flex', justifyContent: 'center' }}>
          <Box sx={{ maxWidth: 800, width: '100%' }}>
            
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="overline" color="text.secondary">ID: {question.id}</Typography>
              <Stack direction="row" spacing={1}>
                <IconButton onClick={() => toggleBookmark(question.id)} color={isBookmarked(question.id) ? 'primary' : 'default'}>
                  {isBookmarked(question.id) ? <Bookmark /> : <BookmarkBorder />}
                </IconButton>
                <IconButton onClick={toggleFlag} color={flagged[question.id] ? 'error' : 'default'}>
                  <Flag />
                </IconButton>
              </Stack>
            </Stack>

            <QuestionRenderer 
              question={question}
              userAnswer={currentAnswer}
              onChange={handleAnswerChange}
              disabled={isRevealed}
            />

            {/* Explanation Section */}
            {isRevealed && (
              <Alert 
                severity={isCorrect() ? "success" : "error"}
                sx={{ mt: 4, '& .MuiAlert-message': { width: '100%' } }}
              >
                <AlertTitle>{isCorrect() ? "Correct!" : "Incorrect"}</AlertTitle>
                <Box className="markdown-body" sx={{ mt: 2, ...markdownBodySx }}>
                  <Markdown>{question.explanation}</Markdown>
                </Box>
              </Alert>
            )}

          </Box>
        </Box>

        {/* Navigator Drawer */}
        <Drawer
          anchor="right"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          sx={{ zIndex: 1300, '& .MuiDrawer-paper': { width: { xs: '100%', sm: 320 }, maxWidth: '100vw', p: 2 } }}
        >
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">Navigator</Typography>
            <IconButton onClick={() => setDrawerOpen(false)}><Close /></IconButton>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <List sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
            {sessionQuestions.map((q, idx) => {
              const hasAnswer = answers[q.id] !== undefined;
              const isFlagged = flagged[q.id];
              return (
                <ListItem key={q.id} disablePadding>
                  <ListItemButton
                    onClick={() => { setCurrentIndex(idx); setDrawerOpen(false); }}
                    sx={{
                      justifyContent: 'center',
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: currentIndex === idx ? 'primary.main' : 'divider',
                      bgcolor: currentIndex === idx ? 'action.selected' : hasAnswer ? 'action.hover' : 'transparent',
                      position: 'relative'
                    }}
                  >
                    <Typography>{idx + 1}</Typography>
                    {isFlagged && (
                      <Box sx={{ position: 'absolute', top: 2, right: 2, width: 8, height: 8, borderRadius: '50%', bgcolor: 'error.main' }} />
                    )}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Drawer>
      </Box>

      {/* Footer Controls — mobile */}
      <Paper
        elevation={8}
        sx={{
          display: { xs: 'block', sm: 'none' },
          p: 1.5,
          pb: 'max(12px, env(safe-area-inset-bottom))',
          borderRadius: 0,
          zIndex: 3,
          flexShrink: 0,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Stack spacing={1}>
          {!isRevealed ? (
            <Button
              variant="contained"
              color="primary"
              fullWidth
              onClick={handleCheckAnswer}
              disabled={!isAnswered(question, currentAnswer)}
            >
              Check Answer
            </Button>
          ) : (
            <Button
              variant="contained"
              color="secondary"
              fullWidth
              onClick={() => {
                setRevealed(prev => ({ ...prev, [question.id]: false }));
                setAnswers(prev => ({ ...prev, [question.id]: undefined }));
              }}
            >
              Retry Question
            </Button>
          )}
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<ChevronLeft />}
              disabled={currentIndex === 0}
              onClick={handlePrev}
              sx={{ flex: 1 }}
            >
              Prev
            </Button>
            {currentIndex < sessionQuestions.length - 1 ? (
              <Button
                variant="contained"
                endIcon={<ChevronRight />}
                onClick={handleNext}
                sx={{ flex: 1 }}
              >
                Next
              </Button>
            ) : (
              <Button variant="contained" color="success" onClick={handleFinish} sx={{ flex: 1 }}>
                Finish
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>

      {/* Footer Controls — tablet/desktop */}
      <Paper
        elevation={4}
        sx={{
          display: { xs: 'none', sm: 'flex' },
          p: 2,
          justifyContent: 'space-between',
          borderRadius: 0,
          zIndex: 2,
          flexShrink: 0,
        }}
      >
        <Button 
          variant="outlined" 
          startIcon={<ChevronLeft />} 
          disabled={currentIndex === 0}
          onClick={handlePrev}
        >
          Previous
        </Button>

        <Stack direction="row" spacing={2}>
          {!isRevealed ? (
            <Button 
              variant="contained" 
              color="primary"
              onClick={handleCheckAnswer}
              disabled={!isAnswered(question, currentAnswer)}
            >
              Check Answer
            </Button>
          ) : (
            <Button 
              variant="contained" 
              color="secondary"
              onClick={() => {
                // To retry:
                setRevealed(prev => ({ ...prev, [question.id]: false }));
                setAnswers(prev => ({ ...prev, [question.id]: undefined }));
              }}
            >
              Retry Question
            </Button>
          )}
        </Stack>

        {currentIndex < sessionQuestions.length - 1 ? (
          <Button 
            variant="contained" 
            endIcon={<ChevronRight />}
            onClick={handleNext}
          >
            Next
          </Button>
        ) : (
          <Button 
            variant="contained" 
            color="success"
            onClick={handleFinish}
          >
            Finish
          </Button>
        )}
      </Paper>
    </Box>
  );
};
