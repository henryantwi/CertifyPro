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
import type { EditableSection, EditableQuestion, QuestionValidation } from './types';

interface SectionEditorProps {
  section: EditableSection;
  validations: Record<string, QuestionValidation>;
  onChange: (next: EditableSection) => void;
  onDelete: () => void;
  expanded: boolean;
  onToggle: () => void;
}

const makeBlankQuestion = (): EditableQuestion => ({
  id: `q-${Date.now()}`,
  type: 'single-choice',
  content: '',
  options: ['', ''],
  correctAnswer: '',
  explanation: '',
});

const SectionEditorInner = ({
  section,
  validations,
  onChange,
  onDelete,
  expanded,
  onToggle,
}: SectionEditorProps) => {
  const updateField = useCallback(<K extends keyof EditableSection>(key: K, value: EditableSection[K]) => {
    onChange({ ...section, [key]: value });
  }, [onChange, section]);

  const updateQuestion = useCallback((idx: number, next: EditableQuestion) => {
    const list = [...section.questions];
    list[idx] = next;
    onChange({ ...section, questions: list });
  }, [onChange, section]);

  const deleteQuestion = useCallback((idx: number) => {
    onChange({ ...section, questions: section.questions.filter((_, i) => i !== idx) });
  }, [onChange, section]);

  const addQuestion = useCallback(() => {
    onChange({ ...section, questions: [...section.questions, makeBlankQuestion()] });
  }, [onChange, section]);

  const invalidCount = section.questions.filter((q) => !validations[q.id]?.valid).length;

  return (
    <Accordion expanded={expanded} onChange={onToggle} disableGutters sx={{ mb: 1 }} slotProps={{ transition: { unmountOnExit: true } }}>
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', width: '100%', pr: 2 }}
        >
          <Typography sx={{ fontWeight: 600 }}>
            {section.order}. {section.title || '(untitled section)'}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Chip
            label={`${section.questions.length} question${section.questions.length === 1 ? '' : 's'}`}
            size="small"
          />
          {invalidCount > 0 ? (
            <Chip label={`${invalidCount} invalid`} size="small" color="error" />
          ) : section.questions.length > 0 ? (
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
            label="Section ID"
            size="small"
            value={section.id}
            onChange={(e) => updateField('id', e.target.value)}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Section title"
            size="small"
            value={section.title}
            onChange={(e) => updateField('title', e.target.value)}
            sx={{ flex: 2 }}
          />
          <TextField
            label="Order"
            type="number"
            size="small"
            value={section.order}
            onChange={(e) => updateField('order', Number(e.target.value) || 0)}
            sx={{ width: 100 }}
          />
          <Tooltip title="Delete section">
            <IconButton color="error" onClick={onDelete} aria-label="delete section">
              <Delete />
            </IconButton>
          </Tooltip>
        </Stack>

        <Box>
          {section.questions.map((q, i) => (
            <QuestionEditor
              key={`${section.id}-${i}-${q.id}`}
              index={i}
              question={q}
              validation={
                validations[q.id] ?? { valid: false, errors: ['No validation result'] }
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

export const SectionEditor = memo(SectionEditorInner);
