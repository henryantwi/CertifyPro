import { Box, Button, Container, Typography, Paper, Stack, Divider, Link } from '@mui/material';
import { useNavigate } from 'react-router';
import {
  School,
  AccessTime,
  Insights,
  Bolt,
  EmojiEvents,
  GroupWork,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const MotionBox = motion(Box);

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const features = [
  {
    icon: <School />,
    title: 'Realistic Exam Simulation',
    body: 'Time-bound mock exams with question types that mirror the real certifications: single-choice, multi-select, drag-drop, true/false, and more.',
  },
  {
    icon: <Insights />,
    title: 'Deep Analytics',
    body: 'Visualize your trend line, identify weak domains, and track every attempt with the per-certification breakdown.',
  },
  {
    icon: <AccessTime />,
    title: 'Learn on Your Schedule',
    body: 'Use Practice Mode for instant feedback and explanations, or run Exam Mode when you’re ready for the real thing.',
  },
];

const stats = [
  { value: '10+', label: 'certifications' },
  { value: '9', label: 'question types' },
  { value: '100%', label: 'free to use' },
];

export const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Hero */}
      <Box
        sx={{
          pt: { xs: 10, md: 15 },
          pb: { xs: 8, md: 12 },
          textAlign: 'center',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
          color: '#fff',
          px: 2,
        }}
      >
        <Container maxWidth="md">
          <MotionBox
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.08 } },
            }}
          >
            <motion.div variants={fadeUp} transition={{ duration: 0.4 }}>
              <Typography
                variant="h2"
                component="h1"
                gutterBottom
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: '2.25rem', sm: '3rem', md: '3.5rem' },
                  lineHeight: 1.1,
                }}
              >
                Master Your Next Certification
              </Typography>
            </motion.div>
            <motion.div variants={fadeUp} transition={{ duration: 0.4 }}>
              <Typography
                variant="h5"
                sx={{
                  mb: 4,
                  opacity: 0.92,
                  fontWeight: 400,
                  fontSize: { xs: '1.05rem', md: '1.4rem' },
                  maxWidth: 720,
                  mx: 'auto',
                }}
              >
                Professional practice exams for AWS, Microsoft, Databricks, and
                more. Simulate the real test, analyze your weaknesses, and pass
                with confidence.
              </Typography>
            </motion.div>
            <motion.div variants={fadeUp} transition={{ duration: 0.4 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'center', alignItems: 'center' }}
              >
                <Button
                  variant="contained"
                  size="large"
                  sx={{
                    bgcolor: '#fff',
                    color: 'primary.main',
                    fontWeight: 700,
                    px: 4,
                    py: 1.5,
                    width: { xs: '100%', sm: 'auto' },
                    '&:hover': { bgcolor: 'grey.100' },
                  }}
                  onClick={() => navigate('/catalog')}
                >
                  Explore Certifications
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  sx={{
                    color: '#fff',
                    borderColor: '#fff',
                    fontWeight: 700,
                    px: 4,
                    py: 1.5,
                    width: { xs: '100%', sm: 'auto' },
                    '&:hover': {
                      bgcolor: 'rgba(255,255,255,0.12)',
                      borderColor: '#fff',
                    },
                  }}
                  onClick={() => navigate('/practice/demo')}
                >
                  Try Sample Questions
                </Button>
              </Stack>
            </motion.div>
          </MotionBox>
        </Container>
      </Box>

      {/* Stats strip */}
      <Container maxWidth="lg" sx={{ mt: { xs: -4, md: -6 }, position: 'relative' }}>
        <Paper
          elevation={4}
          sx={{
            py: { xs: 2.5, md: 3 },
            px: { xs: 2, md: 4 },
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            gap: { xs: 2, sm: 0 },
            alignItems: 'center',
            justifyItems: 'center',
            borderRadius: 3,
          }}
        >
          {stats.map((s, i) => (
            <Box
              key={s.label}
              sx={{
                textAlign: 'center',
                width: '100%',
                position: 'relative',
                ...(i > 0
                  ? {
                      borderLeft: { sm: '1px solid' },
                      borderColor: { sm: 'divider' },
                    }
                  : {}),
              }}
            >
              <Typography
                variant="h4"
                sx={{ fontWeight: 800, color: 'primary.main' }}
              >
                {s.value}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {s.label}
              </Typography>
            </Box>
          ))}
        </Paper>
      </Container>

      {/* Feature cards */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 10 } }}>
        <MotionBox
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.12 } },
          }}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 4,
          }}
        >
          {features.map((f) => (
            <motion.div
              key={f.title}
              variants={fadeUp}
              transition={{ duration: 0.4 }}
            >
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2, sm: 3, md: 4 },
                  height: '100%',
                  textAlign: 'center',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 3,
                  transition: 'border-color 0.2s, transform 0.2s',
                  '&:hover': {
                    borderColor: 'primary.main',
                    transform: 'translateY(-4px)',
                  },
                }}
              >
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    mb: 2,
                    '& svg': { fontSize: 28 },
                  }}
                >
                  {f.icon}
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  {f.title}
                </Typography>
                <Typography color="text.secondary">{f.body}</Typography>
              </Paper>
            </motion.div>
          ))}
        </MotionBox>
      </Container>

      {/* Why section */}
      <Box sx={{ bgcolor: 'background.paper', borderTop: '1px solid', borderColor: 'divider' }}>
        <Container maxWidth="lg" sx={{ py: { xs: 8, md: 10 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 3,
              textAlign: 'center',
            }}
          >
            {[
              {
                icon: <Bolt color="primary" />,
                title: 'Instant feedback',
                body: 'See the correct answer and explanation right after you answer in Practice Mode.',
              },
              {
                icon: <EmojiEvents color="primary" />,
                title: 'Earn achievements',
                body: 'Unlock badges as you build streaks, perfect scores, and finish exams.',
              },
              {
                icon: <GroupWork color="primary" />,
                title: 'Built for builders',
                body: 'Admins can import question banks from JSON — your team can ship a course in minutes.',
              },
            ].map((item) => (
              <Box key={item.title}>
                <Box sx={{ mb: 1.5, '& svg': { fontSize: 28 } }}>{item.icon}</Box>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                  {item.title}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  {item.body}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* CTA */}
      <Container maxWidth="md" sx={{ py: { xs: 8, md: 10 }, textAlign: 'center' }}>
        <Typography variant="h3" sx={{ fontWeight: 800, mb: 2, fontSize: { xs: '1.75rem', sm: '2.25rem', md: '3rem' } }}>
          Start practicing in under a minute
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4, fontSize: '1.1rem' }}>
          Sign in to track your progress, save bookmarks, and unlock analytics —
          or try a sample exam without an account.
        </Typography>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'center' }}
        >
          <Button
            variant="contained"
            size="large"
            sx={{ px: 4, py: 1.5, width: { xs: '100%', sm: 'auto' } }}
            onClick={() => navigate('/login')}
          >
            Sign in to get started
          </Button>
          <Button
            variant="outlined"
            size="large"
            sx={{ px: 4, py: 1.5, width: { xs: '100%', sm: 'auto' } }}
            onClick={() => navigate('/practice/demo')}
          >
            Try sample questions
          </Button>
        </Stack>
      </Container>

      <Divider />
      <Box sx={{ py: 3, textAlign: 'center' }}>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
          © {new Date().getFullYear()} CertifyPro
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Created with ❤️ by{' '}
          <Link
            href="https://henryantwi.dev"
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            color="text.secondary"
            sx={{ fontWeight: 500 }}
          >
            Henry
          </Link>
          {' '}and{' '}
          <Link
            href="https://github.com/manaf-dev"
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            color="text.secondary"
            sx={{ fontWeight: 500 }}
          >
            Manaf
          </Link>
        </Typography>
      </Box>
    </Box>
  );
};
