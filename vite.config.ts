import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    cssMinify: true,
    sourcemap: false,
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Include jsx-runtime explicitly: placing it with Markdown would eagerly load
          // the entire scientific renderer even on the empty welcome screen.
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor';
          if (id.includes('/node_modules/lucide-react/')) return 'icons';
          if (/\/node_modules\/(react-markdown|remark-gfm|remark-math|rehype-katex|rehype-highlight|katex|highlight.js)\//.test(id)) return 'markdown-math';
        }
      }
    }
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
