import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Stack,
  TextField,
  IconButton,
  Box,
  Chip,
  Typography,
  Button,
  Tooltip,
} from '@mui/material';
import { ExpandMore, Delete, Add, CheckCircle } from '@mui/icons-material';
import { memo, useCallback } from 'react';
import { QuestionEditor } from './QuestionEditor';
import type {
  EditableTest,
  EditableSection,
  EditableQuestion,
  QuestionValidation,
} from './types';

interface TestEditorProps {
  test: EditableTest;
  sections: EditableSection[];
  validations: Record<string, QuestionValidation>;
  onChange: (next: EditableTest) => void;
  onDelete: () => void;
  expanded: boolean;
  onToggle: () => void;
}

const makeBlankQuestion = (sectionId: string): EditableQuestion => ({
  id: `q-${Date.now()}`,
  sectionId,
  type: 'single-choice',
  content: '',
  options: ['', ''],
  correctAnswer: '',
  explanation: '',
});

const TestEditorInner = ({
  test,
  sections,
  validations,
  onChange,
  onDelete,
  expanded,
  onToggle,
}: TestEditorProps) => {
  const updateField = useCallback(
    <K extends keyof EditableTest>(key: K, value: EditableTest[K]) => {
      onChange({ ...test, [key]: value });
    },
    [onChange, test],
  );

  const updateQuestion = useCallback(
    (idx: number, next: EditableQuestion) => {
      const list = [...test.questions];
      list[idx] = next;
      onChange({ ...test, questions: list });
    },
    [onChange, test],
  );

  const deleteQuestion = useCallback(
    (idx: number) => {
      onChange({ ...test, questions: test.questions.filter((_, i) => i !== idx) });
    },
    [onChange, test],
  );

  const addQuestion = useCallback(() => {
    onChange({
      ...test,
      questions: [...test.questions, makeBlankQuestion(sections[0]?.id ?? '')],
    });
  }, [onChange, test, sections]);

  const invalidCount = test.questions.filter((q) => !validations[`${test.id}:${q.id}`]?.valid).length;

  return (
    <Accordion expanded={expanded} onChange={onToggle} disableGutters sx={{ mb: 1 }} slotProps={{ transition: { unmountOnExit: true } }}>
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', width: '100%', pr: 2 }}
        >
          <Typography sx={{ fontWeight: 600 }}>
            {test.order}. {test.title || '(untitled test)'}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Chip
            label={`${test.questions.length} question${test.questions.length === 1 ? '' : 's'}`}
            size="small"
          />
          {invalidCount > 0 ? (
            <Chip label={`${invalidCount} invalid`} size="small" color="error" />
          ) : test.questions.length > 0 ? (
            <Tooltip title="All questions valid">
              <CheckCircle color="success" fontSize="small" />
            </Tooltip>
          ) : null}
        </Stack>
      </AccordionSummary>
      <AccordionDetails>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ mb: 2, alignItems: 'center' }}
        >
          <TextField
            label="Test ID"
            size="small"
            value={test.id}
            onChange={(e) => updateField('id', e.target.value)}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Test title"
            size="small"
            value={test.title}
            onChange={(e) => updateField('title', e.target.value)}
            sx={{ flex: 2 }}
          />
          <TextField
            label="Order"
            type="number"
            size="small"
            value={test.order}
            onChange={(e) => updateField('order', Number(e.target.value) || 0)}
            sx={{ width: 100 }}
          />
          <Tooltip title="Delete test">
            <IconButton color="error" onClick={onDelete} aria-label="delete test">
              <Delete />
            </IconButton>
          </Tooltip>
        </Stack>

        <Box>
          {test.questions.map((q, i) => (
            <QuestionEditor
              key={`${test.id}-${i}-${q.id}`}
              index={i}
              question={q}
              sections={sections}
              validation={
                validations[`${test.id}:${q.id}`] ?? { valid: false, errors: ['No validation result'] }
              }
              onChange={(nextQ) => updateQuestion(i, nextQ)}
              onDelete={() => deleteQuestion(i)}
            />
          ))}
        </Box>

        <Button startIcon={<Add />} variant="outlined" onClick={addQuestion}>
          Add question
        </Button>
      </AccordionDetails>
    </Accordion>
  );
};

export const TestEditor = memo(TestEditorInner);
