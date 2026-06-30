import { useState, useEffect } from 'react';
import { useAuth } from '../firebase/auth';
import { fetchUserBookmarks, addBookmark, removeBookmark } from '../firebase/bookmarks';
import { useToast } from './useToast';

export function useBookmarks(certificationId: string) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [bookmarkMap, setBookmarkMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchUserBookmarks(user.uid).then((bms) => {
      const map: Record<string, string> = {};
      bms.forEach((b) => {
        if (b.certificationId === certificationId) {
          map[b.questionId] = b.id;
        }
      });
      setBookmarkMap(map);
      setLoading(false);
    });
  }, [user, certificationId]);

  const isBookmarked = (questionId: string) => !!bookmarkMap[questionId];

  const toggleBookmark = async (questionId: string) => {
    if (!user) {
      showToast({
        message: 'Sign in to save bookmarks.',
        severity: 'info',
      });
      return;
    }
    const existingId = bookmarkMap[questionId];
    if (existingId) {
      setBookmarkMap((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
      try {
        await removeBookmark(existingId);
        showToast({ message: 'Bookmark removed', severity: 'info' });
      } catch {
        setBookmarkMap((prev) => ({ ...prev, [questionId]: existingId }));
        showToast({ message: 'Failed to remove bookmark', severity: 'error' });
      }
    } else {
      const tempId = `pending_${questionId}`;
      setBookmarkMap((prev) => ({ ...prev, [questionId]: tempId }));
      try {
        const newId = await addBookmark(user.uid, questionId, certificationId);
        setBookmarkMap((prev) => ({ ...prev, [questionId]: newId }));
        showToast({ message: 'Bookmark added', severity: 'success' });
      } catch {
        setBookmarkMap((prev) => {
          const next = { ...prev };
          delete next[questionId];
          return next;
        });
        showToast({ message: 'Failed to add bookmark', severity: 'error' });
      }
    }
  };

  return { isBookmarked, toggleBookmark, loading };
}
