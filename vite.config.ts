/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

/**
 * Day-column maths must hold where clocks change, so the whole suite runs in
 * a time zone that observes daylight saving time.
 */
process.env.TZ = 'America/New_York';

export default defineConfig({
    plugins: [vue()],
    build: {
        target: 'es2022',
        sourcemap: true,
        minify: false,
        emptyOutDir: true,
        lib: {
            entry: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
            formats: ['es'],
            fileName: 'index',
            cssFileName: 'style',
        },
        rolldownOptions: {
            external: ['vue'],
        },
    },
    test: {
        environment: 'happy-dom',
        include: ['tests/**/*.test.ts'],
        restoreMocks: true,
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{ts,vue}'],
            reporter: ['text', 'html', 'lcov', 'json-summary'],
            thresholds: {
                lines: 90,
                branches: 90,
                functions: 90,
                statements: 90,
            },
        },
    },
});
