import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    define: { __APP_VERSION__: JSON.stringify(version), __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
    // Only VITE_ variables are eligible for the browser bundle.
    server: {
      proxy: { '/api': { target: `http://127.0.0.1:${env.PORT || 8787}`, changeOrigin: true } },
      // Windows may lock newly written binary assets while the watcher attaches.
      watch: { ignored: ['**/public/fonts/**', '**/public/media/**'] },
    },
    build: {
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id.replaceAll('\\', '/'))) return 'react-vendor';
          },
        },
      },
    },
  };
});
