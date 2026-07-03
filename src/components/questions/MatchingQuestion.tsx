/**
 * Matching question — map each left item to the correct right item.
 *   pairs:      { left, right }[]  – the correct mapping (authoring)
 *   userAnswer: Record<left, right>
 */
import { useMemo } from 'react';
import { Box, Stack, Typography, FormControl, Select, MenuItem, Chip } from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';
import type { MatchPair } from '../../types';

interface Props {
  pairs: MatchPair[];
  userAnswer: Record<string, string> | undefined;
  onChange: (answer: Record<string, string>) => void;
  disabled?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const MatchingQuestion = ({ pairs, userAnswer, onChange, disabled }: Props) => {
  const answer = userAnswer ?? {};
  // Right-hand options shuffled once so order gives no hints.
  const rights = useMemo(() => shuffle(pairs.map((p) => p.right)), [pairs]);

  const setMatch = (left: string, right: string) => {
    onChange({ ...answer, [left]: right });
  };

  return (
    <Stack spacing={1.5}>
      {pairs.map((p) => {
        const chosen = answer[p.left] ?? '';
        const isCorrect = disabled && chosen === p.right;
        const isWrong = disabled && chosen !== p.right;
        return (
          <Stack
            key={p.left}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'center' } }}
          >
            <Box
              sx={{
                flex: 1,
                p: 1.5,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'action.hover',
              }}
            >
              <Typography variant="body2">{p.left}</Typography>
            </Box>
            <Box sx={{ color: 'text.secondary' }}>→</Box>
            <FormControl size="small" sx={{ flex: 1 }} disabled={disabled}>
              <Select
                value={chosen}
                displayEmpty
                onChange={(e) => setMatch(p.left, e.target.value)}
                error={isWrong}
                color={isCorrect ? 'success' : undefined}
              >
                <MenuItem value="">(choose)</MenuItem>
                {rights.map((r, i) => (
                  <MenuItem key={i} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {disabled &&
              (isCorrect ? (
                <CheckCircle color="success" fontSize="small" />
              ) : (
                <Cancel color="error" fontSize="small" />
              ))}
          </Stack>
        );
      })}
      {disabled && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', mb: 0.5 }}>
            Correct matches:
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {pairs.map((p) => (
              <Chip key={p.left} size="small" label={`${p.left} → ${p.right}`} />
            ))}
          </Stack>
        </Box>
      )}
    </Stack>
  );
};
