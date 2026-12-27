import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        validation: resolve(__dirname, 'demos/validation.html'),
        context: resolve(__dirname, 'demos/context.html'),
        register: resolve(__dirname, 'demos/register.html'),
      },
    },
  },
});
