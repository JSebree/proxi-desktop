import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    target: process.env.TAURI_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_DEBUG,
    rollupOptions: {
      output: {
        manualChunks: {
          // Split Three.js into its own chunk
          'vendor-three': ['three', '@react-three/fiber', '@react-three/drei'],
          // Split markdown renderer
          'vendor-markdown': ['react-markdown', 'react-syntax-highlighter', 'remark-gfm'],
        },
      },
    },
  },
});
