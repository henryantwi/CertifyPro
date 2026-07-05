import { Box, Typography, Stack, CircularProgress } from '@mui/material';
import { AccessTime } from '@mui/icons-material';

interface ExamTimerProps {
  /** Milliseconds remaining (clamped to >= 0). */
  remainingMs: number;
  /** Total exam duration in milliseconds. */
  totalMs: number;
  /** Compact mode renders a smaller variant suitable for tight headers. */
  compact?: boolean;
}

const pad = (n: number) => n.toString().padStart(2, '0');

const formatCountdown = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${m}:${pad(s)}`;
};

const formatElapsed = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${pad(m)}m ${pad(s)}s`;
  if (m > 0) return `${m}m ${pad(s)}s`;
  return `${s}s`;
};

const pickColor = (remainingMs: number, totalMs: number) => {
  if (totalMs <= 0) return 'text.primary';
  const pct = remainingMs / totalMs;
  if (pct < 0.1) return 'error.main';
  if (pct < 0.25) return 'warning.main';
  return 'success.main';
};

export const ExamTimer = ({ remainingMs, totalMs, compact = false }: ExamTimerProps) => {
  const safeRemaining = Math.max(0, remainingMs);
  const elapsedMs = Math.max(0, totalMs - safeRemaining);
  const ringValue = totalMs > 0 ? Math.min(100, (elapsedMs / totalMs) * 100) : 0;
  const color = pickColor(safeRemaining, totalMs);

  const ringSize = compact ? 48 : 64;
  const ringThickness = compact ? 4 : 5;
  const iconSize = compact ? 18 : 22;
  const countdownVariant = compact ? 'h6' : 'h4';

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center' }}
      aria-label="Exam time remaining"
      role="timer"
    >
      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        <CircularProgress
          variant="determinate"
          value={100}
          size={ringSize}
          thickness={ringThickness}
          sx={{ color: 'action.hover' }}
        />
        <CircularProgress
          variant="determinate"
          value={ringValue}
          size={ringSize}
          thickness={ringThickness}
          sx={{
            color,
            position: 'absolute',
            left: 0,
            top: 0,
            transition: 'color 200ms ease',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AccessTime sx={{ fontSize: iconSize, color }} />
        </Box>
      </Box>
      <Stack sx={{ minWidth: compact ? 84 : 110 }}>
        <Typography
          variant={countdownVariant}
          sx={{
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            color,
            lineHeight: 1.05,
            transition: 'color 200ms ease',
          }}
        >
          {formatCountdown(safeRemaining)}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            fontVariantNumeric: 'tabular-nums',
            display: compact ? { xs: 'none', sm: 'block' } : 'block',
          }}
        >
          Elapsed {formatElapsed(elapsedMs)}
        </Typography>
      </Stack>
    </Stack>
  );
};

export const formatTimerCountdown = formatCountdown;
export const formatTimerElapsed = formatElapsed;
