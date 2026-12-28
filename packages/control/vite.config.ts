import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: { external: ['@packages/utils', '@packages/validator'] },
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'ValidatorControl',
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
      formats: ['es', 'cjs'],
    },
    sourcemap: true,
    emptyOutDir: true,
  },
});
