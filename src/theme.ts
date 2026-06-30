import { createTheme, Theme } from '@mui/material/styles';
import type { FontSizeScale } from './store/useStore';

const FONT_SIZE_BASE: Record<FontSizeScale, number> = {
  small: 13,
  medium: 14,
  large: 16,
};

const baseTypography = {
  fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  h1: { fontWeight: 700 },
  h2: { fontWeight: 700 },
  h3: { fontWeight: 600 },
  h4: { fontWeight: 600 },
  h5: { fontWeight: 600 },
  h6: { fontWeight: 600 },
  button: { textTransform: 'none' as const, fontWeight: 500 },
};

const baseShape = { borderRadius: 8 };

const lightComponents = {
  MuiButton: {
    styleOverrides: {
      root: {
        boxShadow: 'none',
        '&:hover': { boxShadow: 'none' },
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        boxShadow:
          '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
      },
    },
  },
} as const;

const darkComponents = {
  MuiButton: {
    styleOverrides: {
      root: {
        boxShadow: 'none',
        '&:hover': { boxShadow: 'none' },
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        backgroundImage: 'none',
        boxShadow:
          '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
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
        primary: { main: '#3b82f6' },
        secondary: { main: '#38bdf8' },
        background: { default: '#0f172a', paper: '#1e293b' },
      },
      typography: { ...baseTypography, fontSize: fontSizePx },
      shape: baseShape,
      components: darkComponents,
    });
  }
  return createTheme({
    palette: {
      mode: 'light',
      primary: { main: '#2563eb' },
      secondary: { main: '#0ea5e9' },
      background: { default: '#f8fafc', paper: '#ffffff' },
    },
    typography: { ...baseTypography, fontSize: fontSizePx },
    shape: baseShape,
    components: lightComponents,
  });
};

export const lightTheme = buildTheme('light');
export const darkTheme = buildTheme('dark');
