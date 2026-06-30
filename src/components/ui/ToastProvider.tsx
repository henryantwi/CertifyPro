import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Snackbar, Alert } from '@mui/material';
import { ToastContext, type ToastOptions } from '../../hooks/useToast';

interface ToastItem extends Required<Pick<ToastOptions, 'message'>> {
  id: number;
  severity: NonNullable<ToastOptions['severity']>;
  action?: ToastOptions['action'];
  durationMs: number;
  open: boolean;
}

let nextId = 1;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((opts: ToastOptions) => {
    const id = nextId++;
    setToasts((prev) => [
      ...prev,
      {
        id,
        message: opts.message,
        severity: opts.severity ?? 'info',
        action: opts.action,
        durationMs: opts.durationMs ?? 3500,
        open: true,
      },
    ]);
  }, []);

  const handleClose = useCallback((id: number) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, open: false } : t)),
    );
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 200);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.map((t, i) => (
        <Snackbar
          key={t.id}
          open={t.open}
          autoHideDuration={t.durationMs}
          onClose={() => handleClose(t.id)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          sx={{ mb: i * 7 }}
        >
          <Alert
            severity={t.severity}
            variant="filled"
            onClose={() => handleClose(t.id)}
            action={t.action}
            sx={{ minWidth: 280, boxShadow: 4 }}
          >
            {t.message}
          </Alert>
        </Snackbar>
      ))}
    </ToastContext.Provider>
  );
};
