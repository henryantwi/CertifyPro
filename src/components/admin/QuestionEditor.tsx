import {
  Box,
  Paper,
  Stack,
  Chip,
  IconButton,
  Tooltip,
  Typography,
  TextField,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormGroup,
  FormControlLabel,
} from '@mui/material';
import {
  Delete,
  Add,
  CheckCircle,
  Error as ErrorIcon,
  ArrowUpward,
  ArrowDownward,
} from '@mui/icons-material';
import { memo } from 'react';
import type { QuestionType } from '../../types';
import {
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  type EditableQuestion,
  type QuestionValidation,
} from './types';

interface QuestionEditorProps {
  question: EditableQuestion;
  index: number;
  validation: QuestionValidation;
  onChange: (next: EditableQuestion) => void;
  onDelete: () => void;
}

const TYPES_WITH_OPTIONS: QuestionType[] = ['single-choice', 'multiple-choice', 'drag-drop'];

const QuestionEditorInner = ({
  question,
  index,
  validation,
  onChange,
  onDelete,
}: QuestionEditorProps) => {
  const updateField = <K extends keyof EditableQuestion>(key: K, value: EditableQuestion[K]) => {
    onChange({ ...question, [key]: value });
  };

  const updateOption = (idx: number, value: string) => {
    const next = [...question.options];
    next[idx] = value;
    onChange({ ...question, options: next });
  };

  const addOption = () => {
    onChange({ ...question, options: [...question.options, ''] });
  };

  const removeOption = (idx: number) => {
    const removed = question.options[idx];
    const nextOptions = question.options.filter((_, i) => i !== idx);
    let nextCorrect: string | string[] = question.correctAnswer;
    if (Array.isArray(nextCorrect)) {
      nextCorrect = nextCorrect.filter((a) => a !== removed);
    } else if (nextCorrect === removed) {
      nextCorrect = '';
    }
    onChange({ ...question, options: nextOptions, correctAnswer: nextCorrect });
  };

  const handleTypeChange = (newType: QuestionType) => {
    let nextCorrect: string | string[] = question.correctAnswer;
    const needsArray = newType === 'multiple-choice' || newType === 'drag-drop';

    if (needsArray && !Array.isArray(nextCorrect)) {
      nextCorrect = nextCorrect ? [String(nextCorrect)] : [];
    }
    if (!needsArray && Array.isArray(nextCorrect)) {
      nextCorrect = nextCorrect[0] ?? '';
    }
    if (newType === 'true-false') {
      if (nextCorrect !== 'true' && nextCorrect !== 'false') nextCorrect = 'true';
    }

    onChange({ ...question, type: newType, correctAnswer: nextCorrect });
  };

  const renderCorrectAnswerControl = () => {
    switch (question.type) {
      case 'single-choice': {
        const value = typeof question.correctAnswer === 'string' ? question.correctAnswer : '';
        return (
          <FormControl fullWidth size="small">
            <InputLabel>Correct answer</InputLabel>
            <Select
              label="Correct answer"
              value={value}
              onChange={(e) => updateField('correctAnswer', e.target.value)}
            >
              <MenuItem value="">(none)</MenuItem>
              {question.options.map((opt, i) => (
                <MenuItem key={i} value={opt}>
                  {opt || `(empty option ${i + 1})`}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );
      }
      case 'multiple-choice': {
        const selected = Array.isArray(question.correctAnswer) ? question.correctAnswer : [];
        return (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Correct answers (check all that apply)
            </Typography>
            <FormGroup>
              {question.options.map((opt, i) => (
                <FormControlLabel
                  key={i}
                  control={
                    <Checkbox
                      checked={selected.includes(opt)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...selected, opt]
                          : selected.filter((x) => x !== opt);
                        updateField('correctAnswer', next);
                      }}
                    />
                  }
                  label={opt || `(empty option ${i + 1})`}
                />
              ))}
            </FormGroup>
          </Box>
        );
      }
      case 'true-false': {
        const value = typeof question.correctAnswer === 'string' ? question.correctAnswer : '';
        return (
          <FormControl fullWidth size="small">
            <InputLabel>Correct answer</InputLabel>
            <Select
              label="Correct answer"
              value={value}
              onChange={(e) => updateField('correctAnswer', e.target.value)}
            >
              <MenuItem value="true">True</MenuItem>
              <MenuItem value="false">False</MenuItem>
            </Select>
          </FormControl>
        );
      }
      case 'drag-drop': {
        const order = Array.isArray(question.correctAnswer) ? question.correctAnswer : [];
        const moveItem = (from: number, to: number) => {
          if (to < 0 || to >= order.length) return;
          const next = [...order];
          const [item] = next.splice(from, 1);
          next.splice(to, 0, item);
          updateField('correctAnswer', next);
        };
        const setAtIndex = (i: number, value: string) => {
          const next = [...order];
          next[i] = value;
          updateField('correctAnswer', next);
        };
        const length = Math.max(order.length, question.options.length);
        return (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Correct order — each slot must reference an option above
            </Typography>
            <Stack spacing={1}>
              {Array.from({ length }).map((_, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ width: 24 }}>
                    {i + 1}.
                  </Typography>
                  <FormControl size="small" sx={{ flex: 1 }}>
                    <Select
                      value={order[i] ?? ''}
                      onChange={(e) => setAtIndex(i, e.target.value)}
                      displayEmpty
                    >
                      <MenuItem value="">(unset)</MenuItem>
                      {question.options.map((opt, idx) => (
                        <MenuItem key={idx} value={opt}>
                          {opt || `(empty option ${idx + 1})`}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <IconButton
                    size="small"
                    onClick={() => moveItem(i, i - 1)}
                    disabled={i === 0}
                    aria-label="move up"
                  >
                    <ArrowUpward fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => moveItem(i, i + 1)}
                    disabled={i === length - 1}
                    aria-label="move down"
                  >
                    <ArrowDownward fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
          </Box>
        );
      }
      default: {
        const value =
          typeof question.correctAnswer === 'string'
            ? question.correctAnswer
            : JSON.stringify(question.correctAnswer);
        return (
          <TextField
            label="Correct answer"
            fullWidth
            size="small"
            value={value}
            onChange={(e) => updateField('correctAnswer', e.target.value)}
            helperText="Free-form value; consult the schema for type-specific shape."
          />
        );
      }
    }
  };

  const showOptionsEditor = TYPES_WITH_OPTIONS.includes(question.type);

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
        <Chip label={`Q${index + 1}`} size="small" />
        <Tooltip
          title={
            validation.valid
              ? 'Question passes validation'
              : validation.errors.join(' • ') || 'Invalid'
          }
        >
          {validation.valid ? (
            <CheckCircle color="success" fontSize="small" />
          ) : (
            <ErrorIcon color="error" fontSize="small" />
          )}
        </Tooltip>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}
        >
          {question.content || '(no content)'}
        </Typography>
        <IconButton
          onClick={onDelete}
          size="small"
          color="error"
          aria-label="delete question"
        >
          <Delete fontSize="small" />
        </IconButton>
      </Stack>

      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Question ID"
            size="small"
            value={question.id}
            onChange={(e) => updateField('id', e.target.value)}
            sx={{ flex: 1 }}
          />
          <FormControl size="small" sx={{ flex: 1 }}>
            <InputLabel>Type</InputLabel>
            <Select
              label="Type"
              value={question.type}
              onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
            >
              {QUESTION_TYPES.map((t) => (
                <MenuItem key={t} value={t}>
                  {QUESTION_TYPE_LABELS[t]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <TextField
          label="Question content"
          fullWidth
          multiline
          minRows={2}
          value={question.content}
          onChange={(e) => updateField('content', e.target.value)}
        />

        {showOptionsEditor && (
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2">Options</Typography>
              <Tooltip title="Add option">
                <IconButton size="small" onClick={addOption} aria-label="add option">
                  <Add fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
            <Stack spacing={1}>
              {question.options.map((opt, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <TextField
                    size="small"
                    fullWidth
                    value={opt}
                    placeholder={`Option ${i + 1}`}
                    onChange={(e) => updateOption(i, e.target.value)}
                  />
                  <IconButton
                    size="small"
                    onClick={() => removeOption(i)}
                    aria-label="remove option"
                  >
                    <Delete fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
              {question.options.length === 0 && (
                <Typography variant="caption" color="text.secondary">
                  No options yet — click + to add one.
                </Typography>
              )}
            </Stack>
          </Box>
        )}

        <Divider />

        {renderCorrectAnswerControl()}

        <TextField
          label="Explanation"
          fullWidth
          multiline
          minRows={2}
          value={question.explanation}
          onChange={(e) => updateField('explanation', e.target.value)}
        />

        <TextField
          label="Image URL (optional)"
          fullWidth
          size="small"
          value={question.imageUrl ?? ''}
          onChange={(e) => updateField('imageUrl', e.target.value)}
          placeholder="https://..."
        />

        {!validation.valid && validation.errors.length > 0 && (
          <Box
            sx={{
              borderLeft: 3,
              borderColor: 'error.main',
              pl: 1.5,
              py: 0.5,
              bgcolor: 'rgba(244, 67, 54, 0.06)',
            }}
          >
            {validation.errors.map((e, i) => (
              <Typography
                key={i}
                variant="caption"
                color="error"
                sx={{ display: 'block' }}
              >
                • {e}
              </Typography>
            ))}
          </Box>
        )}
      </Stack>
    </Paper>
  );
};

export const QuestionEditor = memo(QuestionEditorInner);
