/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';

// 仅在 electron:dev 命令下启用 Electron 插件
const isElectronMode = process.env.npm_lifecycle_event === 'electron:dev' || process.env.VITE_ELECTRON === 'true';

export default defineConfig({
  plugins: [
    react(),
    ...(isElectronMode
      ? [
          electron([
            {
              entry: 'electron/main.ts',
              vite: {
                build: {
                  outDir: 'dist-electron',
                  rollupOptions: {
                    external: ['electron'],
                  },
                },
              },
            },
          ]),
        ]
      : []),
  ],
  server: {
    port: 5173,
    open: !isElectronMode,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    css: true,
  },
});
