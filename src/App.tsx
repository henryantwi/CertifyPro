import React, { useEffect, useMemo, useState } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { buildTheme } from './theme';
import { useAppStore } from './store/useStore';
import { AuthProvider, useAuth } from './firebase/auth';
import { FullPageLoader } from './components/ui/FullPageLoader';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/ToastProvider';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { CertificationCatalog } from './pages/CertificationCatalog';
import { CertificationDetails } from './pages/CertificationDetails';
import { PracticeSession } from './pages/PracticeSession';
import { ExamSession } from './pages/ExamSession';
import { Dashboard } from './pages/Dashboard';
import { NotFound } from './pages/NotFound';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const ProtectedRoute = ({
  children,
  requireAdmin = false,
}: {
  children: React.ReactElement;
  requireAdmin?: boolean;
}) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (requireAdmin && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

const usePrefersDark = (): boolean => {
  const [prefersDark, setPrefersDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
    if (mql.addEventListener) mql.addEventListener('change', handler);
    else mql.addListener(handler);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', handler);
      else mql.removeListener(handler);
    };
  }, []);

  return prefersDark;
};

const ThemedApp = ({ children }: { children: React.ReactNode }) => {
  const themeMode = useAppStore((s) => s.themeMode);
  const fontSize = useAppStore((s) => s.fontSize);
  const prefersDark = usePrefersDark();

  const resolvedMode: 'light' | 'dark' = useMemo(() => {
    if (themeMode === 'system') return prefersDark ? 'dark' : 'light';
    return themeMode;
  }, [themeMode, prefersDark]);

  const theme = useMemo(
    () => buildTheme(resolvedMode, fontSize),
    [resolvedMode, fontSize],
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', resolvedMode);
  }, [resolvedMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ToastProvider>{children}</ToastProvider>
    </ThemeProvider>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemedApp>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/practice/:id" element={<PracticeSession />} />
              <Route
                path="/exam/:id"
                element={
                  <ProtectedRoute>
                    <ExamSession />
                  </ProtectedRoute>
                }
              />
              <Route path="/catalog" element={<AppLayout><CertificationCatalog /></AppLayout>} />
              <Route path="/catalog/:id" element={<AppLayout><CertificationDetails /></AppLayout>} />

              {/* Protected Routes with Layout */}
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/bookmarks" element={<BookmarksPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                {/* Admin Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Catch-all 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemedApp>
    </QueryClientProvider>
  );
}
