import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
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
            if (/node_modules\/(react-markdown|remark-|rehype-|micromark|mdast-|hast-|unist-|unified|vfile)/.test(id.replaceAll('\\', '/'))) return 'markdown-vendor';
          },
        },
      },
    },
  };
});
