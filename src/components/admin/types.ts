import type { QuestionType, HotspotRegion, MatchPair, SubQuestion } from '../../types';

export interface EditableQuestion {
  id: string;
  /** Raw (un-namespaced) domain/section id this question covers. */
  sectionId: string;
  type: QuestionType;
  content: string;
  options: string[];
  correctAnswer: string | string[];
  explanation: string;
  imageUrl?: string;
  /** matching */
  pairs?: MatchPair[];
  /** hotspot — correctAnswer holds the correct region id */
  regions?: HotspotRegion[];
  /** case-study */
  subQuestions?: SubQuestion[];
}

/** Topic domain (display + per-domain scoring). Questions live under tests. */
export interface EditableSection {
  id: string;
  title: string;
  order: number;
}

/** A pickable practice test containing questions. */
export interface EditableTest {
  id: string;
  title: string;
  order: number;
  questions: EditableQuestion[];
}

export interface EditableCertification {
  id: string;
  provider: string;
  title: string;
  description: string;
  imageUrl?: string;
  sections: EditableSection[];
  tests: EditableTest[];
}

export interface QuestionValidation {
  valid: boolean;
  errors: string[];
}

export const QUESTION_TYPES: QuestionType[] = [
  'single-choice',
  'multiple-choice',
  'true-false',
  'fill-blank',
  'drag-drop',
  'matching',
  'hotspot',
  'case-study',
  'code-snippet',
];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  'single-choice': 'Single choice',
  'multiple-choice': 'Multiple choice',
  'true-false': 'True / False',
  'fill-blank': 'Fill in the blank',
  'drag-drop': 'Drag & drop ordering',
  'matching': 'Matching',
  'hotspot': 'Hotspot',
  'case-study': 'Case study',
  'code-snippet': 'Code snippet',
};
