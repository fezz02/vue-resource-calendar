import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

/**
 * Builds the interactive demo published on GitHub Pages. It imports the
 * library from `src/` directly, so the demo always reflects the current code.
 * `DEMO_BASE` is the Pages sub-path (`/vue-resource-calendar/`) in CI.
 */
export default defineConfig({
    root: fileURLToPath(new URL('./demo', import.meta.url)),
    base: process.env.DEMO_BASE ?? '/',
    plugins: [vue()],
    build: {
        outDir: fileURLToPath(new URL('./demo-dist', import.meta.url)),
        emptyOutDir: true,
        target: 'es2022',
    },
});
