import type { QuestionType, HotspotRegion, MatchPair, SubQuestion } from '../../types';

export interface EditableQuestion {
  id: string;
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

export interface EditableSection {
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
