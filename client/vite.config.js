import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /api is proxied to the Express server, so the browser sees one origin (needed for camera on localhost)
export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, allowedHosts: true, proxy: { '/api': 'http://localhost:5000' } },
});
