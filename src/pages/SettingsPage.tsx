import {
  Box,
  Typography,
  Paper,
  Stack,
  Divider,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Switch,
  Avatar,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  LightMode,
  DarkMode,
  SettingsBrightness,
  Logout,
  DeleteForever,
  TextFormat,
} from '@mui/icons-material';
import { useQueryClient } from '@tanstack/react-query';
import { signOut } from 'firebase/auth';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAppStore, type FontSizeScale, type ThemeMode } from '../store/useStore';
import { useAuth } from '../firebase/auth';
import { auth } from '../firebase/config';
import { useToast } from '../hooks/useToast';

const FONT_SIZE_OPTIONS: Array<{ value: FontSizeScale; label: string; sample: number }> = [
  { value: 'small', label: 'Small', sample: 13 },
  { value: 'medium', label: 'Medium', sample: 14 },
  { value: 'large', label: 'Large', sample: 16 },
];

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: React.ReactNode;
  preview: { bg: string; fg: string };
}> = [
  {
    value: 'light',
    label: 'Light',
    icon: <LightMode fontSize="small" />,
    preview: { bg: '#f8fafc', fg: '#0f172a' },
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: <DarkMode fontSize="small" />,
    preview: { bg: '#0f172a', fg: '#f8fafc' },
  },
  {
    value: 'system',
    label: 'System',
    icon: <SettingsBrightness fontSize="small" />,
    preview: { bg: 'linear-gradient(135deg, #f8fafc 50%, #0f172a 50%)', fg: '#475569' },
  },
];

const SettingsSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <Paper
    variant="outlined"
    sx={{ p: { xs: 2.5, sm: 3.5 }, mb: 3, bgcolor: 'background.paper' }}
  >
    <Typography variant="h6" sx={{ fontWeight: 600, mb: description ? 0.5 : 2 }}>
      {title}
    </Typography>
    {description && (
      <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
        {description}
      </Typography>
    )}
    {children}
  </Paper>
);

