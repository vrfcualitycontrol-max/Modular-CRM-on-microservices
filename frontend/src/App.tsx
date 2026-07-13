import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { PrivateRoute } from '@/components/shared/PrivateRoute';

// Lazy-loaded pages
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const DebtorsPage = lazy(() => import('@/pages/DebtorsPage'));
const DebtorDetailPage = lazy(() => import('@/pages/DebtorDetailPage'));
const ContractsPage = lazy(() => import('@/pages/ContractsPage'));
const PipelinePage = lazy(() => import('@/pages/PipelinePage'));
const TasksPage = lazy(() => import('@/pages/TasksPage'));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

// TanStack Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error: unknown) => {
        // Don't retry 401/403
        if (error && typeof error === 'object' && 'response' in error) {
          const status = (error as { response?: { status?: number } }).response?.status;
          if (status === 401 || status === 403) return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Spinner fallback for suspense
function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 rounded-full border-3 border-[hsl(var(--primary))] border-t-transparent animate-spin" />
        <p className="text-sm text-[hsl(var(--fg-muted))]">Загрузка…</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public route */}
          <Route
            path="/login"
            element={
              <Suspense fallback={<PageLoader />}>
                <LoginPage />
              </Suspense>
            }
          />

          {/* Root redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Protected routes within AppShell layout */}
          <Route element={<PrivateRoute />}>
            <Route element={<AppShell />}>
              <Route
                path="/dashboard"
                element={<Suspense fallback={<PageLoader />}><DashboardPage /></Suspense>}
              />
              <Route
                path="/debtors"
                element={<Suspense fallback={<PageLoader />}><DebtorsPage /></Suspense>}
              />
              <Route
                path="/debtors/:id"
                element={<Suspense fallback={<PageLoader />}><DebtorDetailPage /></Suspense>}
              />
              <Route
                path="/contracts"
                element={<Suspense fallback={<PageLoader />}><ContractsPage /></Suspense>}
              />
              <Route
                path="/pipeline"
                element={<Suspense fallback={<PageLoader />}><PipelinePage /></Suspense>}
              />
              <Route
                path="/tasks"
                element={<Suspense fallback={<PageLoader />}><TasksPage /></Suspense>}
              />
              <Route
                path="/analytics"
                element={<Suspense fallback={<PageLoader />}><AnalyticsPage /></Suspense>}
              />
              <Route
                path="/settings"
                element={<Suspense fallback={<PageLoader />}><SettingsPage /></Suspense>}
              />
            </Route>
          </Route>

          {/* 404 */}
          <Route
            path="*"
            element={<Suspense fallback={<PageLoader />}><NotFoundPage /></Suspense>}
          />
        </Routes>
      </BrowserRouter>

      {/* Global toast notifications */}
      <Toaster
        position="top-right"
        richColors
        expand={false}
        toastOptions={{
          className: 'font-sans text-sm',
          style: {
            background: 'hsl(var(--card-bg))',
            border: '1px solid hsl(var(--border))',
            color: 'hsl(var(--fg))',
          },
        }}
      />
    </QueryClientProvider>
  );
}
