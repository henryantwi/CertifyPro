import {
  Box,
  Typography,
  Paper,
  Stack,
  Avatar,
  Chip,
  IconButton,
  TextField,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import { Edit, Check, Close, LocalFireDepartment } from '@mui/icons-material';
import { useMemo, useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '../firebase/auth';
import { db } from '../firebase/config';
import { fetchUserBookmarks } from '../firebase/bookmarks';
import { computeStreak } from '../lib/streak';
import { deriveAchievements } from '../lib/achievements';
import { useToast } from '../hooks/useToast';
import type { Attempt } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtcDayKey = (d: Date) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate(),
  ).padStart(2, '0')}`;

interface HeatmapProps {
  daysActive: Set<string>;
  /** Per-day count map for tooltips */
  countsByDay: Map<string, number>;
}

const ActivityHeatmap = ({ daysActive, countsByDay }: HeatmapProps) => {
  const theme = useTheme();
  const cellSize = 12;
  const gap = 3;
  const weeks = 52;

  // Compute the last 52 weeks ending at the most recent Saturday-aligned week.
  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );

  // Find the start of the grid: 52 weeks back from the start of the current week.
  // Use Sunday as the column start (getUTCDay: 0 = Sunday).
  const todayDow = todayUtc.getUTCDay();
  const startOfThisWeek = new Date(todayUtc.getTime() - todayDow * DAY_MS);
  const gridStart = new Date(
    startOfThisWeek.getTime() - (weeks - 1) * 7 * DAY_MS,
  );

  const cells: Array<{ key: string; date: Date; count: number }[]> = [];
  for (let w = 0; w < weeks; w++) {
    const col: { key: string; date: Date; count: number }[] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(gridStart.getTime() + (w * 7 + d) * DAY_MS);
      const key = toUtcDayKey(date);
      col.push({ key, date, count: countsByDay.get(key) ?? 0 });
    }
    cells.push(col);
  }

  const colorFor = (count: number): string => {
    if (count <= 0) {
      return theme.palette.mode === 'dark'
        ? theme.palette.action.hover
        : '#e2e8f0';
    }
    const primary = theme.palette.primary.main;
    if (count === 1) return `${primary}55`;
    if (count === 2) return `${primary}99`;
    if (count <= 4) return `${primary}cc`;
    return primary;
  };

  const width = weeks * (cellSize + gap);
  const height = 7 * (cellSize + gap) + 18;

  // Compute month labels positioned at the first week containing the 1st of each month
  const monthLabels: { x: number; label: string }[] = [];
  let lastMonth = -1;
  cells.forEach((col, w) => {
    const firstDate = col[0].date;
    const month = firstDate.getUTCMonth();
    if (month !== lastMonth) {
      monthLabels.push({
        x: w * (cellSize + gap),
        label: firstDate.toLocaleString(undefined, { month: 'short' }),
      });
      lastMonth = month;
    }
  });

  return (
    <Box sx={{ overflowX: 'auto', pb: 1 }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Activity heatmap"
        style={{ display: 'block' }}
      >
        {monthLabels.map((m) => (
          <text
            key={`${m.x}-${m.label}`}
            x={m.x}
            y={10}
            fontSize={10}
            fill={theme.palette.text.secondary}
          >
            {m.label}
          </text>
        ))}
        <g transform="translate(0, 16)">
          {cells.map((col, w) =>
            col.map((cell, d) => {
              const isActive = daysActive.has(cell.key);
              return (
                <rect
                  key={cell.key}
                  x={w * (cellSize + gap)}
                  y={d * (cellSize + gap)}
                  width={cellSize}
                  height={cellSize}
                  rx={2}
                  fill={colorFor(isActive ? cell.count : 0)}
                >
                  <title>
                    {cell.date.toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                    : {cell.count} attempt{cell.count === 1 ? '' : 's'}
                  </title>
                </rect>
              );
            }),
          )}
        </g>
      </svg>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', mt: 1, color: 'text.secondary' }}
      >
        <Typography variant="caption">Less</Typography>
        {[0, 1, 2, 4, 8].map((c) => (
          <Box
            key={c}
            sx={{
              width: 10,
              height: 10,
              borderRadius: 0.5,
              bgcolor: colorFor(c),
              border: '1px solid',
              borderColor: 'divider',
            }}
          />
        ))}
        <Typography variant="caption">More</Typography>
      </Stack>
    </Box>
  );
};

export const ProfilePage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);

  const { data: attempts } = useQuery({
    queryKey: ['attempts', user?.uid],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as Attempt[];
      const q = query(collection(db, 'attempts'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Attempt));
    },
  });

  const { data: bookmarks } = useQuery({
    queryKey: ['bookmarks', user?.uid],
    enabled: !!user,
    queryFn: () => (user ? fetchUserBookmarks(user.uid) : Promise.resolve([])),
  });

  const safeAttempts = attempts || [];
  const safeBookmarks = bookmarks || [];

  const streak = useMemo(() => computeStreak(safeAttempts), [safeAttempts]);
  const achievements = useMemo(
    () => deriveAchievements({ attempts: safeAttempts, bookmarks: safeBookmarks }),
    [safeAttempts, safeBookmarks],
  );

  const completed = safeAttempts.filter((a) => a.status === 'completed');
  const scored = completed.filter((a) => a.score !== undefined);
  const avgScore = scored.length
    ? Math.round(scored.reduce((acc, a) => acc + (a.score ?? 0), 0) / scored.length)
    : null;
  const bestScore = scored.length ? Math.max(...scored.map((a) => a.score ?? 0)) : null;

  const memberSince = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
      })
    : null;

  const countsByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of completed) {
      const iso = a.endTime || a.startTime;
      if (!iso) continue;
      const d = new Date(iso);
      const key = toUtcDayKey(
        new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())),
      );
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [completed]);

  const handleSaveName = async () => {
    if (!user) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      showToast({ message: 'Name cannot be empty.', severity: 'warning' });
      return;
    }
    try {
      setSaving(true);
      await updateProfile(user, { displayName: trimmed });
      showToast({ message: 'Display name updated.', severity: 'success' });
      setEditing(false);
    } catch (err) {
      console.error(err);
      showToast({ message: 'Failed to update display name.', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 980, mx: 'auto' }}>
      {/* Header card */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          mb: 3,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 3,
          alignItems: { sm: 'center' },
        }}
      >
        <Avatar
          src={user?.photoURL || ''}
          alt={user?.displayName || 'User'}
          sx={{ width: 96, height: 96 }}
        />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          {editing ? (
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ alignItems: { xs: 'stretch', sm: 'center' }, mb: 0.5 }}
            >
              <TextField
                size="small"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                disabled={saving}
                autoFocus
                sx={{ flex: 1, minWidth: 0 }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSaveName();
                  if (e.key === 'Escape') {
                    setEditing(false);
                    setDraftName(user?.displayName || '');
                  }
                }}
              />
              <IconButton
                size="small"
                color="primary"
                onClick={() => void handleSaveName()}
                disabled={saving}
              >
                {saving ? <CircularProgress size={16} /> : <Check />}
              </IconButton>
              <IconButton
                size="small"
                onClick={() => {
                  setEditing(false);
                  setDraftName(user?.displayName || '');
                }}
              >
                <Close />
              </IconButton>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 0.5, flexWrap: 'wrap' }}>
              <Typography variant="h4" sx={{ fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.125rem' }, wordBreak: 'break-word' }}>
                {user?.displayName || 'Anonymous'}
              </Typography>
              {user && (
                <Tooltip title="Edit display name">
                  <IconButton size="small" onClick={() => setEditing(true)}>
                    <Edit fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          )}
          <Typography color="text.secondary" sx={{ mb: 1.5 }}>
            {user?.email}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {memberSince && (
              <Chip label={`Member since ${memberSince}`} size="small" />
            )}
            <Chip
              icon={<LocalFireDepartment sx={{ fontSize: 16 }} />}
              label={
                streak.current > 0
                  ? `${streak.current}-day streak`
                  : streak.lastActivityDaysAgo !== null
                    ? `Last activity ${streak.lastActivityDaysAgo}d ago`
                    : 'No activity yet'
              }
              size="small"
              color={streak.current > 0 ? 'warning' : 'default'}
              variant={streak.current > 0 ? 'filled' : 'outlined'}
            />
          </Stack>
        </Box>
      </Paper>

      {/* Stats row */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        {[
          { label: 'Total attempts', value: safeAttempts.length },
          { label: 'Average score', value: avgScore !== null ? `${avgScore}%` : '—' },
          { label: 'Best score', value: bestScore !== null ? `${bestScore}%` : '—' },
          {
            label: 'Current streak',
            value: streak.current > 0 ? `${streak.current}d` : '—',
          },
        ].map((s) => (
          <Paper
            key={s.label}
            variant="outlined"
            sx={{ p: 2, textAlign: 'center', bgcolor: 'background.paper' }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {s.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {s.label}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Activity heatmap */}
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 }, mb: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2, gap: 0.5 }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Activity (last 52 weeks)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {streak.daysActiveSet.size} active day
            {streak.daysActiveSet.size === 1 ? '' : 's'}
          </Typography>
        </Stack>
        <ActivityHeatmap
          daysActive={streak.daysActiveSet}
          countsByDay={countsByDay}
        />
      </Paper>

      {/* Achievements */}
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Achievements
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, 1fr)',
              sm: 'repeat(3, 1fr)',
              md: 'repeat(4, 1fr)',
            },
            gap: 2,
          }}
        >
          {achievements.map((ach) => (
            <Paper
              key={ach.id}
              variant="outlined"
              sx={{
                p: 2,
                textAlign: 'center',
                opacity: ach.earned ? 1 : 0.55,
                filter: ach.earned ? 'none' : 'grayscale(0.4)',
                borderColor: ach.earned ? 'primary.main' : 'divider',
                bgcolor: ach.earned ? 'action.hover' : 'transparent',
                transition: 'all 0.2s',
              }}
            >
              <Typography sx={{ fontSize: 32, lineHeight: 1, mb: 1 }}>
                {ach.icon}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {ach.title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {ach.description}
              </Typography>
              {ach.progress && !ach.earned && (
                <Typography
                  variant="caption"
                  sx={{ display: 'block', mt: 0.5, color: 'primary.main' }}
                >
                  {ach.progress.current} / {ach.progress.target}
                </Typography>
              )}
            </Paper>
          ))}
        </Box>
      </Paper>
    </Box>
  );
};
