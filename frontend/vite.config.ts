import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0', // нужно для Docker
    allowedHosts: 'all', // разрешаем подключения через Docker port mapping
    proxy: {
      '/api': {
        target: 'http://crm-gateway', // имя сервиса в docker-compose
        changeOrigin: true,
      },
      '/ws': {
        target: 'http://crm-gateway',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query'],
          charts: ['recharts'],
          ui: ['lucide-react', 'motion', 'sonner'],
          dnd: ['@hello-pangea/dnd'],
        },
      },
    },
  },
});
