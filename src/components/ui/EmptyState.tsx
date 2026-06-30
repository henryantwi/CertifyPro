import { Box, Button, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'contained' | 'outlined' | 'text';
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  dense?: boolean;
}

export const EmptyState = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  dense,
}: EmptyStateProps) => (
  <Paper
    elevation={0}
    sx={{
      p: dense ? 4 : 6,
      textAlign: 'center',
      border: '1px dashed',
      borderColor: 'divider',
      bgcolor: 'transparent',
      borderRadius: 2,
    }}
  >
    {icon && (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 64,
          height: 64,
          borderRadius: '50%',
          bgcolor: 'action.hover',
          color: 'text.secondary',
          mb: 2,
          '& svg': { fontSize: 32 },
        }}
      >
        {icon}
      </Box>
    )}
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
      {title}
    </Typography>
    {description && (
      <Typography
        color="text.secondary"
        variant="body2"
        sx={{ maxWidth: 420, mx: 'auto', mb: action || secondaryAction ? 3 : 0 }}
      >
        {description}
      </Typography>
    )}
    {(action || secondaryAction) && (
      <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap' }}>
        {action && (
          <Button
            variant={action.variant ?? 'contained'}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        )}
        {secondaryAction && (
          <Button variant="text" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        )}
      </Box>
    )}
  </Paper>
);
