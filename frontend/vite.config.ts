import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/System-security-kpi/' : '/',
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
}));
