// @ts-check
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/site.config.ts';

// Routing i18n géré par src/i18n (slugs traduits) : on n'active pas le routage i18n d'Astro.
export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
});
