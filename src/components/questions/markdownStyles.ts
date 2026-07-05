import type { SxProps, Theme } from '@mui/material';

/** Shared styles for react-markdown content (questions, explanations). */
export const markdownBodySx: SxProps<Theme> = {
  maxWidth: '100%',
  overflowWrap: 'anywhere',
  wordBreak: 'break-word',
  '& pre': {
    maxWidth: '100%',
    overflowX: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    p: 1.5,
    my: 1.5,
    borderRadius: 1,
    bgcolor: 'action.hover',
    fontSize: '0.8125rem',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    lineHeight: 1.5,
    WebkitOverflowScrolling: 'touch',
  },
  '& code': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontSize: '0.9em',
    bgcolor: 'action.hover',
    px: 0.5,
    py: 0.125,
    borderRadius: 0.5,
    wordBreak: 'break-word',
  },
  '& pre code': {
    bgcolor: 'transparent',
    p: 0,
    fontSize: 'inherit',
    whiteSpace: 'pre-wrap',
  },
  '& p': {
    mb: 1.5,
    '&:last-child': { mb: 0 },
  },
};

export const choiceLabelSx = {
  mb: 1,
  p: 1,
  alignItems: 'flex-start' as const,
  mx: 0,
  '& .MuiFormControlLabel-label': {
    whiteSpace: 'normal' as const,
    wordBreak: 'break-word' as const,
  },
};
