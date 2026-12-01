import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxy = {
    '/api': {
      target: process.env.HORSE_API_TARGET || env.HORSE_API_TARGET || 'http://127.0.0.1:3016',
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
  };
  return {
    server: { host: '127.0.0.1', port: 5194, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 5194, strictPort: true, proxy },
  };
});
