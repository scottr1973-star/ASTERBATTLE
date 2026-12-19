import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@engine': path.resolve(__dirname, 'engine') } },
  server: { port: 5175, open: true },
  build: { target: 'es2022' }
});
