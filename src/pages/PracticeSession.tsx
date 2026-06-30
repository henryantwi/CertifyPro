import { useState, useEffect } from 'react';
import { Box, Typography, Button, Paper, CircularProgress, Stack, Drawer, List, ListItem, ListItemButton, ListItemText, Divider, IconButton, Alert, AlertTitle, LinearProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Question } from '../types';
import { useParams, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, BookmarkBorder, Bookmark, Flag, Close, ArrowBack, Check } from '@mui/icons-material';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { useAuth } from '../firebase/auth';
import Markdown from 'react-markdown';
import Confetti from 'react-confetti';

export const PracticeSession = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [score, setScore] = useState(0);

  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', id],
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
          }
        ] as Question[];
      }
      
      const q = query(collection(db, 'questions'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Question));
    }
  });

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 4, height: '100vh', alignItems: 'center' }}><CircularProgress /></Box>;
  if (!questions || questions.length === 0) return <Typography color="error" sx={{ p: 4 }}>No questions found for this certification.</Typography>;

  const question = questions[currentIndex];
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
    if (currentIndex < questions.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const toggleBookmark = () => {
    setBookmarks(prev => ({ ...prev, [question.id]: !prev[question.id] }));
  };

  const toggleFlag = () => {
    setFlagged(prev => ({ ...prev, [question.id]: !prev[question.id] }));
  };

  const handleFinish = () => {
    let calculatedScore = 0;
    questions?.forEach(q => {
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
    const finalScore = Math.round((calculatedScore / (questions?.length || 1)) * 100);
    setScore(finalScore);
    setShowResults(true);
  };

  const isCorrect = () => {
    if (!isRevealed) return null;
    
    // Simple equality for single-choice and true-false
    if (question.type === 'single-choice' || question.type === 'true-false') {
      return currentAnswer === question.correctAnswer;
    }
    
    // Array equality for multiple choice
    if (question.type === 'multiple-choice') {
      const correctArr = Array.isArray(question.correctAnswer) ? question.correctAnswer : [];
      const answerArr = Array.isArray(currentAnswer) ? currentAnswer : [];
      if (correctArr.length !== answerArr.length) return false;
      return correctArr.every(val => answerArr.includes(val));
    }
    
    return false; // Fallback
  };

  if (showResults) {
    return (
      <Box sx={{ p: 4, maxWidth: 800, mx: 'auto', mt: 4, pb: 8 }}>
        {score >= 80 && <Confetti recycle={false} numberOfPieces={500} />}
        <Paper sx={{ p: 4, textAlign: 'center', mb: 4 }}>
          <Typography variant="h3" fontWeight="bold" gutterBottom>Practice Completed</Typography>
          <Typography variant="h1" color={score >= 70 ? 'success.main' : 'error.main'} fontWeight="bold" mb={2}>
            {score}%
          </Typography>
          <Typography variant="h6" color="text.secondary" mb={4}>
            {score >= 70 ? 'Great job!' : 'Keep practicing, you\'ll get it next time.'}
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
            {questions?.map((q, index) => {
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

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1200, bgcolor: 'background.default' }}>
      {/* Header */}
      <Paper elevation={1} sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 0 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Button startIcon={<ArrowBack />} onClick={() => navigate(`/catalog/${id}`)}>
            Exit Practice
          </Button>
          <Typography variant="h6" fontWeight="bold">Practice Mode</Typography>
        </Stack>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Question {currentIndex + 1} of {questions.length}
          </Typography>
          <Button variant="outlined" onClick={() => setDrawerOpen(true)}>
            Question Navigator
          </Button>
        </Stack>
      </Paper>
      <LinearProgress variant="determinate" value={((currentIndex + 1) / questions.length) * 100} sx={{ height: 4 }} />

      {/* Main Content Area */}
      <Box sx={{ display: 'flex', flexGrow: 1, overflow: 'hidden' }}>
        
        {/* Question Area */}
        <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 4, display: 'flex', justifyContent: 'center' }}>
          <Box sx={{ maxWidth: 800, width: '100%' }}>
            
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="overline" color="text.secondary">ID: {question.id}</Typography>
              <Stack direction="row" spacing={1}>
                <IconButton onClick={toggleBookmark} color={bookmarks[question.id] ? 'primary' : 'default'}>
                  {bookmarks[question.id] ? <Bookmark /> : <BookmarkBorder />}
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
                <Box className="markdown-body" sx={{ mt: 2 }}>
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
          sx={{ zIndex: 1300, '& .MuiDrawer-paper': { width: 320, p: 2 } }}
        >
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">Navigator</Typography>
            <IconButton onClick={() => setDrawerOpen(false)}><Close /></IconButton>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <List sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
            {questions.map((q, idx) => {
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
                      bgcolor: currentIndex === idx ? 'primary.50' : hasAnswer ? 'grey.100' : 'transparent',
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

      {/* Footer Controls */}
      <Paper elevation={4} sx={{ p: 2, display: 'flex', justifyContent: 'space-between', borderRadius: 0, zIndex: 2 }}>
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
              disabled={currentAnswer === undefined || currentAnswer === ''}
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

        {currentIndex < questions.length - 1 ? (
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
