import { Box, Typography, Paper, CircularProgress, Chip, Alert, Stack } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../firebase/auth';
import { Attempt, Certification } from '../types';
import { EmojiEvents, TrendingUp, Assessment, Bolt, Analytics as AnalyticsIcon } from '@mui/icons-material';
import { EmptyState } from '../components/ui/EmptyState';

// ------- SVG Line Chart -------
interface ChartPoint {
  date: string;
  score: number;
  label: string;
}

const ScoreLineChart = ({ points }: { points: ChartPoint[] }) => {
  const theme = useTheme();
  if (points.length < 2) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <Typography color="text.secondary" variant="body2">
          Complete at least 2 attempts to see the trend line.
        </Typography>
      </Box>
    );
  }

  const axisColor = theme.palette.divider;
  const textColor = theme.palette.text.secondary;
  const primaryColor = theme.palette.primary.main;
  const successColor = theme.palette.success.main;
  const errorColor = theme.palette.error.main;

  const W = 600;
  const H = 200;
  const PAD = { top: 20, right: 20, bottom: 40, left: 40 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;

  const scores = points.map(p => p.score);
  const minScore = Math.max(0, Math.min(...scores) - 10);
  const maxScore = Math.min(100, Math.max(...scores) + 10);

  const xScale = (i: number) => PAD.left + (i / (points.length - 1)) * chartW;
  const yScale = (s: number) =>
    PAD.top + chartH - ((s - minScore) / (maxScore - minScore)) * chartH;

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(i)},${yScale(p.score)}`)
    .join(' ');

  const areaPath =
    linePath +
    ` L${xScale(points.length - 1)},${PAD.top + chartH} L${xScale(0)},${PAD.top + chartH} Z`;

  const passY = yScale(70);

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', maxWidth: W, display: 'block' }}
        aria-label="Score over time chart"
      >
        {/* Pass line */}
        <line
          x1={PAD.left}
          y1={passY}
          x2={W - PAD.right}
          y2={passY}
          stroke={errorColor}
          strokeWidth={1}
          strokeDasharray="4 3"
          opacity={0.5}
        />
        <text x={PAD.left + 4} y={passY - 4} fontSize={10} fill={errorColor} opacity={0.7}>
          Pass (70%)
        </text>

        {/* Area fill */}
        <path d={areaPath} fill={primaryColor} opacity={0.08} />

        {/* Line */}
        <path d={linePath} fill="none" stroke={primaryColor} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

        {/* Dots */}
        {points.map((p, i) => (
          <g key={i}>
            <circle
              cx={xScale(i)}
              cy={yScale(p.score)}
              r={5}
              fill={p.score >= 70 ? successColor : errorColor}
              stroke={theme.palette.background.paper}
              strokeWidth={2}
            />
            <text
              x={xScale(i)}
              y={yScale(p.score) - 10}
              textAnchor="middle"
              fontSize={10}
              fill={textColor}
            >
              {p.score}%
            </text>
          </g>
        ))}

        {/* X-axis labels */}
        {points.map((p, i) => (
          <text
            key={i}
            x={xScale(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize={9}
            fill={textColor}
          >
            {p.label}
          </text>
        ))}

        {/* Y-axis ticks */}
        {[0, 25, 50, 75, 100].map(tick => {
          const y = yScale(tick);
          if (y < PAD.top - 5 || y > PAD.top + chartH + 5) return null;
          return (
            <g key={tick}>
              <line x1={PAD.left - 4} y1={y} x2={PAD.left} y2={y} stroke={axisColor} strokeWidth={1} />
              <text x={PAD.left - 6} y={y + 4} textAnchor="end" fontSize={9} fill={textColor}>
                {tick}
              </text>
            </g>
          );
        })}

        {/* Axes */}
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + chartH} stroke={axisColor} strokeWidth={1} />
        <line x1={PAD.left} y1={PAD.top + chartH} x2={W - PAD.right} y2={PAD.top + chartH} stroke={axisColor} strokeWidth={1} />
      </svg>
    </Box>
  );
};

// ------- Per-certification bar chart -------
const CertBarChart = ({
  data,
}: {
  data: { certId: string; title: string; avg: number; count: number }[];
}) => {
  if (data.length === 0) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {data.map(item => (
        <Box key={item.certId}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5, gap: 1, flexDirection: { xs: 'column', sm: 'row' } }}>
            <Typography variant="body2" sx={{ fontWeight: 500, minWidth: 0 }}>
              {item.title.length > 45 ? item.title.slice(0, 45) + '…' : item.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
              {item.avg}% avg · {item.count} attempt{item.count !== 1 ? 's' : ''}
            </Typography>
          </Box>
          <Box sx={{ height: 10, borderRadius: 5, bgcolor: 'action.hover', overflow: 'hidden' }}>
            <Box
              sx={{
                height: '100%',
                width: `${item.avg}%`,
                borderRadius: 5,
                bgcolor: item.avg >= 70 ? 'success.main' : 'primary.main',
                transition: 'width 0.6s ease',
              }}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
};

// ------- Main page -------
export const AnalyticsPage = () => {
  const { user } = useAuth();

  const { data: attempts, isLoading } = useQuery({
    queryKey: ['analytics-attempts', user?.uid],
    queryFn: async () => {
      if (!user) return [];
      const q = query(collection(db, 'attempts'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Attempt));
      docs.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
      return docs;
    },
    enabled: !!user,
  });

  const { data: certMap } = useQuery({
    queryKey: ['certifications-map'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, 'certifications'));
      const map: Record<string, string> = {};
      snapshot.docs.forEach(d => {
        map[d.id] = (d.data() as Certification).title;
      });
      return map;
    },
  });

  if (!user) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>Analytics</Typography>
        <Alert severity="info">Sign in to view your performance analytics.</Alert>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  const allAttempts = attempts || [];
  const completedWithScore = allAttempts.filter(a => a.score !== undefined && a.status === 'completed');
  const examAttempts = completedWithScore.filter(a => a.mode === 'exam');
  const practiceAttempts = completedWithScore.filter(a => a.mode === 'practice');

  const bestScore = completedWithScore.length > 0 ? Math.max(...completedWithScore.map(a => a.score!)) : null;
  const avgScore =
    completedWithScore.length > 0
      ? Math.round(completedWithScore.reduce((acc, a) => acc + a.score!, 0) / completedWithScore.length)
      : null;
  const passRate =
    examAttempts.length > 0
      ? Math.round((examAttempts.filter(a => (a.score || 0) >= 70).length / examAttempts.length) * 100)
      : null;

  // Score over time (all completed)
  const chartPoints: ChartPoint[] = completedWithScore.map(a => ({
    date: a.startTime,
    score: a.score!,
    label: new Date(a.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  // Per-cert averages
  const certGroups: Record<string, number[]> = {};
  completedWithScore.forEach(a => {
    if (!certGroups[a.certificationId]) certGroups[a.certificationId] = [];
    certGroups[a.certificationId].push(a.score!);
  });
  const certData = Object.entries(certGroups).map(([certId, scores]) => ({
    certId,
    title: certMap?.[certId] || certId,
    avg: Math.round(scores.reduce((s, n) => s + n, 0) / scores.length),
    count: scores.length,
  }));

  const stats = [
    {
      label: 'Total Attempts',
      value: allAttempts.length,
      icon: <Assessment />,
      color: 'primary.main',
    },
    {
      label: 'Best Score',
      value: bestScore !== null ? `${bestScore}%` : '—',
      icon: <EmojiEvents />,
      color: 'warning.main',
    },
    {
      label: 'Average Score',
      value: avgScore !== null ? `${avgScore}%` : '—',
      icon: <TrendingUp />,
      color: 'success.main',
    },
    {
      label: 'Exam Pass Rate',
      value: passRate !== null ? `${passRate}%` : '—',
      icon: <Bolt />,
      color: 'secondary.main',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>Analytics</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Track your performance across all certifications and sessions.
      </Typography>

      {/* Stat cards */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 3,
          mb: 5,
        }}
      >
        {stats.map(stat => (
          <Paper
            key={stat.label}
            elevation={0}
            sx={{ p: { xs: 2, sm: 3 }, border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 2 }}
          >
            <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2, color: stat.color, flexShrink: 0 }}>
              {stat.icon}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                {stat.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {stat.label}
              </Typography>
            </Box>
          </Paper>
        ))}
      </Box>

      {completedWithScore.length === 0 ? (
        <EmptyState
          icon={<AnalyticsIcon />}
          title="No analytics yet"
          description="Finish a practice session or exam and your trend line, pass rate, and per-certification breakdown will appear here."
        />
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '7fr 5fr' }, gap: 4 }}>
          {/* Score over time */}
          <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2, gap: 1, flexDirection: { xs: 'column', sm: 'row' } }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Score Over Time
              </Typography>
              <Chip
                label={`${completedWithScore.length} session${completedWithScore.length !== 1 ? 's' : ''}`}
                size="small"
              />
            </Box>
            <ScoreLineChart points={chartPoints} />
          </Paper>

          {/* Per-cert averages */}
          <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              By Certification
            </Typography>
            <CertBarChart data={certData} />
          </Paper>
        </Box>
      )}

      {/* Session breakdown table */}
      {allAttempts.length > 0 && (
        <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider', mt: 4 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
            Session History
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {[...allAttempts].reverse().slice(0, 20).map(a => (
              <Box
                key={a.id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: '1fr auto auto auto',
                  },
                  gap: { xs: 0.75, sm: 2 },
                  alignItems: 'center',
                  py: 1.5,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
                  {certMap?.[a.certificationId] || a.certificationId}
                  {a.testTitle ? ` — ${a.testTitle}` : ''}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5, gridColumn: { xs: '1', sm: 'auto' } }}>
                  <Chip
                    label={a.mode === 'exam' ? 'Exam' : 'Practice'}
                    size="small"
                    color={a.mode === 'exam' ? 'error' : 'primary'}
                    variant="outlined"
                  />
                  <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    {new Date(a.startTime).toLocaleDateString()}
                  </Typography>
                  {a.score !== undefined ? (
                    <Chip
                      label={`${a.score}%`}
                      size="small"
                      color={a.score >= 70 ? 'success' : 'error'}
                      sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
                    />
                  ) : (
                    <Chip label="In progress" size="small" variant="outlined" sx={{ display: { xs: 'inline-flex', sm: 'none' } }} />
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  {new Date(a.startTime).toLocaleDateString()}
                </Typography>
                {a.score !== undefined ? (
                  <Chip
                    label={`${a.score}%`}
                    size="small"
                    color={a.score >= 70 ? 'success' : 'error'}
                    sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                  />
                ) : (
                  <Chip label="In progress" size="small" variant="outlined" sx={{ display: { xs: 'none', sm: 'inline-flex' } }} />
                )}
              </Box>
            ))}
          </Box>
        </Paper>
      )}
    </Box>
  );
};
