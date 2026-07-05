import {
  Box,
  Button,
  Typography,
  Paper,
  Alert,
  AlertTitle,
  Stack,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  TextField,
  Chip,
  Tabs,
  Tab,
  Divider,
  Tooltip,
  Skeleton,
  Backdrop,
  IconButton,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import {
  Upload,
  Download,
  CheckCircle,
  Publish,
  RestartAlt,
  Add,
  Delete,
} from '@mui/icons-material';
import { useState, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { db } from '../firebase/config';

const Editor = lazy(() => import('@monaco-editor/react'));
import { doc, writeBatch } from 'firebase/firestore';
import type { QuestionType, SubQuestion } from '../types';
import { TestEditor } from '../components/admin/TestEditor';
import {
  QUESTION_TYPE_LABELS,
  type EditableCertification,
  type EditableQuestion,
  type EditableSection,
  type EditableTest,
  type QuestionValidation,
} from '../components/admin/types';

const questionSchema = z.object({
  id: z.string().min(1, "Question ID is required"),
  sectionId: z.string().min(1, "Domain (sectionId) is required"),
  type: z.enum([
    'single-choice',
    'multiple-choice',
    'true-false',
    'fill-blank',
    'drag-drop',
    'matching',
    'hotspot',
    'case-study',
    'code-snippet',
  ]),
  content: z.string().min(1, "Question content is required"),
  options: z.any().optional(),
  correctAnswer: z.any(),
  explanation: z.string().min(1, "Explanation is required"),
  imageUrl: z.string().refine((v) => /^(https?:\/\/|\/)/.test(v), "Must be an http(s) URL or a /-rooted path").optional(),
  // Type-specific structures (preserved through parse; validated in validateQuestion).
  pairs: z.any().optional(),
  regions: z.any().optional(),
  subQuestions: z.any().optional(),
});

// Sections are bare topic domains; questions live under tests.
const sectionSchema = z.object({
  id: z.string().min(1, "Section ID is required"),
  title: z.string().min(1, "Section title is required"),
  order: z.number(),
});

const testSchema = z.object({
  id: z.string().min(1, "Test ID is required"),
  title: z.string().min(1, "Test title is required"),
  order: z.number(),
  questions: z.array(questionSchema),
});

const certificationSchema = z.object({
  id: z.string().min(1, "Certification ID is required"),
  provider: z.string().min(1, "Provider is required (e.g. AWS, Microsoft)"),
  title: z.string().min(1, "Certification title is required"),
  description: z.string().min(1, "Description is required"),
  imageUrl: z.string().refine((v) => /^(https?:\/\/|\/)/.test(v), "Must be an http(s) URL or a /-rooted path").optional(),
  sections: z.array(sectionSchema),
  tests: z.array(testSchema).min(1, "At least one test is required"),
});

const exampleTemplate = {
  id: "aws-saa-c03",
  provider: "AWS",
  title: "AWS Certified Solutions Architect - Associate",
  description: "Validate your expertise in designing distributed systems on AWS.",
  imageUrl: "https://example.com/aws-badge.png",
  sections: [
    { id: "sec-1", title: "Design Secure Architectures", order: 1 },
  ],
  tests: [
    {
      id: "test-1",
      title: "Practice Test 1",
      order: 1,
      questions: [
        {
          id: "q-1",
          sectionId: "sec-1",
          type: "single-choice",
          content: "A company needs to store its data in Amazon S3. The data is rarely accessed but must be retrieved immediately when needed. Which storage class is most cost-effective?",
          options: ["S3 Standard", "S3 Intelligent-Tiering", "S3 Standard-IA", "S3 Glacier Flexible Retrieval"],
          correctAnswer: "S3 Standard-IA",
          explanation: "S3 Standard-IA (Infrequent Access) is designed for data that is accessed less frequently but requires rapid access when needed. It offers lower storage costs than S3 Standard."
        },
        {
          id: "q-2",
          sectionId: "sec-1",
          type: "multiple-choice",
          content: "Which of the following are AWS managed database services? (Select TWO)",
          options: ["Amazon RDS", "Amazon EC2", "Amazon DynamoDB", "AWS Lambda", "Amazon EMR"],
          correctAnswer: ["Amazon RDS", "Amazon DynamoDB"],
          explanation: "Amazon RDS is a managed relational database service and Amazon DynamoDB is a managed NoSQL database service. EC2, Lambda, and EMR are compute services."
        },
        {
          id: "q-3",
          sectionId: "sec-1",
          type: "drag-drop",
          content: "Arrange the following steps in the correct order for setting up a highly available web application on AWS.",
          options: [
            "Create an Application Load Balancer",
            "Launch EC2 instances in multiple Availability Zones",
            "Set up Route 53 health checks and DNS failover",
            "Configure Auto Scaling group with health checks",
            "Register EC2 instances as targets in the Load Balancer"
          ],
          correctAnswer: [
            "Launch EC2 instances in multiple Availability Zones",
            "Create an Application Load Balancer",
            "Register EC2 instances as targets in the Load Balancer",
            "Configure Auto Scaling group with health checks",
            "Set up Route 53 health checks and DNS failover"
          ],
          explanation: "The correct sequence is: (1) launch instances across AZs for redundancy, (2) create the ALB to distribute traffic, (3) register instances as targets, (4) add Auto Scaling for elasticity, and (5) configure Route 53 for DNS-level failover."
        }
      ]
    }
  ]
};

const STEPS = ['Upload JSON', 'Preview & edit', 'Publish'];

const normalizeQuestion = (raw: any, idx: number): EditableQuestion => {
  const type = (raw?.type as QuestionType) ?? 'single-choice';

  const options: string[] = Array.isArray(raw?.options)
    ? raw.options.map((o: any) => (typeof o === 'string' ? o : String(o)))
    : [];

  let correctAnswer: string | string[];
  if (Array.isArray(raw?.correctAnswer)) {
    correctAnswer = raw.correctAnswer.map((c: any) => (typeof c === 'string' ? c : String(c)));
  } else if (raw?.correctAnswer != null) {
    correctAnswer = String(raw.correctAnswer);
  } else {
    correctAnswer = type === 'multiple-choice' || type === 'drag-drop' ? [] : '';
  }

  const pairs = Array.isArray(raw?.pairs)
    ? raw.pairs.map((p: any) => ({ left: String(p?.left ?? ''), right: String(p?.right ?? '') }))
    : undefined;

  const regions = Array.isArray(raw?.regions)
    ? raw.regions.map((r: any, i: number) => ({
        id: String(r?.id ?? `region-${i + 1}`),
        label: String(r?.label ?? `Region ${i + 1}`),
        x: Number(r?.x) || 0,
        y: Number(r?.y) || 0,
        w: Number(r?.w) || 0,
        h: Number(r?.h) || 0,
      }))
    : undefined;

  const subQuestions = Array.isArray(raw?.subQuestions)
    ? raw.subQuestions.map((s: any, i: number) => ({
        id: String(s?.id ?? `sub-${i + 1}`),
        type: (s?.type as SubQuestion['type']) ?? 'single-choice',
        content: String(s?.content ?? ''),
        options: Array.isArray(s?.options) ? s.options.map((o: any) => String(o)) : [],
        correctAnswer: Array.isArray(s?.correctAnswer)
          ? s.correctAnswer.map((c: any) => String(c))
          : String(s?.correctAnswer ?? ''),
      }))
    : undefined;

  return {
    id: String(raw?.id ?? `q-${Date.now()}-${idx}`),
    sectionId: String(raw?.sectionId ?? ''),
    type,
    content: String(raw?.content ?? ''),
    options,
    correctAnswer,
    explanation: String(raw?.explanation ?? ''),
    imageUrl: raw?.imageUrl ? String(raw.imageUrl) : '',
    ...(pairs ? { pairs } : {}),
    ...(regions ? { regions } : {}),
    ...(subQuestions ? { subQuestions } : {}),
  };
};

const toEditableCert = (input: any): EditableCertification => {
  if (!input || typeof input !== 'object') {
    throw new Error('Expected a JSON object at the top level.');
  }

  const rawSections: any[] = Array.isArray(input.sections) ? input.sections : [];
  const sections = rawSections.map((s: any, sIdx: number) => ({
    id: String(s?.id ?? `sec-${sIdx + 1}`),
    title: String(s?.title ?? ''),
    order: typeof s?.order === 'number' ? s.order : sIdx + 1,
  }));

  // New shape: tests[] with questions. Legacy shape: questions nested in
  // sections — wrapped into one implicit "Practice Test 1".
  let tests: EditableTest[];
  if (Array.isArray(input.tests) && input.tests.length > 0) {
    tests = input.tests.map((t: any, tIdx: number) => ({
      id: String(t?.id ?? `test-${tIdx + 1}`),
      title: String(t?.title ?? `Practice Test ${tIdx + 1}`),
      order: typeof t?.order === 'number' ? t.order : tIdx + 1,
      questions: Array.isArray(t?.questions)
        ? t.questions.map((q: any, qIdx: number) => normalizeQuestion(q, qIdx))
        : [],
    }));
  } else {
    const legacyQuestions = rawSections.flatMap((s: any, sIdx: number) =>
      Array.isArray(s?.questions)
        ? s.questions.map((q: any, qIdx: number) =>
            normalizeQuestion(
              { ...q, sectionId: q?.sectionId ?? s?.id ?? `sec-${sIdx + 1}` },
              qIdx,
            ),
          )
        : [],
    );
    tests = [{ id: 'test-1', title: 'Practice Test 1', order: 1, questions: legacyQuestions }];
  }

  return {
    id: String(input.id ?? ''),
    provider: String(input.provider ?? ''),
    title: String(input.title ?? ''),
    description: String(input.description ?? ''),
    imageUrl: input.imageUrl ? String(input.imageUrl) : '',
    sections,
    tests,
  };
};

const stripOptional = (value: string | undefined): string | undefined => {
  if (value == null) return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

const validateQuestion = (q: EditableQuestion, sectionIds?: Set<string>): QuestionValidation => {
  const errors: string[] = [];
  const normalized = { ...q, imageUrl: stripOptional(q.imageUrl) };
  const result = questionSchema.safeParse(normalized);
  if (!result.success) {
    result.error.issues.forEach((issue) => {
      errors.push(`${issue.path.join('.') || 'question'}: ${issue.message}`);
    });
  }
  if (sectionIds && q.sectionId && !sectionIds.has(q.sectionId)) {
    errors.push(`Domain "${q.sectionId}" does not match any section`);
  }

  switch (q.type) {
    case 'single-choice': {
      if (q.options.length < 2) errors.push('Need at least 2 options');
      if (q.options.some((o) => !o.trim())) errors.push('Options cannot be empty');
      if (typeof q.correctAnswer !== 'string' || !q.correctAnswer) {
        errors.push('Correct answer must be a non-empty string');
      } else if (!q.options.includes(q.correctAnswer)) {
        errors.push('Correct answer must match one of the options');
      }
      break;
    }
    case 'multiple-choice': {
      if (q.options.length < 2) errors.push('Need at least 2 options');
      if (q.options.some((o) => !o.trim())) errors.push('Options cannot be empty');
      if (!Array.isArray(q.correctAnswer) || q.correctAnswer.length === 0) {
        errors.push('Correct answer must contain at least one option');
      } else if (q.correctAnswer.some((c) => !q.options.includes(c))) {
        errors.push('Every correct answer must match an option');
      }
      break;
    }
    case 'true-false': {
      if (q.correctAnswer !== 'true' && q.correctAnswer !== 'false') {
        errors.push('Correct answer must be "true" or "false"');
      }
      break;
    }
    case 'drag-drop': {
      if (q.options.length < 2) errors.push('Need at least 2 options');
      if (q.options.some((o) => !o.trim())) errors.push('Options cannot be empty');
      if (!Array.isArray(q.correctAnswer)) {
        errors.push('Correct answer must be an ordered list');
      } else {
        if (q.correctAnswer.length !== q.options.length) {
          errors.push('Correct order must include every option exactly once');
        }
        const optionSet = new Set(q.options);
        if (q.correctAnswer.some((c) => !optionSet.has(c))) {
          errors.push('Every item in the order must match an option');
        }
        const uniques = new Set(q.correctAnswer);
        if (uniques.size !== q.correctAnswer.length) {
          errors.push('Correct order has duplicate items');
        }
      }
      break;
    }
    case 'fill-blank': {
      const accepted = Array.isArray(q.correctAnswer)
        ? q.correctAnswer
        : q.correctAnswer
          ? [q.correctAnswer]
          : [];
      if (accepted.length === 0 || accepted.every((a) => !a.trim())) {
        errors.push('Add at least one acceptable answer');
      }
      break;
    }
    case 'code-snippet': {
      if (q.options.length < 2) errors.push('Need at least 2 options');
      if (q.options.some((o) => !o.trim())) errors.push('Options cannot be empty');
      if (typeof q.correctAnswer !== 'string' || !q.correctAnswer) {
        errors.push('Correct answer must be a non-empty string');
      } else if (!q.options.includes(q.correctAnswer)) {
        errors.push('Correct answer must match one of the options');
      }
      break;
    }
    case 'matching': {
      const pairs = q.pairs ?? [];
      if (pairs.length < 2) errors.push('Need at least 2 matching pairs');
      if (pairs.some((p) => !p.left.trim() || !p.right.trim())) {
        errors.push('Every pair needs both a left and a right value');
      }
      const rights = pairs.map((p) => p.right.trim());
      if (new Set(rights).size !== rights.length) {
        errors.push('Right-hand values must be unique (they share one dropdown)');
      }
      break;
    }
    case 'hotspot': {
      const regions = q.regions ?? [];
      if (!q.imageUrl?.trim()) errors.push('Hotspot needs an image URL');
      if (regions.length < 1) errors.push('Add at least one region');
      if (regions.some((r) => !r.label.trim())) errors.push('Every region needs a label');
      if (typeof q.correctAnswer !== 'string' || !q.correctAnswer) {
        errors.push('Select the correct region');
      } else if (!regions.some((r) => r.id === q.correctAnswer)) {
        errors.push('Correct region must reference an existing region');
      }
      break;
    }
    case 'case-study': {
      const subs = q.subQuestions ?? [];
      if (subs.length < 1) errors.push('Add at least one sub-question');
      subs.forEach((sq, i) => {
        if (!sq.content.trim()) errors.push(`Part ${i + 1}: content is required`);
        if (sq.type !== 'true-false') {
          if (sq.options.length < 2) errors.push(`Part ${i + 1}: need at least 2 options`);
          if (sq.options.some((o) => !o.trim())) errors.push(`Part ${i + 1}: options cannot be empty`);
        }
        const ca = sq.correctAnswer;
        const hasAnswer = Array.isArray(ca) ? ca.length > 0 : !!ca;
        if (!hasAnswer) errors.push(`Part ${i + 1}: correct answer is required`);
      });
      break;
    }
    default: {
      if (
        q.correctAnswer == null ||
        (typeof q.correctAnswer === 'string' && !q.correctAnswer.trim()) ||
        (Array.isArray(q.correctAnswer) && q.correctAnswer.length === 0)
      ) {
        errors.push('Correct answer is required');
      }
      break;
    }
  }

  return { valid: errors.length === 0, errors };
};

const buildFirestorePayload = (cert: EditableCertification) => ({
  ...cert,
  imageUrl: stripOptional(cert.imageUrl),
  tests: cert.tests.map((t) => ({
    ...t,
    questions: t.questions.map((q) => ({
      ...q,
      imageUrl: stripOptional(q.imageUrl),
    })),
  })),
});

const makeBlankSection = (order: number): EditableSection => ({
  id: `sec-${Date.now()}`,
  title: 'New domain',
  order,
});

const makeBlankTest = (order: number): EditableTest => ({
  id: `test-${Date.now()}`,
  title: `Practice Test ${order}`,
  order,
  questions: [],
});

export const AdminDashboard = () => {
  const theme = useTheme();
  const isSmUp = useMediaQuery(theme.breakpoints.up('sm'));
  const [activeStep, setActiveStep] = useState(0);
  const [inputTab, setInputTab] = useState<'paste' | 'upload'>('paste');
  const [rawJson, setRawJson] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [cert, setCert] = useState<EditableCertification | null>(null);
  const [expandedTest, setExpandedTest] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const validations = useMemo<Record<string, QuestionValidation>>(() => {
    const map: Record<string, QuestionValidation> = {};
    if (!cert) return map;
    // Keyed `${testId}:${questionId}` — question ids may repeat across tests.
    const sectionIds = new Set(cert.sections.map((s) => s.id));
    cert.tests.forEach((test) => {
      test.questions.forEach((question) => {
        map[`${test.id}:${question.id}`] = validateQuestion(question, sectionIds);
      });
    });
    return map;
  }, [cert]);

  const summary = useMemo(() => {
    const base = {
      sections: 0,
      tests: 0,
      questions: 0,
      errors: 0,
      byType: {} as Partial<Record<QuestionType, number>>,
    };
    if (!cert) return base;
    base.sections = cert.sections.length;
    base.tests = cert.tests.length;
    cert.tests.forEach((test) => {
      test.questions.forEach((q) => {
        base.questions += 1;
        base.byType[q.type] = (base.byType[q.type] ?? 0) + 1;
        if (!validations[`${test.id}:${q.id}`]?.valid) base.errors += 1;
      });
    });
    return base;
  }, [cert, validations]);

  const metaValid = useMemo(() => {
    if (!cert) return false;
    const payload = buildFirestorePayload(cert);
    const result = certificationSchema
      .pick({
        id: true,
        provider: true,
        title: true,
        description: true,
        imageUrl: true,
      })
      .safeParse(payload);
    return result.success;
  }, [cert]);

  const canPublish =
    cert !== null &&
    summary.questions > 0 &&
    summary.errors === 0 &&
    metaValid;

  const handleDownloadTemplate = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(exampleTemplate, null, 2));
    const anchor = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', 'certification_template.json');
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const ingestJson = useCallback((text: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setProcessing(true);
      setTimeout(() => {
        try {
          const parsed = JSON.parse(text);
          const editable = toEditableCert(parsed);
          setCert(editable);
          setRawJson(text);
          setParseError(null);
          setActiveStep(1);
          setExpandedTest(editable.tests[0]?.id ?? null);
          resolve();
        } catch (err) {
          reject(err);
        } finally {
          setProcessing(false);
        }
      }, 0);
    });
  }, []);

  const handleParsePasted = useCallback(async () => {
    if (!rawJson.trim()) {
      setParseError('Paste or upload JSON first.');
      return;
    }
    try {
      await ingestJson(rawJson);
    } catch (err: any) {
      setParseError(err?.message ?? 'Invalid JSON');
    }
  }, [rawJson, ingestJson]);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await ingestJson(text);
    } catch (err: any) {
      setParseError(err?.message ?? 'Failed to read file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [ingestJson]);

  const handleDiscard = () => {
    setCert(null);
    setRawJson('');
    setParseError(null);
    setPublishError(null);
    setSuccessMessage(null);
    setExpandedTest(null);
    setActiveStep(0);
  };

  const handlePublish = async () => {
    if (!cert) return;

    const payload = buildFirestorePayload(cert);
    const result = certificationSchema.safeParse(payload);
    if (!result.success) {
      setPublishError(
        result.error.issues
          .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
          .join('\n'),
      );
      return;
    }

    setPublishing(true);
    setPublishError(null);
    try {
      const certData = result.data;
      const batch = writeBatch(db);

      const certRef = doc(db, 'certifications', certData.id);
      batch.set(certRef, {
        id: certData.id,
        provider: certData.provider,
        title: certData.title,
        description: certData.description,
        imageUrl: certData.imageUrl || null,
        isPublished: true,
      });

      // Namespace section/test doc ids by cert so ids reused across certs
      // (sec-1, test-1, …) don't collide and overwrite one another.
      certData.sections.forEach((section) => {
        const sectionDocId = `${certData.id}__${section.id}`;
        batch.set(doc(db, 'sections', sectionDocId), {
          id: sectionDocId,
          certificationId: certData.id,
          title: section.title,
          order: section.order,
        });
      });

      let totalQuestions = 0;
      certData.tests.forEach((test) => {
        const testDocId = `${certData.id}__${test.id}`;
        batch.set(doc(db, 'tests', testDocId), {
          id: testDocId,
          certificationId: certData.id,
          title: test.title,
          order: test.order,
        });

        test.questions.forEach((question) => {
          totalQuestions += 1;
          // Deterministic question doc id → republishing overwrites instead
          // of duplicating.
          const questionRef = doc(db, 'questions', `${testDocId}__${question.id}`);
          batch.set(questionRef, {
            id: question.id,
            certificationId: certData.id,
            sectionId: `${certData.id}__${question.sectionId}`,
            testId: testDocId,
            type: question.type,
            content: question.content,
            options: question.options || null,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
            imageUrl: question.imageUrl || null,
            pairs: question.pairs ?? null,
            regions: question.regions ?? null,
            subQuestions: question.subQuestions ?? null,
          });
        });
      });

      const commitPromise = batch.commit();
      const timeoutPromise = new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('Publish timed out after 20s. Check Firestore connection and security rules.')), 20000),
      );
      await Promise.race([commitPromise, timeoutPromise]);
      // Freshly published content must appear without a manual reload —
      // invalidate every query that reads cert/section/test/question data.
      queryClient.invalidateQueries({ queryKey: ['certifications'] });
      queryClient.invalidateQueries({ queryKey: ['certifications-map'] });
      queryClient.invalidateQueries({ queryKey: ['certifications-metadata'] });
      queryClient.invalidateQueries({ queryKey: ['certification', certData.id] });
      queryClient.invalidateQueries({ queryKey: ['sections', certData.id] });
      queryClient.invalidateQueries({ queryKey: ['tests', certData.id] });
      queryClient.invalidateQueries({ queryKey: ['test'] });
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      setSuccessMessage(
        `Successfully published "${certData.title}" with ${certData.tests.length} test${
          certData.tests.length === 1 ? '' : 's'
        } and ${totalQuestions} question${totalQuestions === 1 ? '' : 's'}.`,
      );
      setActiveStep(2);
    } catch (err: any) {
      setPublishError(err?.message ?? 'Failed to publish');
    } finally {
      setPublishing(false);
    }
  };

  const updateCertField = <K extends keyof EditableCertification>(
    key: K,
    value: EditableCertification[K],
  ) => {
    if (!cert) return;
    setCert({ ...cert, [key]: value });
  };

  const updateSection = useCallback((idx: number, next: EditableSection) => {
    setCert((prev) => {
      if (!prev) return prev;
      const sections = [...prev.sections];
      sections[idx] = next;
      return { ...prev, sections };
    });
  }, []);

  const deleteSection = useCallback((idx: number) => {
    setCert((prev) => {
      if (!prev) return prev;
      return { ...prev, sections: prev.sections.filter((_, i) => i !== idx) };
    });
  }, []);

  const addSection = () => {
    if (!cert) return;
    const nextOrder = cert.sections.length
      ? Math.max(...cert.sections.map((s) => s.order)) + 1
      : 1;
    setCert({ ...cert, sections: [...cert.sections, makeBlankSection(nextOrder)] });
  };

  const updateTest = useCallback((idx: number, next: EditableTest) => {
    setCert((prev) => {
      if (!prev) return prev;
      const tests = [...prev.tests];
      tests[idx] = next;
      return { ...prev, tests };
    });
  }, []);

  const deleteTest = useCallback((idx: number) => {
    setCert((prev) => {
      if (!prev) return prev;
      return { ...prev, tests: prev.tests.filter((_, i) => i !== idx) };
    });
  }, []);

  const addTest = () => {
    if (!cert) return;
    const nextOrder = cert.tests.length
      ? Math.max(...cert.tests.map((t) => t.order)) + 1
      : 1;
    const created = makeBlankTest(nextOrder);
    setCert({ ...cert, tests: [...cert.tests, created] });
    setExpandedTest(created.id);
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>
        Admin Portal
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Import a certification, preview every question, fix issues inline, then publish.
      </Typography>

      <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 3, overflowX: 'auto' }}>
        <Stepper activeStep={activeStep} alternativeLabel={isSmUp} orientation={isSmUp ? 'horizontal' : 'vertical'}>
          {STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      {activeStep === 0 && (
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { sm: 'center' }, mb: 2, justifyContent: 'space-between' }}
          >
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Provide certification JSON
            </Typography>
            <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={handleDownloadTemplate}
            >
              Download template
            </Button>
          </Stack>

          {parseError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              <AlertTitle>Could not parse JSON</AlertTitle>
              {parseError}
            </Alert>
          )}

          <Tabs
            value={inputTab}
            onChange={(_, v: 'paste' | 'upload') => setInputTab(v)}
            sx={{ mb: 2 }}
          >
            <Tab value="paste" label="Paste JSON" />
            <Tab value="upload" label="Upload file" />
          </Tabs>

          {inputTab === 'paste' ? (
            <Box>
              <Box
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  overflow: 'hidden',
                  mb: 2,
                }}
              >
                <Suspense fallback={<Skeleton variant="rectangular" height={380} />}>
                  <Editor
                    height="380px"
                    defaultLanguage="json"
                    value={rawJson}
                    onChange={(value) => setRawJson(value ?? '')}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 13,
                      scrollBeyondLastLine: false,
                      tabSize: 2,
                      automaticLayout: true,
                    }}
                  />
                </Suspense>
              </Box>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  startIcon={processing ? <CircularProgress size={18} color="inherit" /> : <CheckCircle />}
                  onClick={handleParsePasted}
                  disabled={!rawJson.trim() || processing}
                >
                  {processing ? 'Processing…' : 'Parse & preview'}
                </Button>
                <Button
                  variant="text"
                  onClick={() => setRawJson(JSON.stringify(exampleTemplate, null, 2))}
                >
                  Load example
                </Button>
              </Stack>
            </Box>
          ) : (
            <Box>
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
              <Button
                variant="contained"
                startIcon={<Upload />}
                onClick={() => fileInputRef.current?.click()}
              >
                Choose JSON file
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                The file content will be parsed and shown in the preview screen for review.
              </Typography>
            </Box>
          )}
        </Paper>
      )}

      {activeStep === 1 && cert && (
        <Stack spacing={3}>
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between', mb: 2 }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Preview &amp; edit
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Make changes below. Publish becomes available once every question is valid.
                </Typography>
              </Box>
              <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
                <Chip label={`${summary.tests} test${summary.tests === 1 ? '' : 's'}`} />
                <Chip label={`${summary.sections} domain${summary.sections === 1 ? '' : 's'}`} />
                <Chip label={`${summary.questions} question${summary.questions === 1 ? '' : 's'}`} />
                <Chip
                  color={summary.errors === 0 ? 'success' : 'error'}
                  label={
                    summary.errors === 0
                      ? 'All questions valid'
                      : `${summary.errors} invalid`
                  }
                />
              </Stack>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              {Object.entries(summary.byType).map(([type, count]) => (
                <Chip
                  key={type}
                  size="small"
                  variant="outlined"
                  label={`${QUESTION_TYPE_LABELS[type as QuestionType] ?? type}: ${count}`}
                />
              ))}
            </Stack>

            {publishError && (
              <Alert severity="error" sx={{ mt: 2, whiteSpace: 'pre-wrap' }}>
                <AlertTitle>Publish blocked</AlertTitle>
                {publishError}
              </Alert>
            )}

            <Divider sx={{ my: 3 }} />

            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Certification details
            </Typography>
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Certification ID"
                  fullWidth
                  size="small"
                  value={cert.id}
                  onChange={(e) => updateCertField('id', e.target.value)}
                  helperText="Used as the Firestore document ID."
                />
                <TextField
                  label="Provider"
                  fullWidth
                  size="small"
                  value={cert.provider}
                  onChange={(e) => updateCertField('provider', e.target.value)}
                  placeholder="AWS, Microsoft, Google ..."
                />
              </Stack>
              <TextField
                label="Title"
                fullWidth
                size="small"
                value={cert.title}
                onChange={(e) => updateCertField('title', e.target.value)}
              />
              <TextField
                label="Description"
                fullWidth
                multiline
                minRows={2}
                value={cert.description}
                onChange={(e) => updateCertField('description', e.target.value)}
              />
              <TextField
                label="Image URL (optional)"
                fullWidth
                size="small"
                value={cert.imageUrl ?? ''}
                onChange={(e) => updateCertField('imageUrl', e.target.value)}
                placeholder="https://..."
              />
            </Stack>
          </Paper>

          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Domains
              </Typography>
              <Button startIcon={<Add />} variant="outlined" onClick={addSection}>
                Add domain
              </Button>
            </Stack>

            {cert.sections.length === 0 ? (
              <Alert severity="info">
                No domains yet. Domains are the topic areas questions are tagged with.
              </Alert>
            ) : (
              <Stack spacing={1}>
                {cert.sections.map((section, idx) => (
                  <Stack
                    key={idx}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    sx={{ alignItems: 'center' }}
                  >
                    <TextField
                      label="Domain ID"
                      size="small"
                      value={section.id}
                      onChange={(e) => updateSection(idx, { ...section, id: e.target.value })}
                      sx={{ flex: 1 }}
                    />
                    <TextField
                      label="Domain title"
                      size="small"
                      value={section.title}
                      onChange={(e) => updateSection(idx, { ...section, title: e.target.value })}
                      sx={{ flex: 2 }}
                    />
                    <TextField
                      label="Order"
                      type="number"
                      size="small"
                      value={section.order}
                      onChange={(e) =>
                        updateSection(idx, { ...section, order: Number(e.target.value) || 0 })
                      }
                      sx={{ width: { xs: '100%', sm: 100 } }}
                    />
                    <Tooltip title="Delete domain">
                      <IconButton
                        color="error"
                        onClick={() => deleteSection(idx)}
                        aria-label="delete domain"
                      >
                        <Delete />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>

          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Tests &amp; questions
              </Typography>
              <Button startIcon={<Add />} variant="outlined" onClick={addTest}>
                Add test
              </Button>
            </Stack>

            {cert.tests.length === 0 ? (
              <Alert severity="info">
                No tests yet. Add a test to begin editing questions.
              </Alert>
            ) : (
              cert.tests.map((test, idx) => (
                <TestEditor
                  key={test.id}
                  test={test}
                  sections={cert.sections}
                  validations={validations}
                  expanded={expandedTest === test.id}
                  onToggle={() =>
                    setExpandedTest((curr) => (curr === test.id ? null : test.id))
                  }
                  onChange={(next) => updateTest(idx, next)}
                  onDelete={() => deleteTest(idx)}
                />
              ))
            )}
          </Paper>

          <Paper sx={{ p: { xs: 2, sm: 3 }, position: 'sticky', bottom: { xs: 0, sm: 16 }, pb: { xs: 'max(16px, env(safe-area-inset-bottom))', sm: undefined } }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
            >
              <Typography variant="body2" color="text.secondary">
                {canPublish
                  ? 'Looks good — ready to publish.'
                  : 'Fix all validation errors above to enable publish.'}
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                <Button
                  variant="text"
                  startIcon={<RestartAlt />}
                  onClick={handleDiscard}
                  disabled={publishing}
                  fullWidth={!isSmUp}
                >
                  Discard
                </Button>
                <Tooltip
                  title={
                    canPublish
                      ? 'Publish to Firestore'
                      : 'Resolve all validation errors first'
                  }
                >
                  <span>
                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={
                        publishing ? (
                          <CircularProgress size={18} color="inherit" />
                        ) : (
                          <Publish />
                        )
                      }
                      onClick={handlePublish}
                      disabled={!canPublish || publishing}
                      fullWidth={!isSmUp}
                    >
                      Publish certification
                    </Button>
                  </span>
                </Tooltip>
              </Stack>
            </Stack>
          </Paper>
        </Stack>
      )}

      {activeStep === 2 && (
        <Paper sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
          <CheckCircle color="success" sx={{ fontSize: 64, mb: 1 }} />
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1 }}>
            Published
          </Typography>
          {successMessage && (
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {successMessage}
            </Typography>
          )}
          <Button
            variant="contained"
            startIcon={<RestartAlt />}
            onClick={handleDiscard}
          >
            Import another
          </Button>
        </Paper>
      )}

      <Backdrop
        open={publishing}
        sx={(theme) => ({
          zIndex: theme.zIndex.modal + 2,
          color: '#fff',
          flexDirection: 'column',
          gap: 2,
        })}
      >
        <CircularProgress color="inherit" size={48} />
        <Typography variant="h6" fontWeight={700}>
          Publishing certification…
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.85 }}>
          Saving sections and questions to Firestore
        </Typography>
      </Backdrop>
    </Box>
  );
};
