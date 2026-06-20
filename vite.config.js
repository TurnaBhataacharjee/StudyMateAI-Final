import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  // Capacitor needs the build output in 'dist'
  build: {
    outDir: 'dist',
  },

  // Allow pdfjs worker to load correctly
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },

  server: {
    port: 3000,
    open: true,
  },
});
