import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// API_TARGET is set by docker-compose (ui-dev); locally it falls back to localhost.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': process.env.API_TARGET || 'http://localhost:8080' },
    watch: { usePolling: !!process.env.API_TARGET }, // file events don't cross Docker bind mounts on Mac/Windows
  },
});
