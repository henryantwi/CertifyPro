export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface Certification {
  id: string;
  provider: string;
  title: string;
  description: string;
  imageUrl?: string;
  isPublished: boolean;
}

export interface Section {
  id: string;
  certificationId: string;
  title: string;
  order: number;
}

export type QuestionType =
  | 'single-choice'
  | 'multiple-choice'
  | 'true-false'
  | 'fill-blank'
  | 'drag-drop'
  | 'matching'
  | 'hotspot'
  | 'case-study'
  | 'code-snippet';

export interface Question {
  id: string;
  certificationId: string;
  sectionId: string;
  type: QuestionType;
  content: string;
  options?: any; // Depends on type
  correctAnswer: any;
  explanation: string;
  imageUrl?: string;
}

export interface Attempt {
  id: string;
  userId: string;
  certificationId: string;
  mode: 'practice' | 'exam';
  startTime: string;
  endTime?: string;
  score?: number;
  status: 'in-progress' | 'completed';
  answers: Record<string, any>;
  /** Milliseconds spent on each question, keyed by question id. Optional for backwards compatibility. */
  timePerQuestion?: Record<string, number>;
  /** Configured exam duration in minutes (exam mode). Optional for backwards compatibility. */
  durationMinutes?: number;
}

export interface Bookmark {
  id: string;
  userId: string;
  questionId: string;
  certificationId: string;
  createdAt: string;
  notes?: string;
}
