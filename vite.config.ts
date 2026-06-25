import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist/renderer',
    emptyOutDir: true,
    sourcemap: true,
  },
  plugins: [
    react(),
    electron([
      {
        entry: 'src/main/index.ts',
        onstart: (options) => options.startup(),
        vite: {
          build: {
            outDir: 'dist/main',
            sourcemap: true,
            rollupOptions: {
              external: ['electron', 'fs', 'path', 'http', 'https', 'os', 'crypto', 'stream', 'util'],
            },
          },
        },
      },
      {
        entry: 'src/preload/index.ts',
        onstart: (options) => options.reload(),
        vite: {
          build: {
            outDir: 'dist/preload',
            sourcemap: true,
            rollupOptions: {
              external: ['electron'],
            },
          },
        },
      },
    ]),
  ],
});
