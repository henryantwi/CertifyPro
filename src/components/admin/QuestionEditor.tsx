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
import type { QuestionType, MatchPair, HotspotRegion, SubQuestion } from '../../types';
import {
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  type EditableQuestion,
  type EditableSection,
  type QuestionValidation,
} from './types';

interface QuestionEditorProps {
  question: EditableQuestion;
  index: number;
  sections: EditableSection[];
  validation: QuestionValidation;
  onChange: (next: EditableQuestion) => void;
  onDelete: () => void;
}

const TYPES_WITH_OPTIONS: QuestionType[] = [
  'single-choice',
  'multiple-choice',
  'drag-drop',
  'code-snippet',
];

const QuestionEditorInner = ({
  question,
  index,
  sections,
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
    const needsArray =
      newType === 'multiple-choice' || newType === 'drag-drop' || newType === 'fill-blank';

    if (needsArray && !Array.isArray(nextCorrect)) {
      nextCorrect = nextCorrect ? [String(nextCorrect)] : [];
    }
    if (!needsArray && Array.isArray(nextCorrect)) {
      nextCorrect = nextCorrect[0] ?? '';
    }
    if (newType === 'true-false') {
      if (nextCorrect !== 'true' && nextCorrect !== 'false') nextCorrect = 'true';
    }

    const next: EditableQuestion = { ...question, type: newType, correctAnswer: nextCorrect };
    // Seed type-specific structures on first switch.
    if (newType === 'matching' && !next.pairs) {
      next.pairs = [
        { left: '', right: '' },
        { left: '', right: '' },
      ];
    }
    if (newType === 'hotspot') {
      if (!next.regions) next.regions = [];
      if (Array.isArray(next.correctAnswer)) next.correctAnswer = '';
    }
    if (newType === 'case-study' && !next.subQuestions) {
      next.subQuestions = [
        { id: 'sub-1', type: 'single-choice', content: '', options: ['', ''], correctAnswer: '' },
      ];
    }
    onChange(next);
  };

  const renderCorrectAnswerControl = () => {
    switch (question.type) {
      case 'code-snippet':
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
      case 'fill-blank': {
        const answers = Array.isArray(question.correctAnswer)
          ? question.correctAnswer
          : question.correctAnswer
            ? [String(question.correctAnswer)]
            : [];
        const setAnswers = (next: string[]) => updateField('correctAnswer', next);
        return (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Acceptable answers (matched case/space-insensitive; any one counts)
            </Typography>
            <Stack spacing={1}>
              {answers.map((a, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <TextField
                    size="small"
                    fullWidth
                    value={a}
                    placeholder={`Answer ${i + 1}`}
                    onChange={(e) => {
                      const next = [...answers];
                      next[i] = e.target.value;
                      setAnswers(next);
                    }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => setAnswers(answers.filter((_, x) => x !== i))}
                    aria-label="remove answer"
                  >
                    <Delete fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
            <IconButton size="small" onClick={() => setAnswers([...answers, ''])} aria-label="add answer">
              <Add fontSize="small" />
            </IconButton>
          </Box>
        );
      }
      case 'matching': {
        const pairs: MatchPair[] = question.pairs ?? [];
        const setPairs = (next: MatchPair[]) => onChange({ ...question, pairs: next });
        return (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Matching pairs — learners map each left to the correct right
            </Typography>
            <Stack spacing={1}>
              {pairs.map((p, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <TextField
                    size="small"
                    fullWidth
                    label="Left"
                    value={p.left}
                    onChange={(e) => {
                      const next = [...pairs];
                      next[i] = { ...p, left: e.target.value };
                      setPairs(next);
                    }}
                  />
                  <Box sx={{ color: 'text.secondary' }}>→</Box>
                  <TextField
                    size="small"
                    fullWidth
                    label="Right"
                    value={p.right}
                    onChange={(e) => {
                      const next = [...pairs];
                      next[i] = { ...p, right: e.target.value };
                      setPairs(next);
                    }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => setPairs(pairs.filter((_, x) => x !== i))}
                    aria-label="remove pair"
                  >
                    <Delete fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
            <IconButton
              size="small"
              onClick={() => setPairs([...pairs, { left: '', right: '' }])}
              aria-label="add pair"
            >
              <Add fontSize="small" />
            </IconButton>
          </Box>
        );
      }
      case 'hotspot': {
        const regions: HotspotRegion[] = question.regions ?? [];
        const setRegions = (next: HotspotRegion[]) => onChange({ ...question, regions: next });
        const correct = typeof question.correctAnswer === 'string' ? question.correctAnswer : '';
        const updateRegion = (i: number, patch: Partial<HotspotRegion>) => {
          const next = [...regions];
          next[i] = { ...next[i], ...patch };
          setRegions(next);
        };
        return (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Regions (position/size as % of the image, 0–100). Set the correct one below. Image URL is set at the bottom of this question.
            </Typography>
            <Stack spacing={1}>
              {regions.map((r, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <TextField
                    size="small"
                    label="Label"
                    value={r.label}
                    onChange={(e) => updateRegion(i, { label: e.target.value })}
                    sx={{ flex: 1, minWidth: 120 }}
                  />
                  {(['x', 'y', 'w', 'h'] as const).map((k) => (
                    <TextField
                      key={k}
                      size="small"
                      label={k.toUpperCase()}
                      type="number"
                      value={r[k]}
                      onChange={(e) => updateRegion(i, { [k]: Number(e.target.value) || 0 })}
                      sx={{ width: 72 }}
                    />
                  ))}
                  <IconButton
                    size="small"
                    onClick={() => setRegions(regions.filter((_, x) => x !== i))}
                    aria-label="remove region"
                  >
                    <Delete fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
            <IconButton
              size="small"
              onClick={() =>
                setRegions([
                  ...regions,
                  {
                    id: `region-${Date.now()}`,
                    label: `Region ${regions.length + 1}`,
                    x: 10,
                    y: 10,
                    w: 20,
                    h: 20,
                  },
                ])
              }
              aria-label="add region"
            >
              <Add fontSize="small" />
            </IconButton>
            <FormControl fullWidth size="small" sx={{ mt: 1 }}>
              <InputLabel>Correct region</InputLabel>
              <Select
                label="Correct region"
                value={correct}
                onChange={(e) => updateField('correctAnswer', e.target.value)}
              >
                <MenuItem value="">(none)</MenuItem>
                {regions.map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    {r.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        );
      }
      case 'case-study': {
        const subs: SubQuestion[] = question.subQuestions ?? [];
        const setSubs = (next: SubQuestion[]) => onChange({ ...question, subQuestions: next });
        const updateSub = (i: number, patch: Partial<SubQuestion>) => {
          const next = [...subs];
          next[i] = { ...next[i], ...patch };
          setSubs(next);
        };
        return (
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Scenario goes in the question content above. Add choice sub-questions below.
            </Typography>
            <Stack spacing={2}>
              {subs.map((sq, i) => {
                const opts = Array.isArray(sq.options) ? sq.options : [];
                const isMulti = sq.type === 'multiple-choice';
                const selected = Array.isArray(sq.correctAnswer) ? sq.correctAnswer : [];
                return (
                  <Paper key={sq.id} variant="outlined" sx={{ p: 1.5 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                      <Chip label={`Part ${i + 1}`} size="small" />
                      <FormControl size="small" sx={{ minWidth: 160 }}>
                        <Select
                          value={sq.type}
                          onChange={(e) => {
                            const t = e.target.value as SubQuestion['type'];
                            updateSub(i, {
                              type: t,
                              correctAnswer: t === 'multiple-choice' ? [] : '',
                            });
                          }}
                        >
                          <MenuItem value="single-choice">Single choice</MenuItem>
                          <MenuItem value="multiple-choice">Multiple choice</MenuItem>
                          <MenuItem value="true-false">True / False</MenuItem>
                        </Select>
                      </FormControl>
                      <Box sx={{ flex: 1 }} />
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setSubs(subs.filter((_, x) => x !== i))}
                        aria-label="remove sub-question"
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Stack>
                    <TextField
                      size="small"
                      fullWidth
                      label="Sub-question"
                      value={sq.content}
                      onChange={(e) => updateSub(i, { content: e.target.value })}
                      sx={{ mb: 1 }}
                    />
                    {sq.type === 'true-false' ? (
                      <FormControl fullWidth size="small">
                        <InputLabel>Correct answer</InputLabel>
                        <Select
                          label="Correct answer"
                          value={typeof sq.correctAnswer === 'string' ? sq.correctAnswer : 'true'}
                          onChange={(e) => updateSub(i, { correctAnswer: e.target.value })}
                        >
                          <MenuItem value="true">True</MenuItem>
                          <MenuItem value="false">False</MenuItem>
                        </Select>
                      </FormControl>
                    ) : (
                      <Box>
                        <Stack spacing={0.5}>
                          {opts.map((opt, oi) => (
                            <Stack key={oi} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Checkbox
                                size="small"
                                checked={
                                  isMulti
                                    ? selected.includes(opt)
                                    : sq.correctAnswer === opt
                                }
                                onChange={(e) => {
                                  if (isMulti) {
                                    updateSub(i, {
                                      correctAnswer: e.target.checked
                                        ? [...selected, opt]
                                        : selected.filter((x) => x !== opt),
                                    });
                                  } else {
                                    updateSub(i, { correctAnswer: opt });
                                  }
                                }}
                              />
                              <TextField
                                size="small"
                                fullWidth
                                value={opt}
                                placeholder={`Option ${oi + 1}`}
                                onChange={(e) => {
                                  const nextOpts = [...opts];
                                  const old = nextOpts[oi];
                                  nextOpts[oi] = e.target.value;
                                  // keep correctAnswer referencing renamed option
                                  let ca = sq.correctAnswer;
                                  if (Array.isArray(ca)) ca = ca.map((c) => (c === old ? e.target.value : c));
                                  else if (ca === old) ca = e.target.value;
                                  updateSub(i, { options: nextOpts, correctAnswer: ca });
                                }}
                              />
                              <IconButton
                                size="small"
                                onClick={() => updateSub(i, { options: opts.filter((_, x) => x !== oi) })}
                                aria-label="remove option"
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </Stack>
                          ))}
                        </Stack>
                        <IconButton
                          size="small"
                          onClick={() => updateSub(i, { options: [...opts, ''] })}
                          aria-label="add option"
                        >
                          <Add fontSize="small" />
                        </IconButton>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          Check the correct option{isMulti ? '(s)' : ''}.
                        </Typography>
                      </Box>
                    )}
                  </Paper>
                );
              })}
            </Stack>
            <IconButton
              size="small"
              onClick={() =>
                setSubs([
                  ...subs,
                  {
                    id: `sub-${Date.now()}`,
                    type: 'single-choice',
                    content: '',
                    options: ['', ''],
                    correctAnswer: '',
                  },
                ])
              }
              aria-label="add sub-question"
            >
              <Add fontSize="small" />
            </IconButton>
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
          <FormControl size="small" sx={{ flex: 1 }}>
            <InputLabel>Domain</InputLabel>
            <Select
              label="Domain"
              value={sections.some((s) => s.id === question.sectionId) ? question.sectionId : ''}
              onChange={(e) => updateField('sectionId', e.target.value)}
            >
              <MenuItem value="">(none)</MenuItem>
              {sections.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.title || s.id}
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
