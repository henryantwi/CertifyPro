import { useState, useEffect } from 'react';
import { useAuth } from '../firebase/auth';
import { fetchUserBookmarks, addBookmark, removeBookmark } from '../firebase/bookmarks';

export function useBookmarks(certificationId: string) {
  const { user } = useAuth();
  // Map from questionId -> bookmarkDocId (or undefined if not bookmarked)
  const [bookmarkMap, setBookmarkMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchUserBookmarks(user.uid).then(bms => {
      const map: Record<string, string> = {};
      bms.forEach(b => {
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
    if (!user) return;
    const existingId = bookmarkMap[questionId];
    if (existingId) {
      setBookmarkMap(prev => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
      await removeBookmark(existingId).catch(() => {
        // revert on error
        setBookmarkMap(prev => ({ ...prev, [questionId]: existingId }));
      });
    } else {
      const tempId = `pending_${questionId}`;
      setBookmarkMap(prev => ({ ...prev, [questionId]: tempId }));
      try {
        const newId = await addBookmark(user.uid, questionId, certificationId);
        setBookmarkMap(prev => ({ ...prev, [questionId]: newId }));
      } catch {
        setBookmarkMap(prev => {
          const next = { ...prev };
          delete next[questionId];
          return next;
        });
      }
    }
  };

  return { isBookmarked, toggleBookmark, loading };
}
