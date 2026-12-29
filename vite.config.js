import { defineConfig } from 'vite';
import { resolve } from 'path';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '/Physics-and-EarthScience-Quiz/': resolve(__dirname, 'public/'),
      '/data/': resolve(__dirname, 'data/'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        about: resolve(__dirname, 'about.html'),
        leaderboard: resolve(__dirname, 'leaderboard.html'),
        preview_data: resolve(__dirname, 'preview-data.html'),
        preview: resolve(__dirname, 'preview.html'),
        profile: resolve(__dirname, 'profile.html'),
        scores: resolve(__dirname, 'scores.html'),
        simulations: resolve(__dirname, 'simulations.html'),
        summary: resolve(__dirname, 'summary.html'),
        quiz: resolve(__dirname, 'quiz/index.html'),
      },
    },
    outDir: 'dist',
  },
  server: {
    open: true,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Cross-Origin-Embedder-Policy': 'unsafe-none',
    },
  },
  base: '/Physics-and-EarthScience-Quiz/', // Essential for GitHub Pages sub-path deployment
});
