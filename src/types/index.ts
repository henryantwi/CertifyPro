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

/** A named practice test under a certification (e.g. "Practice Test 1"). */
export interface Test {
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

/** One clickable region for a hotspot question (coords are % of image, 0–100). */
export interface HotspotRegion {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A left→right matching pair. */
export interface MatchPair {
  left: string;
  right: string;
}

/** A choice-based sub-question inside a case-study. */
export interface SubQuestion {
  id: string;
  type: 'single-choice' | 'multiple-choice' | 'true-false';
  content: string;
  options: string[];
  correctAnswer: string | string[];
}

export interface Question {
  id: string;
  certificationId: string;
  sectionId: string;
  /** Namespaced test doc id (`${certId}__${testId}`). Absent on legacy questions. */
  testId?: string;
  type: QuestionType;
  content: string;
  options?: any; // choice list (single/multiple/drag/code-snippet)
  /**
   * Type-dependent:
   *  single/true-false/code-snippet → string
   *  multiple/drag-drop            → string[]
   *  fill-blank                    → string[] (acceptable answers)
   *  hotspot                       → string (correct region id)
   *  matching / case-study         → unused (see pairs / subQuestions)
   */
  correctAnswer: any;
  explanation: string;
  imageUrl?: string;
  /** matching only */
  pairs?: MatchPair[];
  /** hotspot only — regions overlaid on imageUrl */
  regions?: HotspotRegion[];
  /** case-study only */
  subQuestions?: SubQuestion[];
}

export interface Attempt {
  id: string;
  userId: string;
  certificationId: string;
  /** Namespaced test doc id the attempt was taken on. Absent on legacy attempts. */
  testId?: string;
  /** Denormalized test title for display without an extra fetch. */
  testTitle?: string;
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
