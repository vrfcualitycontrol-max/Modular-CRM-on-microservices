import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/pages/LoginPage.tsx',
        'src/pages/DashboardPage.tsx',
        'src/pages/DebtorsPage.tsx',
        'src/pages/DebtorDetailPage.tsx',
        'src/pages/ContractsPage.tsx',
        'src/pages/TasksPage.tsx',
        'src/pages/PipelinePage.tsx',
        'src/pages/AnalyticsPage.tsx',
        'src/hooks/useAuth.ts',
        'src/hooks/useDebounce.ts',
        'src/hooks/useWebSocket.ts',
      ],
      thresholds: {
        global: {
          statements: 50,
          branches: 50,
          functions: 50,
          lines: 50,
        }
      }
    }
  },
});
