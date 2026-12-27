import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, forward /api and /ws to the Express server so there is no CORS to deal with.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
      '/ws': { target: 'ws://localhost:4000', ws: true },
    },
  },
});
