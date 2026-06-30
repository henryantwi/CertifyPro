import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  IconButton,
  Chip,
  Tooltip,
  Alert,
  Divider,
} from '@mui/material';
import { BookmarkRemove } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../firebase/auth';
import { fetchUserBookmarks, removeBookmark } from '../firebase/bookmarks';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { Question, Certification } from '../types';

export const BookmarksPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  const { data: bookmarks, isLoading: bookmarksLoading } = useQuery({
    queryKey: ['bookmarks', user?.uid],
    queryFn: () => fetchUserBookmarks(user!.uid),
    enabled: !!user,
  });

  const { data: questions, isLoading: questionsLoading } = useQuery({
    queryKey: ['bookmarked-questions', bookmarks?.map(b => b.questionId)],
    queryFn: async () => {
      if (!bookmarks || bookmarks.length === 0) return [];
      const questionIds = bookmarks.map(b => b.questionId);
      const allQuestions: Question[] = [];

      // Firestore 'in' query supports max 30 items; chunk if needed
      for (let i = 0; i < questionIds.length; i += 30) {
        const chunk = questionIds.slice(i, i + 30);
        const q = query(
          collection(db, 'questions'),
          where('__name__', 'in', chunk),
        );
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(d => allQuestions.push({ id: d.id, ...d.data() } as Question));
      }
      return allQuestions;
    },
    enabled: !!bookmarks && bookmarks.length > 0,
  });

  const { data: certMap } = useQuery({
    queryKey: ['certifications-map'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, 'certifications'));
      const map: Record<string, string> = {};
      snapshot.docs.forEach(d => {
        map[d.id] = (d.data() as Certification).title;
      });
      return map;
    },
  });

  const removeMutation = useMutation({
    mutationFn: (bookmarkId: string) => removeBookmark(bookmarkId),
    onMutate: (bookmarkId) => {
      setRemovedIds(prev => new Set(prev).add(bookmarkId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks', user?.uid] });
    },
    onError: (_err, bookmarkId) => {
      setRemovedIds(prev => {
        const next = new Set(prev);
        next.delete(bookmarkId);
        return next;
      });
    },
  });

  const isLoading = bookmarksLoading || questionsLoading;

  if (!user) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>Bookmarks</Typography>
        <Alert severity="info">Sign in to save and view bookmarked questions.</Alert>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  const visibleBookmarks = (bookmarks || []).filter(b => !removedIds.has(b.id));

  if (visibleBookmarks.length === 0) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>Bookmarks</Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Save questions during practice or exam sessions to review them later.
        </Typography>
        <Paper
          sx={{
            p: 6,
            textAlign: 'center',
            border: '1px dashed',
            borderColor: 'divider',
            bgcolor: 'transparent',
          }}
        >
          <Typography color="text.secondary">
            No bookmarks yet. Use the bookmark icon during a session to save questions here.
          </Typography>
        </Paper>
      </Box>
    );
  }

  const questionMap = Object.fromEntries((questions || []).map(q => [q.id, q]));

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>Bookmarks</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        {visibleBookmarks.length} saved question{visibleBookmarks.length !== 1 ? 's' : ''}
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {visibleBookmarks.map((bookmark, index) => {
          const question = questionMap[bookmark.questionId];
          const certTitle = certMap?.[bookmark.certificationId] || bookmark.certificationId;

          return (
            <Paper key={bookmark.id} variant="outlined" sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={`#${index + 1}`} size="small" />
                  <Chip label={certTitle} size="small" color="primary" variant="outlined" />
                  {question && (
                    <Chip label={question.type} size="small" variant="outlined" />
                  )}
                </Box>
                <Tooltip title="Remove bookmark">
                  <span>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => removeMutation.mutate(bookmark.id)}
                      disabled={removedIds.has(bookmark.id)}
                    >
                      <BookmarkRemove />
                    </IconButton>
                  </span>
                </Tooltip>
              </Box>

              {question ? (
                <>
                  <QuestionRenderer
                    question={question}
                    userAnswer={undefined}
                    onChange={() => {}}
                    disabled
                  />
                  <Divider sx={{ my: 2 }} />
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'primary.50',
                      border: '1px solid',
                      borderColor: 'primary.light',
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                      Explanation
                    </Typography>
                    <Typography variant="body2">{question.explanation}</Typography>
                    <Typography variant="body2" sx={{ mt: 1, fontWeight: 'bold' }}>
                      Correct answer:{' '}
                      {Array.isArray(question.correctAnswer)
                        ? question.correctAnswer.join(', ')
                        : String(question.correctAnswer)}
                    </Typography>
                  </Box>
                </>
              ) : (
                <Typography color="text.secondary" variant="body2">
                  Question data unavailable (may have been deleted).
                </Typography>
              )}
            </Paper>
          );
        })}
      </Box>
    </Box>
  );
};
