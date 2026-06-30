import { createContext, useContext } from 'react';
import type { AlertColor } from '@mui/material';

export interface ToastOptions {
  message: string;
  severity?: AlertColor;
  action?: React.ReactNode;
  durationMs?: number;
}

export interface ToastContextValue {
  showToast: (opts: ToastOptions) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Fail-soft: still allow components to call showToast without a provider.
    return {
      showToast: (opts) => {
        if (typeof window !== 'undefined') {
          console.warn('[useToast] No provider mounted:', opts.message);
        }
      },
    };
  }
  return ctx;
};