export const SettingsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const fontSize = useAppStore((s) => s.fontSize);
  const setFontSize = useAppStore((s) => s.setFontSize);
  const notifications = useAppStore((s) => s.notifications);
  const setNotificationPref = useAppStore((s) => s.setNotificationPref);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const providerName =
    user?.providerData?.[0]?.providerId
      ?.replace('.com', '')
      .replace(/^./, (c) => c.toUpperCase()) ?? '—';

  const memberSince = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '—';

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/');
  };

  const handleClearLocalData = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      queryClient.clear();
      showToast({ message: 'Local data cleared. Reloading…', severity: 'success' });
      window.setTimeout(() => window.location.reload(), 500);
    } catch (err) {
      console.error(err);
      showToast({ message: 'Failed to clear local data', severity: 'error' });
    } finally {
      setConfirmClearOpen(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 880, mx: 'auto' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
        Settings
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Personalize your experience and manage your account.
      </Typography>

      {/* Appearance */}
      <SettingsSection
        title="Appearance"
        description="Choose how CertifyPro looks. System mode follows your OS preference."
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            gap: 2,
            mb: 3,
          }}
        >
          {THEME_OPTIONS.map((opt) => {
            const selected = themeMode === opt.value;
            return (
              <Paper
                key={opt.value}
                variant="outlined"
                onClick={() => setThemeMode(opt.value)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setThemeMode(opt.value);
                }}
                sx={{
                  cursor: 'pointer',
                  borderColor: selected ? 'primary.main' : 'divider',
                  borderWidth: selected ? 2 : 1,
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                  outline: 'none',
                  '&:hover': { borderColor: 'primary.main' },
                  '&:focus-visible': { borderColor: 'primary.main' },
                  transition: 'border-color 0.2s, transform 0.2s',
                }}
              >
                <Box
                  sx={{
                    height: 64,
                    borderRadius: 1,
                    background: opt.preview.bg,
                    border: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Typography
                    sx={{ fontWeight: 700, color: opt.preview.fg }}
                  >
                    Aa
                  </Typography>
                </Box>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  {opt.icon}
                  <Typography sx={{ fontWeight: 600 }}>{opt.label}</Typography>
                </Stack>
              </Paper>
            );
          })}
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography sx={{ fontWeight: 600, mb: 1.5 }}>
          <TextFormat sx={{ fontSize: 18, verticalAlign: 'middle', mr: 0.75 }} />
          Font size
        </Typography>
        <ToggleButtonGroup
          value={fontSize}
          exclusive
          onChange={(_, val: FontSizeScale | null) => val && setFontSize(val)}
          size="small"
          fullWidth
          sx={{ display: { xs: 'flex', sm: 'inline-flex' } }}
        >
          {FONT_SIZE_OPTIONS.map((opt) => (
            <ToggleButton key={opt.value} value={opt.value} sx={{ px: 2.5 }}>
              <Typography sx={{ fontSize: opt.sample, fontWeight: 500 }}>
                {opt.label}
              </Typography>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </SettingsSection>

      {/* Account */}
      <SettingsSection title="Account">
        {user ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: { sm: 'center' } }}>
            <Avatar
              src={user.photoURL || ''}
              alt={user.displayName || 'User'}
              sx={{ width: 72, height: 72 }}
            />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {user.displayName || 'Anonymous'}
              </Typography>
              <Typography color="text.secondary" variant="body2">
                {user.email}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
                <Chip label={`Signed in via ${providerName}`} size="small" />
                <Chip
                  label={`Member since ${memberSince}`}
                  size="small"
                  variant="outlined"
                />
              </Stack>
            </Box>
            <Button
              variant="outlined"
              color="error"
              startIcon={<Logout />}
              onClick={handleSignOut}
              sx={{ width: { xs: '100%', sm: 'auto' }, alignSelf: { xs: 'stretch', sm: 'auto' } }}
            >
              Sign out
            </Button>
          </Stack>
        ) : (
          <Typography color="text.secondary">
            You are not currently signed in.
          </Typography>
        )}
      </SettingsSection>

      {/* Notifications */}
      <SettingsSection
        title="Notifications"
        description="These preferences are stored on this device."
      >
        <Stack divider={<Divider flexItem />} spacing={1}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', py: 1, gap: 1 }}
          >
            <Box sx={{ flex: 1, minWidth: 0, pr: { sm: 2 } }}>
              <Typography sx={{ fontWeight: 500 }}>
                Warn me at 10 / 5 / 1 min in exams
              </Typography>
              <Typography color="text.secondary" variant="body2">
                Show banner reminders while time runs out.
              </Typography>
            </Box>
            <Switch
              checked={notifications.examWarnings}
              onChange={(_, v) => setNotificationPref('examWarnings', v)}
            />
          </Stack>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', py: 1, gap: 1 }}
          >
            <Box sx={{ flex: 1, minWidth: 0, pr: { sm: 2 } }}>
              <Typography sx={{ fontWeight: 500 }}>
                Show confetti on success
              </Typography>
              <Typography color="text.secondary" variant="body2">
                Celebrate scores of 80% or higher.
              </Typography>
            </Box>
            <Switch
              checked={notifications.successConfetti}
              onChange={(_, v) => setNotificationPref('successConfetti', v)}
            />
          </Stack>
        </Stack>
      </SettingsSection>

      {/* Danger zone */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          mb: 3,
          borderColor: 'error.main',
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600, color: 'error.main', mb: 0.5 }}>
          Danger zone
        </Typography>
        <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
          These actions cannot be undone.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteForever />}
            onClick={() => setConfirmClearOpen(true)}
          >
            Clear local data
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
            Removes locally cached preferences, query cache, and reloads the app.
          </Typography>
        </Stack>
      </Paper>

      <Dialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
      >
        <DialogTitle>Clear local data?</DialogTitle>
        <DialogContent>
          <Typography>
            This will clear your locally stored theme, font size, and cached data,
            then reload the app. Your Firestore data is not affected.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmClearOpen(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleClearLocalData}>
            Clear and reload
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
