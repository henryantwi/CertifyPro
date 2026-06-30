import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './config';
import { Bookmark } from '../types';

export async function fetchUserBookmarks(userId: string): Promise<Bookmark[]> {
  const q = query(collection(db, 'bookmarks'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Bookmark));
}

export async function addBookmark(
  userId: string,
  questionId: string,
  certificationId: string,
): Promise<string> {
  const ref = await addDoc(collection(db, 'bookmarks'), {
    userId,
    questionId,
    certificationId,
    createdAt: new Date().toISOString(),
  });
  return ref.id;
}

export async function removeBookmark(bookmarkId: string): Promise<void> {
  await deleteDoc(doc(db, 'bookmarks', bookmarkId));
}

export async function updateBookmarkNotes(
  bookmarkId: string,
  notes: string,
): Promise<void> {
  await updateDoc(doc(db, 'bookmarks', bookmarkId), { notes });
}

export async function isQuestionBookmarked(
  userId: string,
  questionId: string,
): Promise<string | null> {
  const q = query(
    collection(db, 'bookmarks'),
    where('userId', '==', userId),
    where('questionId', '==', questionId),
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return snapshot.docs[0].id;
}
