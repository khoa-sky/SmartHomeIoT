import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pwaBuild from './pwa.build.js';

const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET || 'http://127.0.0.1:5000';

const backendProxy = {
  '/api': {
    target: devProxyTarget,
    changeOrigin: true
  },
  '/hubs': {
    target: devProxyTarget,
    ws: true,
    changeOrigin: true
  }
};

export default defineConfig({
  plugins: [react(), pwaBuild()],
  server: {
    host: true,
    port: 5173,
    proxy: backendProxy
  },
  preview: {
    host: true,
    proxy: backendProxy
  }
});
