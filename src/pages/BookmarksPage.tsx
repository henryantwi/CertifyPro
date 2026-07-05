import { useEffect, useMemo, useRef, useState } from 'react';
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
  TextField,
  Fade,
} from '@mui/material';
import { BookmarkRemove, BookmarkBorder, Check } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../firebase/auth';
import {
  fetchUserBookmarks,
  removeBookmark,
  updateBookmarkNotes,
} from '../firebase/bookmarks';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../hooks/useToast';
import { Question, Certification, Bookmark } from '../types';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface BookmarkNotesEditorProps {
  bookmark: Bookmark;
  onSaved: (notes: string) => void;
}

const BookmarkNotesEditor = ({ bookmark, onSaved }: BookmarkNotesEditorProps) => {
  const [value, setValue] = useState(bookmark.notes ?? '');
  const [state, setState] = useState<SaveState>('idle');
  const timerRef = useRef<number | null>(null);
  const initialRef = useRef(bookmark.notes ?? '');

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    initialRef.current = bookmark.notes ?? '';
    setValue(bookmark.notes ?? '');
  }, [bookmark.id, bookmark.notes]);

  const scheduleSave = (next: string) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (next === initialRef.current) {
      setState('idle');
      return;
    }
    setState('saving');
    timerRef.current = window.setTimeout(async () => {
      try {
        await updateBookmarkNotes(bookmark.id, next);
        initialRef.current = next;
        setState('saved');
        onSaved(next);
        window.setTimeout(() => {
          setState((s) => (s === 'saved' ? 'idle' : s));
        }, 1500);
      } catch (err) {
        console.error('Failed to save notes', err);
        setState('error');
      }
    }, 800);
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 0.5,
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          My Notes
        </Typography>
        <Fade in={state !== 'idle'} unmountOnExit>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              fontSize: 12,
              color:
                state === 'error'
                  ? 'error.main'
                  : state === 'saved'
                    ? 'success.main'
                    : 'text.secondary',
            }}
          >
            {state === 'saving' && <CircularProgress size={12} />}
            {state === 'saved' && <Check sx={{ fontSize: 14 }} />}
            <Typography variant="caption">
              {state === 'saving' && 'Saving…'}
              {state === 'saved' && 'Saved'}
              {state === 'error' && 'Save failed'}
            </Typography>
          </Box>
        </Fade>
      </Box>
      <TextField
        fullWidth
        multiline
        minRows={2}
        maxRows={6}
        size="small"
        placeholder="Add personal notes, mnemonics, or follow-up questions…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          scheduleSave(e.target.value);
        }}
      />
    </Box>
  );
};

export const BookmarksPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const { showToast } = useToast();

  const { data: bookmarks, isLoading: bookmarksLoading } = useQuery({
    queryKey: ['bookmarks', user?.uid],
    queryFn: () => fetchUserBookmarks(user!.uid),
    enabled: !!user,
  });

  const { data: questions, isLoading: questionsLoading } = useQuery({
    queryKey: ['bookmarked-questions', bookmarks?.map((b) => b.questionId)],
    queryFn: async () => {
      if (!bookmarks || bookmarks.length === 0) return [];
      const questionIds = bookmarks.map((b) => b.questionId);
      const allQuestions: Question[] = [];

      for (let i = 0; i < questionIds.length; i += 30) {
        const chunk = questionIds.slice(i, i + 30);
        const q = query(
          collection(db, 'questions'),
          where('__name__', 'in', chunk),
        );
        const snapshot = await getDocs(q);
        snapshot.docs.forEach((d) =>
          allQuestions.push({ id: d.id, ...d.data() } as Question),
        );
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
      snapshot.docs.forEach((d) => {
        map[d.id] = (d.data() as Certification).title;
      });
      return map;
    },
  });

  const removeMutation = useMutation({
    mutationFn: (bookmarkId: string) => removeBookmark(bookmarkId),
    onMutate: (bookmarkId) => {
      setRemovedIds((prev) => new Set(prev).add(bookmarkId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks', user?.uid] });
      showToast({ message: 'Bookmark removed', severity: 'info' });
    },
    onError: (_err, bookmarkId) => {
      setRemovedIds((prev) => {
        const next = new Set(prev);
        next.delete(bookmarkId);
        return next;
      });
      showToast({ message: 'Failed to remove bookmark', severity: 'error' });
    },
  });

  const visibleBookmarks = useMemo(
    () => (bookmarks || []).filter((b) => !removedIds.has(b.id)),
    [bookmarks, removedIds],
  );

  const isLoading = bookmarksLoading || questionsLoading;

  if (!user) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
          Bookmarks
        </Typography>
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

  if (visibleBookmarks.length === 0) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          Bookmarks
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Save questions during practice or exam sessions to review them later.
        </Typography>
        <EmptyState
          icon={<BookmarkBorder />}
          title="No bookmarks yet"
          description="Use the bookmark icon during a session to save questions here, then add notes to remember what mattered."
        />
      </Box>
    );
  }

  const questionMap = Object.fromEntries((questions || []).map((q) => [q.id, q]));

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>
        Bookmarks
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        {visibleBookmarks.length} saved question
        {visibleBookmarks.length !== 1 ? 's' : ''}
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {visibleBookmarks.map((bookmark, index) => {
          const question = questionMap[bookmark.questionId];
          const certTitle = certMap?.[bookmark.certificationId] || bookmark.certificationId;

          return (
            <Paper key={bookmark.id} variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 2,
                  gap: 2,
                }}
              >
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={`#${index + 1}`} size="small" />
                  <Chip
                    label={certTitle}
                    size="small"
                    color="primary"
                    variant="outlined"
                    sx={{ maxWidth: { xs: '100%', sm: 280 } }}
                  />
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
                      bgcolor: 'action.hover',
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 700, mb: 0.5 }}
                    >
                      Explanation
                    </Typography>
                    <Typography variant="body2">{question.explanation}</Typography>
                    <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>
                      Correct answer:{' '}
                      {Array.isArray(question.correctAnswer)
                        ? question.correctAnswer.join(', ')
                        : String(question.correctAnswer)}
                    </Typography>
                  </Box>
                  <BookmarkNotesEditor
                    bookmark={bookmark}
                    onSaved={(notes) => {
                      queryClient.setQueryData(
                        ['bookmarks', user?.uid],
                        (prev: Bookmark[] | undefined) =>
                          prev?.map((b) => (b.id === bookmark.id ? { ...b, notes } : b)),
                      );
                    }}
                  />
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
