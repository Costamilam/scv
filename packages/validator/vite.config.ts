import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: { external: ['@packages/utils'] },
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'ValidatorTs',
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
      formats: ['es', 'cjs'],
    },
    sourcemap: true,
    emptyOutDir: true,
  },
});
