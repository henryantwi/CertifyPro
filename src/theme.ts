import { createTheme, Theme } from '@mui/material/styles';
import type { FontSizeScale } from './store/useStore';

const FONT_SIZE_BASE: Record<FontSizeScale, number> = {
  small: 13,
  medium: 14,
  large: 16,
};

const baseTypography = {
  fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  h1: { fontWeight: 700, letterSpacing: '-0.02em' },
  h2: { fontWeight: 700, letterSpacing: '-0.02em' },
  h3: { fontWeight: 600, letterSpacing: '-0.01em' },
  h4: { fontWeight: 600, letterSpacing: '-0.01em' },
  h5: { fontWeight: 600 },
  h6: { fontWeight: 600 },
  subtitle1: { fontWeight: 500 },
  button: { textTransform: 'none' as const, fontWeight: 600 },
};

const baseShape = { borderRadius: 10 };

const sharedComponents = {
  MuiButtonBase: {
    defaultProps: {
      disableRipple: true,
    },
  },
  MuiCssBaseline: {
    styleOverrides: {
      '*, *::before, *::after': {
        WebkitTapHighlightColor: 'transparent',
      },
    },
  },
  MuiButton: {
    styleOverrides: {
      root: {
        boxShadow: 'none',
        borderRadius: 8,
        '&:hover': { boxShadow: 'none' },
      },
      containedPrimary: {
        '&:hover': { backgroundColor: '#1d4ed8' },
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: { fontWeight: 500 },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: { backgroundImage: 'none' },
    },
  },
} as const;

const lightComponents = {
  ...sharedComponents,
  MuiCard: {
    styleOverrides: {
      root: {
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 2px 0 rgb(15 23 42 / 0.04)',
      },
    },
  },
  MuiAppBar: {
    styleOverrides: {
      root: {
        boxShadow: 'none',
        borderBottom: '1px solid #e2e8f0',
      },
    },
  },
} as const;

const darkComponents = {
  ...sharedComponents,
  MuiCard: {
    styleOverrides: {
      root: {
        backgroundImage: 'none',
        border: '1px solid #1f2a44',
        boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.3)',
      },
    },
  },
  MuiAppBar: {
    styleOverrides: {
      root: {
        boxShadow: 'none',
        borderBottom: '1px solid #1f2a44',
      },
    },
  },
} as const;

export const buildTheme = (
  mode: 'light' | 'dark',
  fontSize: FontSizeScale = 'medium',
): Theme => {
  const fontSizePx = FONT_SIZE_BASE[fontSize];
  if (mode === 'dark') {
    return createTheme({
      palette: {
        mode: 'dark',
        primary: { main: '#60a5fa', dark: '#3b82f6', light: '#93c5fd' },
        secondary: { main: '#94a3b8' },
        success: { main: '#34d399' },
        warning: { main: '#fbbf24' },
        error: { main: '#f87171' },
        background: { default: '#0b1120', paper: '#111a2e' },
        divider: '#1f2a44',
        text: { primary: '#e2e8f0', secondary: '#94a3b8' },
      },
      typography: { ...baseTypography, fontSize: fontSizePx },
      shape: baseShape,
      components: darkComponents,
    });
  }
  return createTheme({
    palette: {
      mode: 'light',
      primary: { main: '#1e40af', dark: '#1e3a8a', light: '#3b82f6' },
      secondary: { main: '#475569' },
      success: { main: '#047857' },
      warning: { main: '#b45309' },
      error: { main: '#b91c1c' },
      background: { default: '#f6f8fb', paper: '#ffffff' },
      divider: '#e2e8f0',
      text: { primary: '#0f172a', secondary: '#475569' },
    },
    typography: { ...baseTypography, fontSize: fontSizePx },
    shape: baseShape,
    components: lightComponents,
  });
};

export const lightTheme = buildTheme('light');
export const darkTheme = buildTheme('dark');
