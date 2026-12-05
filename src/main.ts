/**
 * Build entry. Re-exports the public API and pulls in the stylesheet so Vite
 * emits it as `dist/style.css`; consumers import that file explicitly via
 * `@fezz02/vue-resource-calendar/style.css`. Type declarations are generated
 * from `index.ts`, which keeps the CSS import out of `index.d.ts`.
 */
import './style.css';

export * from './index';
export { default } from './index';
