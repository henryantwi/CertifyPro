import { useState, useEffect } from 'react';
import { Box, Typography, Button, Paper, CircularProgress, Stack, Drawer, List, ListItem, ListItemButton, Divider, IconButton, FormControl, RadioGroup, FormControlLabel, Radio, Dialog, DialogTitle, DialogContent, DialogActions, LinearProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Question } from '../types';
import { useParams, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, Flag, Close, ArrowBack, AccessTime } from '@mui/icons-material';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { useAuth } from '../firebase/auth';
import Confetti from 'react-confetti';

type ExamPhase = 'setup' | 'running' | 'review' | 'results';

export const ExamSession = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [timeRemaining, setTimeRemaining] = useState<number>(0); // in seconds
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [score, setScore] = useState<number>(0);

  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', id],
    queryFn: async () => {
      if (!id) return [];
      const q = query(collection(db, 'questions'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Question));
    }
  });

  // Timer logic
  useEffect(() => {
    let interval: any;
    if (phase === 'running' && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleFinishExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [phase, timeRemaining]);

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 4, height: '100vh', alignItems: 'center' }}><CircularProgress /></Box>;
  if (!questions || questions.length === 0) return <Typography color="error" sx={{ p: 4 }}>No questions found for this certification.</Typography>;

  const startExam = () => {
    setTimeRemaining(durationMinutes * 60);
    setPhase('running');
  };

  const handleFinishExam = async () => {
    let calculatedScore = 0;
    questions.forEach(q => {
      const currentAnswer = answers[q.id];
      if (q.type === 'single-choice' || q.type === 'true-false') {
        if (currentAnswer === q.correctAnswer) calculatedScore++;
      } else if (q.type === 'multiple-choice') {
        const correctArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
        const answerArr = Array.isArray(currentAnswer) ? currentAnswer : [];
        if (correctArr.length === answerArr.length && correctArr.every(val => answerArr.includes(val))) {
          calculatedScore++;
        }
      }
    });

    const finalScore = Math.round((calculatedScore / questions.length) * 100);
    setScore(finalScore);
    setPhase('results');

    // Save attempt if user is signed in
    if (user && id) {
      try {
        await addDoc(collection(db, 'attempts'), {
          userId: user.uid,
          certificationId: id,
          mode: 'exam',
          startTime: new Date().toISOString(), // In real app, store at start
          endTime: new Date().toISOString(),
          score: finalScore,
          status: 'completed',
          answers: answers
        });
      } catch (err) {
        console.error("Failed to save attempt", err);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // 1. Setup Phase
  if (phase === 'setup') {
    return (
      <Box sx={{ p: 4, maxWidth: 600, mx: 'auto', mt: 8 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom>Exam Setup</Typography>
          <Typography color="text.secondary" mb={4}>
            You are about to start a simulated exam. The timer cannot be paused.
          </Typography>

          <Typography variant="subtitle1" fontWeight="bold" mb={2}>Select Duration</Typography>
          <FormControl component="fieldset" sx={{ mb: 4 }}>
            <RadioGroup
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
            >
              <FormControlLabel value={45} control={<Radio />} label="45 Minutes" />
              <FormControlLabel value={60} control={<Radio />} label="60 Minutes" />
              <FormControlLabel value={90} control={<Radio />} label="90 Minutes" />
              <FormControlLabel value={120} control={<Radio />} label="120 Minutes" />
              <FormControlLabel value={180} control={<Radio />} label="180 Minutes" />
            </RadioGroup>
          </FormControl>

          <Stack direction="row" spacing={2}>
            <Button variant="contained" color="primary" size="large" onClick={startExam} fullWidth>
              Start Exam
            </Button>
            <Button variant="outlined" size="large" onClick={() => navigate(`/catalog/${id}`)} fullWidth>
              Cancel
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  // 4. Results Phase
  if (phase === 'results') {
    return (
      <Box sx={{ p: 4, maxWidth: 800, mx: 'auto', mt: 4, pb: 8 }}>
        {score >= 80 && <Confetti recycle={false} numberOfPieces={500} />}
        <Paper sx={{ p: 4, textAlign: 'center', mb: 4 }}>
          <Typography variant="h3" fontWeight="bold" gutterBottom>Exam Completed</Typography>
          <Typography variant="h1" color={score >= 70 ? 'success.main' : 'error.main'} fontWeight="bold" mb={2}>
            {score}%
          </Typography>
          <Typography variant="h6" color="text.secondary" mb={4}>
            {score >= 70 ? 'Congratulations, you passed!' : 'Keep practicing, you\'ll get it next time.'}
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="center">
            <Button variant="outlined" onClick={() => setShowReview(!showReview)}>
              {showReview ? 'Hide Answers' : 'Review Answers'}
            </Button>
            <Button variant="contained" onClick={() => navigate(`/catalog/${id}`)}>Return to Catalog</Button>
          </Stack>
        </Paper>

        {showReview && (
          <Box>
            <Typography variant="h5" fontWeight="bold" mb={3}>Review Answers</Typography>
            {questions.map((q, index) => {
              const userAnswer = answers[q.id];
          let isCorrect = false;
          if (q.type === 'single-choice' || q.type === 'true-false') {
            isCorrect = userAnswer === q.correctAnswer;
          } else if (q.type === 'multiple-choice') {
            const correctArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
            const answerArr = Array.isArray(userAnswer) ? userAnswer : [];
            isCorrect = correctArr.length === answerArr.length && correctArr.every(val => answerArr.includes(val));
          }
          return (
            <Paper key={q.id} sx={{ p: 3, mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Question {index + 1}</Typography>
              <QuestionRenderer 
                question={q} 
                userAnswer={userAnswer} 
                onChange={() => {}} 
                disabled 
              />
              <Box sx={{ mt: 3, p: 2, borderRadius: 1, bgcolor: isCorrect ? 'success.50' : 'error.50', border: '1px solid', borderColor: isCorrect ? 'success.main' : 'error.main' }}>
                <Typography variant="subtitle1" fontWeight="bold" color={isCorrect ? 'success.main' : 'error.main'}>
                  {isCorrect ? 'Correct' : 'Incorrect'}
                </Typography>
                {!isCorrect && (
                  <Typography variant="body2" sx={{ mt: 1, fontWeight: 'bold' }}>
                    Correct Answer: {Array.isArray(q.correctAnswer) ? q.correctAnswer.join(', ') : String(q.correctAnswer)}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ mt: 1 }}>{q.explanation}</Typography>
              </Box>
            </Paper>
          );
        })}
          </Box>
        )}
      </Box>
    );
  }

  // 2. Running & 3. Review Phase Shared Layout
  const question = questions[currentIndex];
  const currentAnswer = answers[question.id];

  const answeredCount = Object.keys(answers).filter(k => answers[k] !== undefined && answers[k] !== null && (Array.isArray(answers[k]) ? answers[k].length > 0 : answers[k] !== '')).length;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1200, bgcolor: 'background.default' }}>
      <Paper elevation={1} sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 0 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Typography variant="h6" fontWeight="bold">Exam Simulation</Typography>
        </Stack>
        <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: timeRemaining < 300 ? 'error.main' : 'text.primary' }}>
            <AccessTime />
            <Typography variant="h6" fontWeight="bold" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatTime(timeRemaining)}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Question {currentIndex + 1} of {questions.length}
            </Typography>
            <Button variant="outlined" onClick={() => setDrawerOpen(true)}>
              Question Navigator
            </Button>
          </Stack>
        </Stack>
      </Paper>
      <LinearProgress variant="determinate" value={((currentIndex + 1) / questions.length) * 100} sx={{ height: 4 }} />

      <Box sx={{ display: 'flex', flexGrow: 1, overflow: 'hidden' }}>
        <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 4, display: 'flex', justifyContent: 'center' }}>
          <Box sx={{ maxWidth: 800, width: '100%' }}>
            
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
              <Box />
              <IconButton 
                onClick={() => setFlagged(prev => ({ ...prev, [question.id]: !prev[question.id] }))} 
                color={flagged[question.id] ? 'error' : 'default'}
              >
                <Flag />
              </IconButton>
            </Stack>

            <QuestionRenderer 
              question={question}
              userAnswer={currentAnswer}
              onChange={(ans) => setAnswers(prev => ({ ...prev, [question.id]: ans }))}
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
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">Navigator</Typography>
            <IconButton onClick={() => setDrawerOpen(false)}><Close /></IconButton>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <List sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
            {questions.map((q, idx) => {
              const hasAnswer = answers[q.id] !== undefined && (Array.isArray(answers[q.id]) ? answers[q.id].length > 0 : answers[q.id] !== '');
              return (
                <ListItem key={q.id} disablePadding>
                  <ListItemButton
                    onClick={() => { setCurrentIndex(idx); setDrawerOpen(false); }}
                    sx={{
                      justifyContent: 'center',
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: currentIndex === idx ? 'primary.main' : 'divider',
                      bgcolor: currentIndex === idx ? 'primary.50' : hasAnswer ? 'grey.100' : 'transparent',
                      position: 'relative'
                    }}
                  >
                    <Typography>{idx + 1}</Typography>
                    {flagged[q.id] && (
                      <Box sx={{ position: 'absolute', top: 2, right: 2, width: 8, height: 8, borderRadius: '50%', bgcolor: 'error.main' }} />
                    )}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Drawer>
      </Box>

      <Paper elevation={4} sx={{ p: 2, display: 'flex', justifyContent: 'space-between', borderRadius: 0, zIndex: 2 }}>
        <Button 
          variant="outlined" 
          startIcon={<ChevronLeft />} 
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(currentIndex - 1)}
        >
          Previous
        </Button>

        <Box />

        {currentIndex < questions.length - 1 ? (
          <Button 
            variant="contained" 
            endIcon={<ChevronRight />}
            onClick={() => setCurrentIndex(currentIndex + 1)}
          >
            Next
          </Button>
        ) : (
          <Button 
            variant="contained" 
            color="error"
            onClick={() => setPhase('review')}
          >
            Finish Exam
          </Button>
        )}
      </Paper>

      <Dialog open={phase === 'review'} onClose={() => setPhase('running')}>
        <DialogTitle>Submit Exam?</DialogTitle>
        <DialogContent>
          <Typography>You have answered {answeredCount} out of {questions.length} questions.</Typography>
          {questions.length - answeredCount > 0 && (
            <Typography color="error" mt={1}>You have {questions.length - answeredCount} unanswered questions.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPhase('running')}>Return to Exam</Button>
          <Button onClick={handleFinishExam} variant="contained" color="error">Submit Final Answers</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
