import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

const popupCompatibleHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (
    command === 'build' &&
    mode === 'production' &&
    !loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL?.trim()
  ) {
    throw new Error('VITE_API_URL must be set for production builds.');
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      headers: popupCompatibleHeaders,
    },
    preview: {
      headers: popupCompatibleHeaders,
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
